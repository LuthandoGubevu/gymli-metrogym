/**
 * Gymli backend — Netcash debit-order collection.
 *
 * Three functions:
 *  - runDebitCollections: each morning, submit the debit orders due that day (via the Netcash
 *    adapter, or the simulator until a service key is configured) and record a run.
 *  - netcashWebhook: receive collection results from Netcash (signature-verified) and apply them —
 *    a failed collection BLOCKS the member at the turnstile; a successful one clears the block and
 *    extends membership by a month. See CLAUDE.md §3 and docs/debit-orders-scope.md.
 *  - This backend uses the Admin SDK, so it bypasses firestore.rules; the rules keep clients from
 *    forging collection results.
 *
 * Going live needs a Netcash merchant account + service key (costs money / external account,
 * CLAUDE.md §7). The secrets NETCASH_SERVICE_KEY and NETCASH_WEBHOOK_SECRET are set with
 * `firebase functions:secrets:set` — never committed.
 */
import { randomUUID } from 'node:crypto'
import { getFirestore } from 'firebase-admin/firestore'
import { initializeApp } from 'firebase-admin/app'
import { defineSecret } from 'firebase-functions/params'
import { logger } from 'firebase-functions/v2'
import { onRequest } from 'firebase-functions/v2/https'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { mandatesDue, type MandateLike } from './lib/due.js'
import { gymDate, monthlyPeriodEnd } from './lib/period.js'
import { applyResults, type NetcashResultRow } from './lib/result.js'
import { verifySignature } from './lib/signature.js'
import { makeAdapter } from './netcash.js'

initializeApp()
const db = getFirestore()

const NETCASH_SERVICE_KEY = defineSecret('NETCASH_SERVICE_KEY')
const NETCASH_WEBHOOK_SECRET = defineSecret('NETCASH_WEBHOOK_SECRET')

const SYSTEM_ACTOR = { uid: 'system:debit', name: 'Debit order', role: 'manager' }

function writeAudit(batch: FirebaseFirestore.WriteBatch, entry: { action: string; entityId: string; summary: string; before?: unknown; after?: unknown }): string {
  const ref = db.collection('audit').doc()
  batch.set(ref, {
    at: new Date(),
    actor: SYSTEM_ACTOR,
    action: entry.action,
    entity: 'member',
    entityId: entry.entityId,
    summary: entry.summary,
    before: entry.before ?? null,
    after: entry.after ?? null,
  })
  return ref.id
}

/** Submit the debit orders due today. */
export const runDebitCollections = onSchedule(
  { schedule: '0 6 * * *', timeZone: 'Africa/Johannesburg', secrets: [NETCASH_SERVICE_KEY] },
  async () => {
    const date = gymDate()
    const snap = await db.collection('mandates').where('active', '==', true).get()
    const mandates = snap.docs.map((d) => d.data() as MandateLike)
    const due = mandatesDue(mandates, date)
    if (due.length === 0) {
      logger.info('No debit orders due today', { date })
      return
    }
    const adapter = makeAdapter(NETCASH_SERVICE_KEY.value() || undefined)
    const result = await adapter.submitBatch(due.map((m) => ({ reference: m.reference, amountCents: m.amountCents, dayOfMonth: m.dayOfMonth })))
    await db.collection('debitRuns').add({ date, at: Date.now(), provider: result.provider, batchRef: result.batchRef, submitted: result.submitted, count: due.length })
    logger.info('Submitted debit batch', { date, submitted: result.submitted, provider: result.provider })
  },
)

/** Receive and apply Netcash collection results. */
export const netcashWebhook = onRequest({ secrets: [NETCASH_WEBHOOK_SECRET] }, async (req, res) => {
  const raw = (req as unknown as { rawBody?: Buffer }).rawBody?.toString('utf8') ?? JSON.stringify(req.body)
  const signature = String(req.get('X-Netcash-Signature') ?? '')
  if (!verifySignature(raw, signature, NETCASH_WEBHOOK_SECRET.value())) {
    res.status(401).send('invalid signature')
    return
  }
  const rows: NetcashResultRow[] = Array.isArray(req.body?.results) ? req.body.results : []
  if (rows.length === 0) {
    res.status(200).json({ applied: 0 })
    return
  }

  // Resolve mandate references → members.
  const refToMember: Record<string, string> = {}
  for (const ref of [...new Set(rows.map((r) => r.reference))]) {
    const q = await db.collection('mandates').where('reference', '==', ref).limit(1).get()
    if (!q.empty) refToMember[ref] = q.docs[0].get('memberId') as string
  }

  const applied = applyResults(rows, refToMember)
  const runId = randomUUID()
  const date = gymDate()
  const now = Date.now()
  const batch = db.batch()
  let count = 0

  for (const a of applied) {
    const memberRef = db.collection('members').doc(a.memberId)
    const memberSnap = await memberRef.get()
    if (!memberSnap.exists || memberSnap.get('deleted')) continue
    const number = memberSnap.get('number') as number
    const firstName = (memberSnap.get('firstName') as string) ?? ''
    const lastName = (memberSnap.get('lastName') as string) ?? ''
    const branchId = (memberSnap.get('branchId') as string | null) ?? null
    const periods = (memberSnap.get('periods') as unknown[]) ?? []

    const itemRef = db.collection('debitItems').doc()
    batch.set(itemRef, {
      runId,
      memberId: a.memberId,
      memberName: `${firstName} ${lastName}`.trim(),
      memberNumber: number,
      branchId,
      amountCents: a.amountCents,
      status: a.outcome,
      reason: a.reason,
      at: now,
      date,
    })

    if (a.block) {
      const auditId = writeAudit(batch, { action: 'debit.block', entityId: a.memberId, summary: `Debit order failed for GY-${number}${a.reason ? ` · ${a.reason}` : ''}` })
      batch.update(memberRef, { debitBlocked: true, updatedAt: new Date(), lastAuditId: auditId })
    } else {
      // Paid: clear any block and extend membership by a month from today.
      const period = {
        id: randomUUID(),
        kind: 'months',
        qty: 1,
        start: date,
        end: monthlyPeriodEnd(date, 1),
        loggedBy: { uid: SYSTEM_ACTOR.uid, name: SYSTEM_ACTOR.name },
        loggedAt: now,
        method: 'debit_order',
        amountCents: a.amountCents,
      }
      const auditId = writeAudit(batch, { action: 'debit.paid', entityId: a.memberId, summary: `Debit order collected for GY-${number} · ${(a.amountCents / 100).toFixed(2)}`, after: period })
      batch.update(memberRef, { debitBlocked: false, periods: [...periods, period], updatedAt: new Date(), lastAuditId: auditId })
    }
    count++
  }

  await db.collection('debitRuns').doc(runId).set({ date, at: now, kind: 'result', applied: count }, { merge: true })
  await batch.commit()
  logger.info('Applied debit results', { runId, applied: count })
  res.status(200).json({ applied: count })
})

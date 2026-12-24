/**
 * Every change goes through here. Each write is a transaction that also creates an
 * audit entry; firestore.rules refuse member changes without a matching audit entry.
 */
import { deleteApp, initializeApp } from 'firebase/app'
import { createUserWithEmailAndPassword, getAuth, signOut, connectAuthEmulator } from 'firebase/auth'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
  type DocumentReference,
} from 'firebase/firestore'
import { periodEnd, periodLabel, type PeriodKind } from '../lib/access'
import { formatDayMonth, isValidDate, todayAtGym, type LocalDate } from '../lib/dates'
import { db, firebaseConfig, useEmulator } from '../lib/firebase'
import { checkId, checkSaId, cleanId, type IdType } from '../lib/idNumber'
import { formatRand } from '../lib/accounts'
import { canManageStock, memberCode, PAYMENT_METHOD_LABEL, SHOP_METHODS, saleItemCount, type Prices, type Member, type MemberDetails, type MemberIdentity, type PaymentMethod, type Period, type Product, type Sale, type SaleLine, type ShopMethod, type Role, type Staff } from '../lib/types'
import { toMember, toProduct } from './convert'

export class ActionError extends Error {}

const actorOf = (s: Staff) => ({ uid: s.uid, name: s.name })

/** A transaction or a write batch */
interface Writer {
  set(ref: DocumentReference, data: DocumentData): unknown
}

function writeAudit(
  tx: Writer,
  staff: Staff,
  entry: { action: string; entity: string; entityId: string; summary: string; before?: unknown; after?: unknown },
): string {
  const ref = doc(collection(db, 'audit'))
  tx.set(ref, {
    at: serverTimestamp(),
    actor: { uid: staff.uid, name: staff.name, role: staff.role },
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId,
    summary: entry.summary,
    before: entry.before ?? null,
    after: entry.after ?? null,
  })
  return ref.id
}

/* ---------------- Members ---------------- */

export interface MemberInput {
  firstName: string
  lastName: string
  cellphone: string
  email: string
  idType: IdType
  /** Empty when the ID is not being set or changed */
  idNumber: string
  /** Typed in for passports; worked out from the number for SA IDs */
  dateOfBirth: string
  emergencyName: string
  emergencyPhone: string
  notes: string
}

export const EMPTY_MEMBER_INPUT: MemberInput = {
  firstName: '',
  lastName: '',
  cellphone: '',
  email: '',
  idType: 'sa',
  idNumber: '',
  dateOfBirth: '',
  emergencyName: '',
  emergencyPhone: '',
  notes: '',
}

export function cleanCellphone(raw: string): string {
  let d = raw.replace(/[^\d+]/g, '')
  if (d.startsWith('+27')) d = '0' + d.slice(3)
  else if (d.startsWith('27') && d.length === 11) d = '0' + d.slice(2)
  return d.replace(/\D/g, '')
}

export type MemberErrors = Partial<Record<keyof MemberInput, string>>

/**
 * Checks the form. `idRequired`: a new member, or one with no ID on file yet.
 * Returns an empty object when everything is fine.
 */
export function checkMemberInput(m: MemberInput, today: LocalDate, idRequired: boolean): MemberErrors {
  const errors: MemberErrors = {}
  if (!m.firstName.trim()) errors.firstName = 'Enter a first name'
  else if (m.firstName.trim().length > 80) errors.firstName = 'Keep the name under 80 characters'
  if (!m.lastName.trim()) errors.lastName = 'Enter a surname'
  else if (m.lastName.trim().length > 80) errors.lastName = 'Keep the surname under 80 characters'
  const c = cleanCellphone(m.cellphone)
  if (!c) errors.cellphone = 'Enter a cellphone number'
  else if (!/^0\d{9}$/.test(c)) errors.cellphone = 'Use a 10-digit number, like 082 123 4567'
  if (m.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email.trim())) errors.email = 'Check the email address'
  else if (m.email.trim().length > 120) errors.email = 'Keep the email under 120 characters'
  if (m.idNumber.trim() || idRequired) {
    if (!m.idNumber.trim()) errors.idNumber = m.idType === 'sa' ? 'Enter the SA ID number' : 'Enter the passport number'
    else {
      const id = checkId(m.idType, m.idNumber, today)
      if (!id.ok) errors.idNumber = id.error
    }
    if (m.idType === 'passport' && !isValidDate(m.dateOfBirth)) errors.dateOfBirth = 'Enter the date of birth'
  }
  const ec = cleanCellphone(m.emergencyPhone)
  if (m.emergencyPhone.trim() && !/^0\d{9}$/.test(ec)) errors.emergencyPhone = 'Use a 10-digit number'
  if (m.emergencyPhone.trim() && !m.emergencyName.trim()) errors.emergencyName = 'Enter their name'
  else if (m.emergencyName.trim().length > 80) errors.emergencyName = 'Keep the name under 80 characters'
  if (m.notes.length > 500) errors.notes = 'Keep notes under 500 characters'
  return errors
}

const detailsRef = (memberId: string) => doc(db, 'members', memberId, 'private', 'details')
const identityRef = (memberId: string) => doc(db, 'members', memberId, 'private', 'identity')

/** The fields of the private details document. The ID part is only included when the ID is set. */
function detailsData(input: MemberInput, today: LocalDate, keep?: MemberDetails | null) {
  const idNumber = cleanId(input.idNumber)
  const setsId = idNumber.length > 0
  const dob = setsId
    ? input.idType === 'sa'
      ? checkSaId(idNumber, today).dateOfBirth ?? ''
      : input.dateOfBirth
    : (keep?.dateOfBirth ?? input.dateOfBirth)
  return {
    email: input.email.trim().toLowerCase(),
    dateOfBirth: dob,
    idType: setsId ? input.idType : (keep?.idType ?? null),
    idLast3: setsId ? idNumber.slice(-3) : (keep?.idLast3 ?? ''),
    emergencyName: input.emergencyName.trim(),
    emergencyPhone: cleanCellphone(input.emergencyPhone),
    notes: input.notes.trim(),
  }
}

export async function addMember(staff: Staff, input: MemberInput, today: LocalDate, branchId: string): Promise<{ id: string; number: number }> {
  const counterRef = doc(db, 'counters', 'members')
  const memberRef = doc(collection(db, 'members'))
  const idNumber = cleanId(input.idNumber)
  return runTransaction(db, async (tx) => {
    const counter = await tx.get(counterRef)
    const number: number = counter.exists() ? counter.data().next : 1001
    tx.set(counterRef, { next: number + 1 })
    const data = {
      number,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      cellphone: cleanCellphone(input.cellphone),
    }
    const auditId = writeAudit(tx, staff, {
      action: 'member.create',
      entity: 'member',
      entityId: memberRef.id,
      // never the ID number itself in the audit trail
      summary: `Added ${data.firstName} ${data.lastName} (${memberCode(number)})${idNumber ? '' : ' without an ID number'}`,
      after: { number, firstName: data.firstName, lastName: data.lastName, idType: idNumber ? input.idType : null },
    })
    tx.set(memberRef, {
      ...data,
      branchId,
      periods: [],
      fingerprint: null,
      deleted: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastAuditId: auditId,
    })
    tx.set(detailsRef(memberRef.id), { ...detailsData(input, today), lastAuditId: auditId })
    if (idNumber) tx.set(identityRef(memberRef.id), { idType: input.idType, idNumber, lastAuditId: auditId })
    return { id: memberRef.id, number }
  })
}

/**
 * Saves changed details. The ID number is written only when `input.idNumber` is filled in:
 * managers can change it; front desk can only add one when none is on file.
 */
export async function updateMember(staff: Staff, memberId: string, input: MemberInput, today: LocalDate, current: MemberDetails | null): Promise<void> {
  const ref = doc(db, 'members', memberId)
  const idNumber = cleanId(input.idNumber)
  const hadId = !!current?.idType
  if (idNumber && hadId && staff.role !== 'manager') throw new ActionError('Only a manager can change the ID number')
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists() || snap.data().deleted) throw new ActionError('This member no longer exists')
    const before = toMember(snap.id, snap.data())
    const after = { firstName: input.firstName.trim(), lastName: input.lastName.trim(), cellphone: cleanCellphone(input.cellphone) }
    const changed = [
      before.firstName !== after.firstName || before.lastName !== after.lastName ? 'name' : '',
      before.cellphone !== after.cellphone ? 'cellphone' : '',
      idNumber ? (hadId ? 'ID number' : 'ID number added') : '',
    ].filter(Boolean)
    const auditId = writeAudit(tx, staff, {
      action: 'member.update',
      entity: 'member',
      entityId: memberId,
      summary: `Changed details of ${memberCode(before.number)}${changed.length ? ` (${changed.join(', ')})` : ''}`,
      before: { firstName: before.firstName, lastName: before.lastName },
      after: { firstName: after.firstName, lastName: after.lastName },
    })
    tx.update(ref, { ...after, updatedAt: serverTimestamp(), lastAuditId: auditId })
    tx.set(detailsRef(memberId), { ...detailsData(input, today, current), lastAuditId: auditId })
    if (idNumber) tx.set(identityRef(memberId), { idType: input.idType, idNumber, lastAuditId: auditId })
  })
}

/** Managers only (enforced by the rules): the full ID number. */
export async function readIdentity(memberId: string): Promise<MemberIdentity | null> {
  const snap = await getDoc(identityRef(memberId))
  return snap.exists() ? { idType: snap.data().idType, idNumber: snap.data().idNumber } : null
}

/**
 * Removes a member (manager only). Personal details and fingerprint are erased;
 * a blank record stays so the check-in PC also deletes its copy (POPIA).
 */
export async function removeMember(staff: Staff, memberId: string): Promise<void> {
  if (staff.role !== 'manager') throw new ActionError('Only a manager can remove a member')
  const ref = doc(db, 'members', memberId)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists() || snap.data().deleted) return // already removed (e.g. by another manager)
    const m = toMember(snap.id, snap.data())
    const auditId = writeAudit(tx, staff, {
      action: 'member.remove',
      entity: 'member',
      entityId: memberId,
      summary: `Removed ${memberCode(m.number)} and erased their details, ID number and fingerprint`,
      before: { number: m.number, periods: m.periods.length, fingerprint: !!m.fingerprint },
    })
    tx.set(ref, {
      number: m.number,
      firstName: '',
      lastName: '',
      cellphone: '',
      periods: [],
      fingerprint: null,
      deleted: true,
      // kept so the branch's check-in PC sees the removal and deletes its copy
      branchId: snap.data().branchId ?? null,
      createdAt: snap.data().createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastAuditId: auditId,
    })
    tx.delete(doc(db, 'templates', memberId))
    tx.delete(detailsRef(memberId))
    tx.delete(identityRef(memberId))
  })
}

/* ---------------- Payments ---------------- */

export interface PaymentInput {
  /** CSV import of the previous system's paid-until date: access only, not a payment. */
  imported?: boolean
  kind: PeriodKind
  qty: number
  start: LocalDate
  /** How they paid. Optional only for imports. */
  method?: PaymentMethod
  /** Amount paid, in cents. Optional only for imports. */
  amountCents?: number
}

export function checkPayment(p: PaymentInput): string | null {
  if (!isValidDate(p.start)) return 'Choose a start date'
  if (!Number.isInteger(p.qty) || p.qty < 1) return 'Choose how long'
  if (p.kind === 'days' && p.qty > 366) return 'Up to 366 days'
  if (p.kind === 'months' && p.qty > 24) return 'Up to 24 months'
  if (p.amountCents !== undefined && (!Number.isInteger(p.amountCents) || p.amountCents < 0 || p.amountCents > 10_000_000)) return 'Enter the amount paid'
  return null
}

const periodSummary = (p: Pick<Period, 'kind' | 'qty' | 'start' | 'end' | 'method' | 'amountCents'>) =>
  [
    `${periodLabel(p.kind, p.qty)}, ${formatDayMonth(p.start)} → ${formatDayMonth(p.end)}`,
    p.method ? PAYMENT_METHOD_LABEL[p.method] : null,
    typeof p.amountCents === 'number' ? formatRand(p.amountCents) : null,
  ]
    .filter(Boolean)
    .join(', ')

export async function logPayment(staff: Staff, memberId: string, input: PaymentInput): Promise<Period> {
  const err = checkPayment(input)
  if (err) throw new ActionError(err)
  const ref = doc(db, 'members', memberId)
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists() || snap.data().deleted) throw new ActionError('This member no longer exists')
    const m = toMember(snap.id, snap.data())
    const period: Period = {
      id: crypto.randomUUID(),
      kind: input.kind,
      qty: input.kind === 'day' ? 1 : input.qty,
      start: input.start,
      end: periodEnd(input.kind, input.kind === 'day' ? 1 : input.qty, input.start),
      loggedBy: actorOf(staff),
      loggedAt: Date.now(),
      ...(input.method ? { method: input.method } : {}),
      ...(input.amountCents !== undefined ? { amountCents: input.amountCents } : {}),
      ...(input.imported ? { imported: true } : {}),
    }
    const auditId = writeAudit(tx, staff, {
      action: 'payment.create',
      entity: 'member',
      entityId: memberId,
      summary: `Logged ${periodSummary(period)} for ${memberCode(m.number)}`,
      after: period,
    })
    tx.update(ref, { periods: [...m.periods, period], updatedAt: serverTimestamp(), lastAuditId: auditId })
    return period
  })
}

/** Manager only. */
export async function editPayment(staff: Staff, memberId: string, periodId: string, input: PaymentInput): Promise<void> {
  if (staff.role !== 'manager') throw new ActionError('Only a manager can change a payment')
  const err = checkPayment(input)
  if (err) throw new ActionError(err)
  const ref = doc(db, 'members', memberId)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists() || snap.data().deleted) throw new ActionError('This member no longer exists')
    const m = toMember(snap.id, snap.data())
    const before = m.periods.find((p) => p.id === periodId)
    if (!before || before.deleted) throw new ActionError('This payment no longer exists')
    const qty = input.kind === 'day' ? 1 : input.qty
    const after: Period = {
      ...before,
      kind: input.kind,
      qty,
      start: input.start,
      end: periodEnd(input.kind, qty, input.start),
      ...(input.method ? { method: input.method } : {}),
      ...(input.amountCents !== undefined ? { amountCents: input.amountCents } : {}),
      changedBy: actorOf(staff),
      changedAt: Date.now(),
    }
    const auditId = writeAudit(tx, staff, {
      action: 'payment.update',
      entity: 'member',
      entityId: memberId,
      summary: `Changed payment for ${memberCode(m.number)}: ${periodSummary(before)} → ${periodSummary(after)}`,
      before,
      after,
    })
    tx.update(ref, {
      periods: m.periods.map((p) => (p.id === periodId ? after : p)),
      updatedAt: serverTimestamp(),
      lastAuditId: auditId,
    })
  })
}

/** Manager only. The payment is kept, marked as deleted. */
export async function deletePayment(staff: Staff, memberId: string, periodId: string): Promise<void> {
  if (staff.role !== 'manager') throw new ActionError('Only a manager can delete a payment')
  const ref = doc(db, 'members', memberId)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists() || snap.data().deleted) throw new ActionError('This member no longer exists')
    const m = toMember(snap.id, snap.data())
    const before = m.periods.find((p) => p.id === periodId)
    if (!before || before.deleted) return
    const after: Period = { ...before, deleted: true, changedBy: actorOf(staff), changedAt: Date.now() }
    const auditId = writeAudit(tx, staff, {
      action: 'payment.delete',
      entity: 'member',
      entityId: memberId,
      summary: `Deleted payment for ${memberCode(m.number)}: ${periodSummary(before)}`,
      before,
      after,
    })
    tx.update(ref, {
      periods: m.periods.map((p) => (p.id === periodId ? after : p)),
      updatedAt: serverTimestamp(),
      lastAuditId: auditId,
    })
  })
}

/* ---------------- Fingerprint enrolment ---------------- */

/** Asks the check-in PC to start enrolling this member. */
export async function startEnrolment(staff: Staff, m: Member): Promise<string> {
  const ref = doc(collection(db, 'enrolRequests'))
  await setDoc(ref, {
    memberId: m.id,
    branchId: m.branchId,
    memberName: `${m.firstName} ${m.lastName}`,
    memberNumber: m.number,
    status: 'pending',
    step: 0,
    // the first press of "Capture scan" starts the request and asks for scan 1
    captureSeq: 1,
    message: '',
    requestedBy: actorOf(staff),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export const requestCapture = (requestId: string) =>
  updateDoc(doc(db, 'enrolRequests', requestId), { captureSeq: increment(1), updatedAt: serverTimestamp() })

export const cancelEnrolment = (requestId: string) =>
  updateDoc(doc(db, 'enrolRequests', requestId), { status: 'cancelled', updatedAt: serverTimestamp() })

/* ---------------- Staff ---------------- */

export interface NewStaffInput {
  name: string
  email: string
  password: string
  role: Role
  /** Required for front desk and check-in PCs; managers see every branch */
  branchId: string | null
  /** Front desk only: may add/adjust stock and manage products. */
  canManageStock?: boolean
}

/**
 * Creates a login without signing the manager out: a second Firebase app instance
 * is used for the sign-up, then thrown away.
 */
export async function createStaff(manager: Staff, input: NewStaffInput): Promise<string> {
  if (manager.role !== 'manager') throw new ActionError('Only a manager can add staff')
  if (input.role !== 'manager' && !input.branchId) throw new ActionError('Choose a branch')
  const secondary = initializeApp(firebaseConfig, `staff-signup-${Date.now()}`)
  try {
    const secondaryAuth = getAuth(secondary)
    if (useEmulator) connectAuthEmulator(secondaryAuth, 'http://127.0.0.1:9099', { disableWarnings: true })
    const cred = await createUserWithEmailAndPassword(secondaryAuth, input.email.trim(), input.password)
    await signOut(secondaryAuth)
    const uid = cred.user.uid
    await runTransaction(db, async (tx) => {
      writeAudit(tx, manager, {
        action: 'staff.create',
        entity: 'staff',
        entityId: uid,
        summary: `Added ${input.name.trim()} as ${input.role.replace('_', ' ')}`,
      })
      tx.set(doc(db, 'staff', uid), {
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        role: input.role,
        branchId: input.role === 'manager' ? null : input.branchId,
        active: true,
        ...(input.role === 'front_desk' && input.canManageStock ? { canManageStock: true } : {}),
        createdAt: serverTimestamp(),
      })
    })
    return uid
  } catch (e) {
    throw new ActionError(authMessage(e))
  } finally {
    await deleteApp(secondary)
  }
}

export async function setStaffActive(manager: Staff, target: Staff, active: boolean): Promise<void> {
  if (manager.role !== 'manager') throw new ActionError('Only a manager can change staff')
  if (target.uid === manager.uid) throw new ActionError('You cannot switch off your own login')
  await runTransaction(db, async (tx) => {
    writeAudit(tx, manager, {
      action: active ? 'staff.enable' : 'staff.disable',
      entity: 'staff',
      entityId: target.uid,
      summary: `${active ? 'Switched on' : 'Switched off'} login for ${target.name}`,
    })
    tx.update(doc(db, 'staff', target.uid), { active })
  })
}

/** Grant or remove a front-desk login's permission to add/adjust stock and manage products. */
export async function setStaffCanManageStock(manager: Staff, target: Staff, value: boolean): Promise<void> {
  if (manager.role !== 'manager') throw new ActionError('Only a manager can change permissions')
  if (target.role !== 'front_desk') throw new ActionError('Managers can always manage stock')
  await runTransaction(db, async (tx) => {
    writeAudit(tx, manager, {
      action: 'staff.permission',
      entity: 'staff',
      entityId: target.uid,
      summary: `${value ? 'Granted' : 'Removed'} stock management for ${target.name}`,
    })
    tx.update(doc(db, 'staff', target.uid), { canManageStock: value })
  })
}

/* ---------------- Branches ---------------- */

function checkBranchName(name: string): string {
  const n = name.trim()
  if (!n) throw new ActionError('Enter a branch name')
  if (n.length > 60) throw new ActionError('Keep the name under 60 characters')
  return n
}

export async function addBranch(manager: Staff, name: string): Promise<string> {
  if (manager.role !== 'manager') throw new ActionError('Only a manager can add a branch')
  const n = checkBranchName(name)
  const ref = doc(collection(db, 'branches'))
  await runTransaction(db, async (tx) => {
    const auditId = writeAudit(tx, manager, { action: 'branch.create', entity: 'branch', entityId: ref.id, summary: `Added branch ${n}` })
    tx.set(ref, { name: n, createdAt: serverTimestamp(), lastAuditId: auditId })
  })
  return ref.id
}

export async function renameBranch(manager: Staff, id: string, from: string, name: string): Promise<void> {
  if (manager.role !== 'manager') throw new ActionError('Only a manager can rename a branch')
  const n = checkBranchName(name)
  const ref = doc(db, 'branches', id)
  await runTransaction(db, async (tx) => {
    const auditId = writeAudit(tx, manager, { action: 'branch.rename', entity: 'branch', entityId: id, summary: `Renamed branch ${from} to ${n}`, before: { name: from }, after: { name: n } })
    tx.update(ref, { name: n, lastAuditId: auditId })
  })
}

/** Saves a branch's price list (cents; null = no fixed price). */
export async function setBranchPrices(manager: Staff, branchId: string, branchName: string, before: Prices, prices: Prices): Promise<void> {
  if (manager.role !== 'manager') throw new ActionError('Only a manager can change prices')
  for (const v of Object.values(prices)) if (v !== null && v !== undefined && (!Number.isInteger(v) || v < 0 || v > 10_000_000)) throw new ActionError('Check the prices')
  const ref = doc(db, 'branches', branchId)
  await runTransaction(db, async (tx) => {
    const auditId = writeAudit(tx, manager, { action: 'branch.prices', entity: 'branch', entityId: branchId, summary: `Changed prices for ${branchName}`, before, after: prices })
    tx.update(ref, { prices, lastAuditId: auditId })
  })
}

/**
 * First-time setup: creates the first branch and puts every existing member and
 * front-desk / check-in login in it. The branch, the logins and the first members are
 * saved together, so a gym of normal size is set up in one go; very large lists continue
 * in further batches.
 */
export async function setUpFirstBranch(manager: Staff, name: string): Promise<string> {
  if (manager.role !== 'manager') throw new ActionError('Only a manager can add a branch')
  const n = checkBranchName(name)
  const branchRef = doc(collection(db, 'branches'))
  const branchId = branchRef.id
  const members = (await getDocs(collection(db, 'members'))).docs.filter((d) => !d.data().branchId)
  const logins = (await getDocs(collection(db, 'staff'))).docs.filter((d) => d.data().role !== 'manager' && !d.data().branchId)
  const FIRST = Math.max(0, 450 - logins.length)
  const chunks = [members.slice(0, FIRST)]
  for (let i = FIRST; i < members.length; i += 450) chunks.push(members.slice(i, i + 450))

  for (const [i, chunk] of chunks.entries()) {
    const batch = writeBatch(db)
    const auditId = writeAudit(batch, manager, {
      action: i === 0 ? 'branch.create' : 'branch.assign',
      entity: 'branch',
      entityId: branchId,
      summary: i === 0 ? `Added branch ${n}; put ${members.length} existing members and ${logins.length} logins in it` : `Put ${chunk.length} more existing members in ${n}`,
    })
    if (i === 0) {
      batch.set(branchRef, { name: n, createdAt: serverTimestamp(), lastAuditId: auditId })
      for (const d of logins) batch.update(d.ref, { branchId })
    }
    for (const d of chunk) batch.update(d.ref, { branchId, updatedAt: serverTimestamp(), lastAuditId: auditId })
    await batch.commit()
  }
  return branchId
}

/* ---------------- Shop: products & sales ---------------- */

export interface ProductInput {
  name: string
  sku: string
  /** Price in cents */
  priceCents: number
  /** On-hand count. Managers set the opening stock; sales and stock receipts change it after. */
  stockQty: number
  /** Warn at or below this; 0 = never */
  lowStockAt: number
  active: boolean
  /** Small inline product photo (resized JPEG data URL), or '' / omitted for none. */
  imageUrl?: string
}

export function checkProduct(p: ProductInput): string | null {
  if (!p.name.trim()) return 'Enter a product name'
  if (p.name.trim().length > 80) return 'Keep the name under 80 characters'
  if (p.sku.length > 40) return 'Keep the code under 40 characters'
  if (!Number.isInteger(p.priceCents) || p.priceCents < 0 || p.priceCents > 10_000_000) return 'Enter a price'
  if (!Number.isInteger(p.stockQty) || p.stockQty < 0 || p.stockQty > 1_000_000) return 'Enter the stock on hand'
  if (!Number.isInteger(p.lowStockAt) || p.lowStockAt < 0 || p.lowStockAt > 1_000_000) return 'Check the low-stock number'
  if ((p.imageUrl?.length ?? 0) > 900_000) return 'That photo is too large'
  return null
}

const productData = (p: ProductInput) => ({
  name: p.name.trim(),
  sku: p.sku.trim(),
  priceCents: p.priceCents,
  lowStockAt: p.lowStockAt,
  active: p.active,
  imageUrl: p.imageUrl ?? '',
})

/** Managers (and front desk granted stock rights) add products to the branch price list. */
export async function addProduct(manager: Staff, branchId: string, input: ProductInput): Promise<string> {
  if (!canManageStock(manager)) throw new ActionError('You do not have permission to add products')
  const err = checkProduct(input)
  if (err) throw new ActionError(err)
  const ref = doc(collection(db, 'products'))
  await runTransaction(db, async (tx) => {
    const auditId = writeAudit(tx, manager, {
      action: 'product.create',
      entity: 'product',
      entityId: ref.id,
      summary: `Added product ${input.name.trim()} (${formatRand(input.priceCents)}), ${input.stockQty} in stock`,
      after: { ...productData(input), stockQty: input.stockQty, branchId },
    })
    tx.set(ref, {
      ...productData(input),
      stockQty: input.stockQty,
      branchId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastAuditId: auditId,
    })
  })
  return ref.id
}

/** Edit a product's details. Stock is changed through adjustStock (an auditable receipt / correction). */
export async function updateProduct(manager: Staff, product: Product, input: ProductInput): Promise<void> {
  if (!canManageStock(manager)) throw new ActionError('You do not have permission to change products')
  const err = checkProduct(input)
  if (err) throw new ActionError(err)
  const ref = doc(db, 'products', product.id)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists()) throw new ActionError('This product no longer exists')
    const before = toProduct(snap.id, snap.data())
    const auditId = writeAudit(tx, manager, {
      action: 'product.update',
      entity: 'product',
      entityId: product.id,
      summary: `Changed product ${input.name.trim()}`,
      before,
      after: { ...productData(input), stockQty: input.stockQty, branchId: before.branchId },
    })
    tx.update(ref, { ...productData(input), stockQty: input.stockQty, updatedAt: serverTimestamp(), lastAuditId: auditId })
  })
}

/**
 * Receive or correct stock. `delta` is the change (+ received, − written off / corrected).
 * Only managers and front desk with stock rights may do this, and every change is audited
 * with a reason — so the gym can see who added stock and when.
 */
export async function adjustStock(staff: Staff, product: Product, delta: number, reason: string): Promise<void> {
  if (!canManageStock(staff)) throw new ActionError('You do not have permission to change stock')
  if (!Number.isInteger(delta) || delta === 0) throw new ActionError('Enter how many were added or removed')
  if (Math.abs(delta) > 1_000_000) throw new ActionError('That is too many')
  const ref = doc(db, 'products', product.id)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists()) throw new ActionError('This product no longer exists')
    const before = toProduct(snap.id, snap.data())
    const next = before.stockQty + delta
    if (next < 0) throw new ActionError(`Only ${before.stockQty} in stock`)
    if (next > 1_000_000) throw new ActionError('That is too many')
    const auditId = writeAudit(tx, staff, {
      action: delta > 0 ? 'stock.receive' : 'stock.adjust',
      entity: 'product',
      entityId: product.id,
      summary: `${delta > 0 ? 'Received' : 'Removed'} ${Math.abs(delta)} × ${before.name} (${before.stockQty} → ${next})${reason.trim() ? ` · ${reason.trim()}` : ''}`,
      before: { stockQty: before.stockQty },
      after: { stockQty: next },
    })
    tx.update(ref, { stockQty: next, updatedAt: serverTimestamp(), lastAuditId: auditId })
  })
}

/**
 * Archive (remove) a product. It disappears from the shop, the till and the price list, but past
 * sales keep its name and price. Only managers and front desk with stock rights may do this.
 */
export async function archiveProduct(staff: Staff, product: Product): Promise<void> {
  if (!canManageStock(staff)) throw new ActionError('You do not have permission to remove products')
  const ref = doc(db, 'products', product.id)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists()) throw new ActionError('This product no longer exists')
    const before = toProduct(snap.id, snap.data())
    if (before.archived) return
    const auditId = writeAudit(tx, staff, {
      action: 'product.archive',
      entity: 'product',
      entityId: product.id,
      summary: `Removed product ${before.name}`,
      before: { archived: false, active: before.active },
      after: { archived: true, active: false },
    })
    tx.update(ref, { archived: true, active: false, updatedAt: serverTimestamp(), lastAuditId: auditId })
  })
}

/** Restore an archived product. It comes back off sale until a stock manager puts it on sale again. */
export async function restoreProduct(staff: Staff, product: Product): Promise<void> {
  if (!canManageStock(staff)) throw new ActionError('You do not have permission to restore products')
  const ref = doc(db, 'products', product.id)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists()) throw new ActionError('This product no longer exists')
    const before = toProduct(snap.id, snap.data())
    if (!before.archived) return
    const auditId = writeAudit(tx, staff, {
      action: 'product.restore',
      entity: 'product',
      entityId: product.id,
      summary: `Restored product ${before.name}`,
      before: { archived: true },
      after: { archived: false },
    })
    tx.update(ref, { archived: false, updatedAt: serverTimestamp(), lastAuditId: auditId })
  })
}

/** One item in the till basket. */
export interface CartItem {
  productId: string
  qty: number
}

/**
 * Records a till sale and decrements stock in one transaction, so stock stays correct even
 * when two tills sell the last item at the same time. Any signed-in staff can sell.
 */
export async function recordSale(staff: Staff, branchId: string, cart: CartItem[], method: ShopMethod): Promise<Sale> {
  if (cart.length === 0) throw new ActionError('Add at least one item')
  if (!SHOP_METHODS.includes(method)) throw new ActionError('Choose how they paid')
  // Merge duplicate lines so a product is read and written once.
  const qtyByProduct = new Map<string, number>()
  for (const c of cart) {
    if (!Number.isInteger(c.qty) || c.qty < 1) throw new ActionError('Check the quantities')
    qtyByProduct.set(c.productId, (qtyByProduct.get(c.productId) ?? 0) + c.qty)
  }
  const items = [...qtyByProduct.entries()].map(([productId, qty]) => ({ productId, qty }))
  const saleRef = doc(collection(db, 'sales'))
  return runTransaction(db, async (tx) => {
    const snaps = await Promise.all(items.map((it) => tx.get(doc(db, 'products', it.productId))))
    const lines: SaleLine[] = []
    const newStock: number[] = []
    for (const [i, it] of items.entries()) {
      const snap = snaps[i]
      if (!snap.exists() || snap.data().active === false) throw new ActionError('A product is no longer on sale')
      const p = toProduct(snap.id, snap.data())
      if (p.branchId !== branchId) throw new ActionError('A product is from another branch')
      if (it.qty > p.stockQty) throw new ActionError(`Only ${p.stockQty} × ${p.name} left in stock`)
      lines.push({ productId: p.id, name: p.name, sku: p.sku, priceCents: p.priceCents, qty: it.qty, lineCents: p.priceCents * it.qty })
      newStock.push(p.stockQty - it.qty)
    }
    const totalCents = lines.reduce((n, l) => n + l.lineCents, 0)
    const sale = { branchId, lines, totalCents, method, soldBy: actorOf(staff), at: Date.now(), date: todayAtGym() }
    const auditId = writeAudit(tx, staff, {
      action: 'sale.create',
      entity: 'sale',
      entityId: saleRef.id,
      summary: `Sold ${saleItemCount(sale)} item(s), ${formatRand(totalCents)} (${PAYMENT_METHOD_LABEL[method]})`,
      after: sale,
    })
    for (const [i, it] of items.entries()) {
      tx.update(doc(db, 'products', it.productId), {
        stockQty: newStock[i],
        updatedAt: serverTimestamp(),
        lastAuditId: auditId,
      })
    }
    tx.set(saleRef, { ...sale, lastAuditId: auditId })
    return { id: saleRef.id, ...sale }
  })
}

/** Manager only: void a mistaken sale (soft delete). Does not put stock back automatically. */
export async function voidSale(manager: Staff, sale: Sale): Promise<void> {
  if (manager.role !== 'manager') throw new ActionError('Only a manager can void a sale')
  const ref = doc(db, 'sales', sale.id)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists() || snap.data().deleted) throw new ActionError('This sale is already gone')
    const auditId = writeAudit(tx, manager, {
      action: 'sale.void',
      entity: 'sale',
      entityId: sale.id,
      summary: `Voided a sale of ${formatRand(sale.totalCents)}`,
      before: snap.data(),
    })
    tx.update(ref, { deleted: true, updatedAt: serverTimestamp(), lastAuditId: auditId })
  })
}

/* ---------------- Debit orders (Netcash) ---------------- */

export interface DebitMandateInput {
  reference: string
  amountCents: number
  dayOfMonth: number
  active: boolean
}

export function checkDebitMandate(m: DebitMandateInput): string | null {
  if (!m.reference.trim()) return 'Enter the debit-order reference'
  if (m.reference.trim().length > 64) return 'Keep the reference under 64 characters'
  if (!Number.isInteger(m.amountCents) || m.amountCents <= 0 || m.amountCents > 10_000_000) return 'Enter the monthly amount'
  if (!Number.isInteger(m.dayOfMonth) || m.dayOfMonth < 1 || m.dayOfMonth > 28) return 'Collection day must be between 1 and 28'
  return null
}

/** Managers set up (or change) a member's recurring debit-order mandate. */
export async function setDebitMandate(manager: Staff, member: Member, input: DebitMandateInput): Promise<void> {
  if (manager.role !== 'manager') throw new ActionError('Only a manager can set up a debit order')
  const err = checkDebitMandate(input)
  if (err) throw new ActionError(err)
  if (!member.branchId) throw new ActionError('This member has no branch')
  const ref = doc(db, 'mandates', member.id)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    const auditId = writeAudit(tx, manager, {
      action: snap.exists() ? 'debit.mandate.update' : 'debit.mandate.create',
      entity: 'member',
      entityId: member.id,
      summary: `${input.active ? 'Set up' : 'Paused'} debit order for ${memberCode(member.number)} · ${formatRand(input.amountCents)}/month`,
      before: snap.exists() ? snap.data() : null,
      after: { reference: input.reference.trim(), amountCents: input.amountCents, dayOfMonth: input.dayOfMonth, active: input.active },
    })
    tx.set(ref, {
      memberId: member.id,
      branchId: member.branchId,
      reference: input.reference.trim(),
      amountCents: input.amountCents,
      dayOfMonth: input.dayOfMonth,
      active: input.active,
      ...(snap.exists() ? {} : { createdAt: serverTimestamp() }),
      updatedAt: serverTimestamp(),
      lastAuditId: auditId,
    })
  })
}

/**
 * Block or clear a member's turnstile access for a failed debit order. The backend sets this
 * automatically from the Netcash result; a manager can also block or clear it by hand (for
 * example once the arrears are paid at reception).
 */
export async function setDebitBlock(manager: Staff, member: Member, blocked: boolean, reason = ''): Promise<void> {
  if (manager.role !== 'manager') throw new ActionError('Only a manager can change a debit block')
  const ref = doc(db, 'members', member.id)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists() || snap.data().deleted) throw new ActionError('This member no longer exists')
    const auditId = writeAudit(tx, manager, {
      action: blocked ? 'debit.block' : 'debit.clear',
      entity: 'member',
      entityId: member.id,
      summary: blocked
        ? `Blocked ${memberCode(member.number)} for an unpaid debit order${reason.trim() ? ` · ${reason.trim()}` : ''}`
        : `Cleared the debit block for ${memberCode(member.number)}`,
    })
    tx.update(ref, { debitBlocked: blocked, updatedAt: serverTimestamp(), lastAuditId: auditId })
  })
}

export function authMessage(e: unknown): string {
  const code = (e as { code?: string })?.code ?? ''
  if (e instanceof ActionError) return e.message
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'Wrong email or password'
    case 'auth/too-many-requests':
      return 'Too many tries. Wait a minute and try again.'
    case 'auth/network-request-failed':
      return 'No internet connection'
    case 'auth/email-already-in-use':
      return 'This email already has a login'
    case 'auth/weak-password':
      return 'Use at least 8 characters'
    case 'permission-denied':
      return 'You do not have permission to do that'
    case 'unavailable':
      return 'No internet connection. Try again.'
    default:
      return 'Something went wrong. Try again.'
  }
}

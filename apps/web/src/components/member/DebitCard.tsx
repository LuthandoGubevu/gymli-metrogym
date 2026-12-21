import { CircleAlert, Repeat } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, CardTitle, Pill, TextField } from '../ui'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'
import { authMessage, checkDebitMandate, setDebitBlock, setDebitMandate, type DebitMandateInput } from '../../data/actions'
import { useGym, useStaff } from '../../data/store'
import { formatRand, parseRand } from '../../lib/accounts'
import { memberCode, type DebitMandate, type Member } from '../../lib/types'

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`
}

function DebitModal({ member, mandate, open, onClose }: { member: Member; mandate: DebitMandate | null; open: boolean; onClose: () => void }) {
  const staff = useStaff()
  const toast = useToast()
  const [reference, setReference] = useState('')
  const [amount, setAmount] = useState('')
  const [day, setDay] = useState('1')
  const [active, setActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setReference(mandate?.reference ?? '')
    setAmount(mandate ? String(mandate.amountCents / 100) : '')
    setDay(String(mandate?.dayOfMonth ?? 1))
    setActive(mandate?.active ?? true)
    setError(null)
  }, [open, mandate])

  async function save() {
    const input: DebitMandateInput = {
      reference,
      amountCents: parseRand(amount) ?? -1,
      dayOfMonth: /^\d+$/.test(day.trim()) ? parseInt(day.trim(), 10) : -1,
      active,
    }
    const err = checkDebitMandate(input)
    if (err) {
      setError(err)
      return
    }
    setSaving(true)
    setError(null)
    try {
      await setDebitMandate(staff, member, input)
      toast('Debit order saved')
      onClose()
    } catch (e) {
      setError(authMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} width="md" eyebrow="Debit order" title={member.firstName} subtitle={memberCode(member.number)} locked={saving}>
      <div className="flex flex-col gap-14">
        <TextField label="Reference" value={reference} onChange={(e) => setReference(e.target.value)} data-autofocus placeholder="NC-1001" hint="Netcash mandate / contract reference" />
        <div className="grid grid-cols-2 gap-14">
          <TextField label="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="450" hint="per month, in Rands" />
          <TextField label="Collection day" value={day} onChange={(e) => setDay(e.target.value)} inputMode="numeric" placeholder="1" hint="1–28" />
        </div>
        <label className="flex items-center gap-10 text-15 font-semibold">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-18 accent-ink" />
          Collecting (uncheck to pause)
        </label>
        {error && <div className="text-14 font-medium text-red">{error}</div>}
        <div className="mt-2 flex gap-10">
          <Button variant="ghost" className="border-line-10" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button className="flex-1" loading={saving} onClick={save}>
            Save
          </Button>
        </div>
      </div>
    </Modal>
  )
}

/** Member profile: the recurring debit-order mandate and its block state. */
export function DebitCard({ member }: { member: Member }) {
  const staff = useStaff()
  const toast = useToast()
  const { mandates } = useGym()
  const isManager = staff.role === 'manager'
  const mandate = mandates.data.find((m) => m.memberId === member.id) ?? null
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)

  async function setBlock(blocked: boolean) {
    setBusy(true)
    try {
      await setDebitBlock(staff, member, blocked)
      toast(blocked ? `${member.firstName} blocked for an unpaid debit order` : 'Debit block cleared')
    } catch (e) {
      toast(authMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="p-28 max-md:p-18">
      <div className="mb-12 flex items-center justify-between gap-12">
        <CardTitle size={32} className="max-md:text-26">Debit order</CardTitle>
        {isManager &&
          (mandate ? (
            <Button variant="ghost" size="sm" className="border-line-10" onClick={() => setEditing(true)}>
              Edit
            </Button>
          ) : (
            <Button variant="ghost" size="sm" className="border-line-10" icon={Repeat} onClick={() => setEditing(true)}>
              Set up
            </Button>
          ))}
      </div>

      {member.debitBlocked && (
        <div className="mb-14 flex items-start gap-10 rounded-tile bg-red-soft px-16 py-12">
          <CircleAlert size={18} className="mt-1 shrink-0 text-red" />
          <div className="min-w-0 flex-1">
            <div className="text-15 font-semibold text-red-deep">Debit order unpaid</div>
            <div className="text-13 text-ink-2">Turned away at the turnstile until this is cleared.</div>
          </div>
          {isManager && (
            <Button size="sm" loading={busy} onClick={() => setBlock(false)}>
              Clear block
            </Button>
          )}
        </div>
      )}

      {mandate ? (
        <div className="flex flex-col gap-8 text-15">
          <Row label="Status">{mandate.active ? <Pill tone="green" size="sm">Active</Pill> : <Pill tone="neutral" size="sm">Paused</Pill>}</Row>
          <Row label="Amount">
            <span className="font-semibold tabular">{formatRand(mandate.amountCents)} / month</span>
          </Row>
          <Row label="Collection day">
            <span className="font-semibold tabular">{ordinal(mandate.dayOfMonth)}</span>
          </Row>
          <Row label="Reference">
            <span className="truncate font-semibold">{mandate.reference}</span>
          </Row>
          {isManager && !member.debitBlocked && (
            <button type="button" onClick={() => setBlock(true)} disabled={busy} className="mt-6 self-start text-13 font-semibold text-muted underline hover:text-ink">
              Mark this month unpaid
            </button>
          )}
        </div>
      ) : (
        <div className="text-14 text-muted">No debit order. {isManager ? 'Set one up to collect the membership monthly.' : 'A manager sets up debit orders.'}</div>
      )}

      {isManager && <DebitModal member={member} mandate={mandate} open={editing} onClose={() => setEditing(false)} />}
    </Card>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-12">
      <span className="text-muted">{label}</span>
      {children}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button, TextField, cx } from '../ui'
import { useToast } from '../ui/Toast'
import { adjustStock, authMessage } from '../../data/actions'
import { useStaff } from '../../data/store'
import type { Product } from '../../lib/types'

/** Receive new stock or correct the count, with a reason. Every change is audited. */
export function StockModal({ open, onClose, product }: { open: boolean; onClose: () => void; product: Product | null }) {
  const staff = useStaff()
  const toast = useToast()
  const [mode, setMode] = useState<'receive' | 'remove'>('receive')
  const [qty, setQty] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setMode('receive')
    setQty('')
    setReason('')
    setError(null)
  }, [open])

  if (!product) return null
  const n = /^\d+$/.test(qty.trim()) ? parseInt(qty.trim(), 10) : 0
  const next = product.stockQty + (mode === 'receive' ? n : -n)

  async function save() {
    if (n <= 0) {
      setError('Enter a quantity')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await adjustStock(staff, product!, mode === 'receive' ? n : -n, reason)
      toast(mode === 'receive' ? `Received ${n} × ${product!.name}` : `Removed ${n} × ${product!.name}`)
      onClose()
    } catch (e) {
      setError(authMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} width="md" eyebrow="Adjust stock" title={product.name} locked={saving}>
      <div className="flex flex-col gap-14">
        <div className="rounded-tile bg-field px-16 py-12 text-15">
          In stock now: <strong className="tabular">{product.stockQty}</strong>
          {n > 0 && (
            <span className="text-muted">
              {' → '}
              <strong className="text-ink tabular">{next < 0 ? 0 : next}</strong> after
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-8">
          {(['receive', 'remove'] as const).map((mo) => (
            <button
              key={mo}
              type="button"
              aria-pressed={mode === mo}
              onClick={() => setMode(mo)}
              className={cx('h-52 rounded-tile text-15 font-semibold', mode === mo ? 'bg-ink text-white' : 'bg-field hover:bg-chip')}
            >
              {mo === 'receive' ? 'Received' : 'Remove / correct'}
            </button>
          ))}
        </div>
        <TextField label="Quantity" value={qty} onChange={(e) => setQty(e.target.value)} inputMode="numeric" data-autofocus placeholder="12" />
        <TextField label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={mode === 'receive' ? 'New delivery' : 'Stock-take correction'} hint="optional" />
        {error && <div className="text-14 font-medium text-red">{error}</div>}
        <div className="flex gap-10">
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

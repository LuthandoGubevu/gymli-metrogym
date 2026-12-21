import { useEffect, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button, cx } from '../ui'
import { useToast } from '../ui/Toast'
import { recordSale, authMessage, type CartItem } from '../../data/actions'
import { formatRand } from '../../lib/accounts'
import { PAYMENT_METHOD_LABEL, SHOP_METHODS, type Product, type ShopMethod, type Sale } from '../../lib/types'
import { useStaff } from '../../data/store'

export interface CartLine {
  product: Product
  qty: number
}

/** Confirms a till sale and takes payment (cash / card / EFT). */
export function CheckoutModal({ open, onClose, branchId, lines, totalCents, onSold }: { open: boolean; onClose: () => void; branchId: string; lines: CartLine[]; totalCents: number; onSold: (s: Sale) => void }) {
  const staff = useStaff()
  const toast = useToast()
  const [method, setMethod] = useState<ShopMethod>('cash')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Reset to Cash each time the till opens, so the previous sale's method is never carried over.
  useEffect(() => {
    if (!open) return
    setMethod('cash')
    setError(null)
  }, [open])

  async function confirm() {
    setSaving(true)
    setError(null)
    try {
      const cart: CartItem[] = lines.map((l) => ({ productId: l.product.id, qty: l.qty }))
      const sale = await recordSale(staff, branchId, cart, method)
      toast(`Sold · ${formatRand(sale.totalCents)} · ${PAYMENT_METHOD_LABEL[method]}`)
      onSold(sale)
    } catch (e) {
      setError(authMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} width="md" eyebrow="Take payment" title={formatRand(totalCents)} locked={saving}>
      <div className="flex flex-col gap-18">
        <div>
          {lines.map((l) => (
            <div key={l.product.id} className="flex items-center justify-between border-t border-line-6 py-8 text-15 first:border-t-0">
              <span className="font-semibold">
                {l.qty} × {l.product.name}
              </span>
              <span className="font-bold tabular">{formatRand(l.product.priceCents * l.qty)}</span>
            </div>
          ))}
        </div>
        <div>
          <div className="mb-8 text-14 font-semibold text-ink-2">How did they pay?</div>
          <div className="grid grid-cols-3 gap-8">
            {SHOP_METHODS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={method === m}
                onClick={() => setMethod(m)}
                className={cx('h-52 rounded-tile text-15 font-semibold', method === m ? 'bg-ink text-white' : 'bg-field hover:bg-chip')}
              >
                {PAYMENT_METHOD_LABEL[m]}
              </button>
            ))}
          </div>
        </div>
        {error && <div className="text-14 font-medium text-red">{error}</div>}
        <div className="flex gap-10">
          <Button variant="ghost" className="border-line-10" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button className="flex-1" loading={saving} onClick={confirm}>
            Charge {formatRand(totalCents)}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

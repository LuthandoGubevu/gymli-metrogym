import { useEffect, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button, TextField } from '../ui'
import { useToast } from '../ui/Toast'
import { addProduct, updateProduct, archiveProduct, checkProduct, authMessage, type ProductInput } from '../../data/actions'
import { parseRand } from '../../lib/accounts'
import { LOW_STOCK_DEFAULT, type Product } from '../../lib/types'
import { useStaff } from '../../data/store'

/** Stock managers add a product to the branch price list, or edit one. */
export function ProductModal({ open, onClose, branchId, product, onAdjustStock }: { open: boolean; onClose: () => void; branchId: string; product: Product | null; onAdjustStock?: () => void }) {
  const staff = useStaff()
  const toast = useToast()
  const editing = !!product
  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [price, setPrice] = useState('')
  const [stock, setStock] = useState('')
  const [low, setLow] = useState(String(LOW_STOCK_DEFAULT))
  const [active, setActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(product?.name ?? '')
    setSku(product?.sku ?? '')
    setPrice(product ? String(product.priceCents / 100) : '')
    setStock(product ? String(product.stockQty) : '')
    setLow(String(product?.lowStockAt ?? LOW_STOCK_DEFAULT))
    setActive(product?.active ?? true)
    setError(null)
    setRemoving(false)
  }, [open, product])

  const whole = (t: string) => (/^\d+$/.test(t.trim()) ? parseInt(t.trim(), 10) : -1)

  async function save() {
    const priceCents = parseRand(price)
    const input: ProductInput = {
      name,
      sku,
      priceCents: priceCents ?? -1,
      // Editing never changes stock here — stock goes through Adjust stock (audited receipt/correction).
      stockQty: product ? product.stockQty : whole(stock),
      lowStockAt: whole(low),
      active,
    }
    const err = checkProduct(input)
    if (err) {
      setError(err)
      return
    }
    setSaving(true)
    setError(null)
    try {
      if (product) {
        await updateProduct(staff, product, input)
        toast('Product saved')
      } else {
        await addProduct(staff, branchId, input)
        toast(`${name.trim()} added`)
      }
      onClose()
    } catch (e) {
      setError(authMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!product) return
    setSaving(true)
    setError(null)
    try {
      await archiveProduct(staff, product)
      toast(`${product.name} removed`)
      onClose()
    } catch (e) {
      setError(authMessage(e))
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} width="md" eyebrow={editing ? 'Edit product' : 'New product'} title={product ? product.name : 'Add a product'} locked={saving}>
      <div className="flex flex-col gap-14">
        <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} data-autofocus placeholder="Water 500 ml" />
        <div className="grid grid-cols-2 gap-14">
          <TextField label="Price" value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="15" hint="in Rands" />
          <TextField label="Code" value={sku} onChange={(e) => setSku(e.target.value)} placeholder="WAT500" hint="optional" />
        </div>
        {editing ? (
          <>
            <button type="button" onClick={onAdjustStock} className="flex items-center justify-between rounded-tile bg-field px-16 py-14 text-left hover:bg-chip">
              <span className="text-15 font-semibold">
                In stock: <span className="tabular">{product!.stockQty}</span>
              </span>
              <span className="text-14 font-semibold text-muted">Adjust stock →</span>
            </button>
            <div className="grid grid-cols-2 items-center gap-14">
              <TextField label="Warn at" value={low} onChange={(e) => setLow(e.target.value)} inputMode="numeric" hint="0 = never" />
              <label className="mt-20 flex items-center gap-10 text-15 font-semibold">
                <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-18 accent-ink" />
                On sale
              </label>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-14">
            <TextField label="Stock on hand" value={stock} onChange={(e) => setStock(e.target.value)} inputMode="numeric" placeholder="24" />
            <TextField label="Warn at" value={low} onChange={(e) => setLow(e.target.value)} inputMode="numeric" hint="0 = never" />
          </div>
        )}
        {error && <div className="text-14 font-medium text-red">{error}</div>}
        <div className="mt-2 flex gap-10">
          <Button variant="ghost" className="border-line-10" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button className="flex-1" loading={saving} onClick={save}>
            {editing ? 'Save' : 'Add product'}
          </Button>
        </div>
        {editing &&
          (removing ? (
            <div className="flex items-center gap-10 rounded-tile bg-field px-14 py-12">
              <span className="min-w-0 flex-1 text-14 font-semibold text-red">Remove this product?</span>
              <button type="button" onClick={() => setRemoving(false)} disabled={saving} className="h-34 rounded-full bg-white px-14 text-13 font-semibold">
                Keep
              </button>
              <button type="button" onClick={remove} disabled={saving} className="h-34 rounded-full bg-red px-14 text-13 font-semibold text-white disabled:opacity-60">
                Remove
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setRemoving(true)} disabled={saving} className="self-start text-13 font-semibold text-muted hover:text-red">
              Remove product
            </button>
          ))}
      </div>
    </Modal>
  )
}

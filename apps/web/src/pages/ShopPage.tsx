import { Minus, Package, Pencil, Plus, Receipt, ShoppingBag } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button, Card, CardTitle, EmptyState, ErrorNote, IconButton, PageHeader, Pill, SkeletonRows, cx } from '../components/ui'
import { CheckoutModal, type CartLine } from '../components/shop/CheckoutModal'
import { ProductModal } from '../components/shop/ProductModal'
import { StockModal } from '../components/shop/StockModal'
import { useToast } from '../components/ui/Toast'
import { authMessage, restoreProduct, voidSale } from '../data/actions'
import { useGym, useStaff } from '../data/store'
import { formatRand, stockValue } from '../lib/accounts'
import { timeAtGym } from '../lib/dates'
import { canManageStock, isLowStock, PAYMENT_METHOD_LABEL, SHOP_METHODS, saleItemCount, type Product, type Sale } from '../lib/types'

function ProductCard({ p, inCart, canEdit, onAdd, onEdit }: { p: Product; inCart: number; canEdit: boolean; onAdd: () => void; onEdit: () => void }) {
  const out = p.stockQty <= 0
  const low = isLowStock(p)
  return (
    <div className={cx('relative flex flex-col rounded-tile border p-14', out ? 'border-line-6 bg-field' : 'border-line-10 bg-white')}>
      {canEdit && (
        <IconButton icon={Pencil} label={`Edit ${p.name}`} size={34} variant="line" className="absolute top-8 right-8 z-10 border-line-10 bg-white" onClick={onEdit} />
      )}
      {inCart > 0 && <div className="absolute top-10 left-10 z-10 flex size-24 items-center justify-center rounded-full bg-ink text-12 font-bold text-white tabular">{inCart}</div>}
      <button type="button" disabled={out} onClick={onAdd} className={cx('flex flex-1 flex-col text-left', out ? 'cursor-not-allowed opacity-60' : 'cursor-pointer')}>
        {p.imageUrl && (
          <div className="mb-10 aspect-[4/3] overflow-hidden rounded-tile bg-field">
            <img src={p.imageUrl} alt="" className="size-full object-cover" />
          </div>
        )}
        <div className="pr-32 text-15 leading-tight font-semibold">{p.name}</div>
        {p.sku && <div className="mt-2 text-12 text-muted">{p.sku}</div>}
        <div className="mt-auto flex items-center gap-8 pt-16">
          <span className="text-18 font-extrabold tracking-tight stretch-66 tabular">{formatRand(p.priceCents)}</span>
          <span className="flex-1" />
          {out ? <Pill tone="red" size="sm">Sold out</Pill> : low ? <Pill tone="yellow" size="sm">{p.stockQty} left</Pill> : <span className="text-13 text-muted tabular">{p.stockQty} in stock</span>}
        </div>
      </button>
    </div>
  )
}

function SalesToday({ sales, isManager }: { sales: Sale[]; isManager: boolean }) {
  const toast = useToast()
  const staff = useStaff()
  const [confirming, setConfirming] = useState<string | null>(null)
  const totalToday = sales.reduce((n, s) => n + s.totalCents, 0)

  async function doVoid(sale: Sale) {
    try {
      await voidSale(staff, sale)
      toast('Sale voided')
    } catch (e) {
      toast(authMessage(e))
    } finally {
      setConfirming(null)
    }
  }

  return (
    <Card className="p-28 max-md:p-18">
      <div className="mb-16 flex flex-wrap items-center gap-14">
        <CardTitle>Sales today</CardTitle>
        <div className="flex-1" />
        <span className="text-14 text-muted tabular">
          {sales.length} sale{sales.length === 1 ? '' : 's'}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-8 max-md:grid-cols-2">
        <div className="rounded-tile bg-ink px-16 py-12 text-white max-md:col-span-2">
          <div className="text-12 text-on-ink-soft">Taken today</div>
          <div className="text-32 leading-none font-extrabold stretch-66 tabular">{formatRand(totalToday)}</div>
        </div>
        {SHOP_METHODS.map((m) => {
          const cents = sales.filter((s) => s.method === m).reduce((n, s) => n + s.totalCents, 0)
          return (
            <div key={m} className="rounded-tile bg-field px-16 py-12">
              <div className="text-12 text-muted">{PAYMENT_METHOD_LABEL[m]}</div>
              <div className="text-20 font-bold tabular">{formatRand(cents)}</div>
            </div>
          )
        })}
      </div>

      <div className="mt-22 mb-4 text-14 font-semibold text-ink-2">Receipts</div>
      {sales.length === 0 ? (
        <EmptyState icon={Receipt} title="No sales yet today">
          Sales show here as soon as they are rung up.
        </EmptyState>
      ) : (
        <div>
          {sales.map((s) => (
            <div key={s.id} className="flex items-center gap-14 border-t border-line-6 py-10 max-md:gap-10">
              <span className="w-56 shrink-0 text-14 font-semibold tabular max-md:w-48">{timeAtGym(s.at)}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-15 font-semibold">{s.lines.map((l) => `${l.qty}× ${l.name}`).join(', ')}</div>
                <div className="mt-2 text-13 text-muted tabular">
                  {saleItemCount(s)} item{saleItemCount(s) === 1 ? '' : 's'} · {PAYMENT_METHOD_LABEL[s.method]} · {s.soldBy.name.split(' ')[0]}
                </div>
              </div>
              <span className="text-16 font-bold tabular">{formatRand(s.totalCents)}</span>
              {isManager &&
                (confirming === s.id ? (
                  <span className="flex shrink-0 items-center gap-6">
                    <button type="button" onClick={() => doVoid(s)} className="h-32 rounded-full bg-red px-12 text-13 font-semibold text-white">
                      Void
                    </button>
                    <button type="button" onClick={() => setConfirming(null)} className="h-32 rounded-full bg-field px-12 text-13 font-semibold">
                      Keep
                    </button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirming(s.id)} className="h-32 shrink-0 rounded-full border border-line-10 px-12 text-13 font-semibold text-muted hover:bg-field">
                    Void
                  </button>
                ))}
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

export function ShopPage() {
  const staff = useStaff()
  const toast = useToast()
  const { branch, products, todaySales } = useGym()
  const isManager = staff.role === 'manager'
  const canStock = canManageStock(staff)
  const [cart, setCart] = useState<Record<string, number>>({})
  const [checkout, setCheckout] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [stockFor, setStockFor] = useState<Product | null>(null)
  const [adding, setAdding] = useState(false)

  const byId = useMemo(() => new Map(products.data.map((p) => [p.id, p])), [products.data])
  const onSale = products.data.filter((p) => p.active && !p.archived)
  const offSale = products.data.filter((p) => !p.active && !p.archived)
  const removed = products.data.filter((p) => p.archived)
  const lowCount = onSale.filter((p) => p.stockQty <= 0 || isLowStock(p)).length
  const stock = useMemo(() => stockValue(products.data), [products.data])

  async function doRestore(p: Product) {
    try {
      await restoreProduct(staff, p)
      toast(`${p.name} restored`)
    } catch (e) {
      toast(authMessage(e))
    }
  }

  const lines: CartLine[] = Object.entries(cart)
    .map(([id, qty]) => {
      const product = byId.get(id)
      return product ? { product, qty } : null
    })
    .filter((x): x is CartLine => x !== null)
  const totalCents = lines.reduce((n, l) => n + l.product.priceCents * l.qty, 0)

  function add(p: Product) {
    setCart((c) => {
      const next = (c[p.id] ?? 0) + 1
      return next > p.stockQty ? c : { ...c, [p.id]: next }
    })
  }
  function setQty(p: Product, qty: number) {
    setCart((c) => {
      if (qty <= 0) {
        const copy = { ...c }
        delete copy[p.id]
        return copy
      }
      return { ...c, [p.id]: Math.min(qty, p.stockQty) }
    })
  }

  return (
    <>
      <PageHeader
        eyebrow={branch ? `Shop · ${branch.name}` : 'Shop'}
        title="Shop"
        actions={
          <div className="flex items-center gap-10">
            {canStock && lowCount > 0 && <Pill tone="yellow">{lowCount} low on stock</Pill>}
            {canStock && branch && (
              <Button variant="glass" size="lg" icon={Plus} onClick={() => setAdding(true)}>
                Add product
              </Button>
            )}
          </div>
        }
      />

      {products.error && <ErrorNote>{products.error}</ErrorNote>}

      {canStock && !products.loading && products.data.some((p) => !p.archived) && (
        <Card className="mb-20 p-20 max-md:p-16">
          <div className="mb-14 flex items-center gap-10">
            <CardTitle>Stock overview</CardTitle>
            {lowCount > 0 && <Pill tone="yellow" size="sm">{lowCount} low or out</Pill>}
          </div>
          <div className="grid grid-cols-4 gap-8 max-md:grid-cols-2">
            <div className="rounded-tile bg-field px-16 py-12">
              <div className="text-12 text-muted">On sale</div>
              <div className="text-28 leading-none font-extrabold stretch-66 tabular">{onSale.length}</div>
            </div>
            <div className="rounded-tile bg-field px-16 py-12">
              <div className="text-12 text-muted">Units in stock</div>
              <div className="text-28 leading-none font-extrabold stretch-66 tabular">{stock.items}</div>
            </div>
            <div className="rounded-tile bg-ink px-16 py-12 text-white">
              <div className="text-12 text-on-ink-soft">Stock value</div>
              <div className="text-28 leading-none font-extrabold stretch-66 tabular">{formatRand(stock.cents)}</div>
            </div>
            <div className="rounded-tile bg-field px-16 py-12">
              <div className="text-12 text-muted">Low or out</div>
              <div className="text-28 leading-none font-extrabold stretch-66 tabular">{lowCount}</div>
            </div>
          </div>
        </Card>
      )}

      <div className="grid items-start gap-20 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-16">
          <Card className="p-20 max-md:p-16">
            {products.loading ? (
              <SkeletonRows rows={4} />
            ) : onSale.length === 0 ? (
              <EmptyState icon={Package} title="No products yet" action={canStock && branch ? <Button icon={Plus} onClick={() => setAdding(true)}>Add a product</Button> : undefined}>
                {canStock ? 'Add what the gym sells at reception — water, shakes, gloves, a day towel.' : 'A manager adds what the gym sells at reception.'}
              </EmptyState>
            ) : (
              <div className="grid grid-cols-3 gap-12 max-lg:grid-cols-2 max-md:grid-cols-2">
                {onSale.map((p) => (
                  <ProductCard key={p.id} p={p} inCart={cart[p.id] ?? 0} canEdit={canStock} onAdd={() => add(p)} onEdit={() => setEditing(p)} />
                ))}
              </div>
            )}
          </Card>

          {canStock && offSale.length > 0 && (
            <Card className="p-20 max-md:p-16">
              <div className="mb-12 text-14 font-semibold text-ink-2">Off sale ({offSale.length})</div>
              <div className="grid grid-cols-3 gap-12 max-lg:grid-cols-2 max-md:grid-cols-2">
                {offSale.map((p) => (
                  <button key={p.id} type="button" onClick={() => setEditing(p)} className="flex items-center justify-between rounded-tile border border-line-6 bg-field px-14 py-12 text-left">
                    <span className="min-w-0 truncate text-14 font-semibold text-muted">{p.name}</span>
                    <Pencil size={15} className="shrink-0 text-muted" />
                  </button>
                ))}
              </div>
            </Card>
          )}

          {canStock && removed.length > 0 && (
            <Card className="p-20 max-md:p-16">
              <div className="mb-12 text-14 font-semibold text-ink-2">Removed ({removed.length})</div>
              <div className="flex flex-col gap-8">
                {removed.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-10 rounded-tile border border-line-6 bg-field px-14 py-12">
                    <span className="min-w-0 truncate text-14 font-semibold text-muted">
                      {p.name} · {formatRand(p.priceCents)}
                    </span>
                    <button type="button" onClick={() => doRestore(p)} className="h-32 shrink-0 rounded-full border border-line-10 px-12 text-13 font-semibold hover:bg-chip">
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        <aside className="lg:sticky lg:top-28">
          <Card className="p-20 max-md:p-16">
            <CardTitle size={26}>Basket</CardTitle>
            {lines.length === 0 ? (
              <EmptyState icon={ShoppingBag} title="Basket empty">
                Tap a product to add it.
              </EmptyState>
            ) : (
              <>
                <div className="mt-6">
                  {lines.map((l) => (
                    <div key={l.product.id} className="flex items-center gap-10 border-t border-line-6 py-10 first:border-t-0">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-15 font-semibold">{l.product.name}</div>
                        <div className="text-13 text-muted tabular">{formatRand(l.product.priceCents)} each</div>
                      </div>
                      <div className="flex items-center gap-6">
                        <IconButton icon={Minus} label="One fewer" size={34} variant="line" className="border-line-10" onClick={() => setQty(l.product, l.qty - 1)} />
                        <span className="w-20 text-center text-15 font-bold tabular">{l.qty}</span>
                        <IconButton icon={Plus} label="One more" size={34} variant="line" className="border-line-10" disabled={l.qty >= l.product.stockQty} onClick={() => setQty(l.product, l.qty + 1)} />
                      </div>
                      <span className="w-64 shrink-0 text-right text-15 font-bold tabular">{formatRand(l.product.priceCents * l.qty)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-14 flex items-center justify-between border-t border-line-10 pt-14">
                  <span className="text-15 font-semibold text-ink-2">Total</span>
                  <span className="text-28 font-extrabold tracking-tight stretch-66 tabular">{formatRand(totalCents)}</span>
                </div>
                <div className="mt-14 flex gap-10">
                  <Button variant="ghost" className="border-line-10" onClick={() => setCart({})}>
                    Clear
                  </Button>
                  <Button className="flex-1" icon={ShoppingBag} onClick={() => setCheckout(true)}>
                    Take payment
                  </Button>
                </div>
              </>
            )}
          </Card>
        </aside>
      </div>

      <SalesToday sales={todaySales.data} isManager={isManager} />

      {branch && <CheckoutModal open={checkout} onClose={() => setCheckout(false)} branchId={branch.id} lines={lines} totalCents={totalCents} onSold={() => { setCart({}); setCheckout(false) }} />}
      {branch && <ProductModal open={adding} onClose={() => setAdding(false)} branchId={branch.id} product={null} />}
      {branch && <ProductModal open={!!editing} onClose={() => setEditing(null)} branchId={branch.id} product={editing} onAdjustStock={() => { setStockFor(editing); setEditing(null) }} />}
      <StockModal open={!!stockFor} onClose={() => setStockFor(null)} product={stockFor} />
    </>
  )
}

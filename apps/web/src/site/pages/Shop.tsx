import { useEffect, useState } from 'react'
import { PackageOpen, ShoppingBag } from 'lucide-react'
import { Eyebrow, Section } from '../ui'
import { formatRand } from '../../lib/accounts'
import { useSiteBranches, useSiteProducts } from '../useSiteProducts'
import type { Product } from '../../lib/types'

function ProductCard({ p }: { p: Product }) {
  const out = p.stockQty <= 0
  const msg = encodeURIComponent(`Hi MetroGym, I'd like to reserve: ${p.name} (${formatRand(p.priceCents)})`)
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--mg-line)] bg-[#1d1d1d]">
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#161616]">
        {p.imageUrl ? (
          <img src={p.imageUrl} alt={p.name} className="size-full object-cover" />
        ) : (
          <div className="mg-panel-grid flex size-full items-center justify-center">
            <ShoppingBag size={30} className="mg-gold opacity-50" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-20">
        <div className="flex items-start justify-between gap-10">
          <div className="mg-head text-18">{p.name}</div>
          {out ? (
            <span className="shrink-0 rounded-full bg-[#3a2020] px-10 py-4 text-11 font-bold text-[#ff9b9b]">Sold out</span>
          ) : (
            <span className="shrink-0 rounded-full bg-[#1e2e1e] px-10 py-4 text-11 font-bold text-[#8fe08f]">In stock</span>
          )}
        </div>
        {p.sku && <div className="mt-2 text-12 text-[var(--mg-muted)]">{p.sku}</div>}
        <div className="mt-auto flex items-center justify-between pt-20">
          <span className="mg-head mg-gold text-26">{formatRand(p.priceCents)}</span>
          <a
            href={`https://wa.me/?text=${msg}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`rounded-full px-14 py-8 text-13 font-bold ${out ? 'pointer-events-none border border-[var(--mg-line)] text-[var(--mg-muted)] opacity-60' : 'bg-[#c9a24a] text-[#121212] hover:bg-[#d8b668]'}`}
          >
            Reserve
          </a>
        </div>
      </div>
    </div>
  )
}

export function Shop() {
  const branches = useSiteBranches()
  const [branchId, setBranchId] = useState<string | null>(null)
  useEffect(() => {
    if (!branchId && branches.length > 0) setBranchId(branches[0].id)
  }, [branches, branchId])
  const { products, loading } = useSiteProducts(branchId)

  return (
    <>
      <section className="mg-hero-grid px-20 py-64 md:px-40 md:py-[110px]">
        <div className="mx-auto w-full max-w-[1180px]">
          <Eyebrow>Now online</Eyebrow>
          <h1 className="mg-head mt-14 text-40 md:text-72">
            The <span className="mg-gold">shop</span>
          </h1>
          <p className="mt-16 max-w-[640px] text-15 leading-relaxed text-[var(--mg-muted)] md:text-17">
            Water, shakes, gloves and gear — with live prices and availability at your branch. Reserve on WhatsApp and
            collect at reception.
          </p>
        </div>
      </section>

      <Section>
        {/* Branch picker */}
        {branches.length > 1 && (
          <div className="mb-28 flex flex-wrap gap-8">
            {branches.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBranchId(b.id)}
                className={`rounded-full px-16 py-9 text-13 font-bold transition-colors ${
                  b.id === branchId ? 'bg-[#c9a24a] text-[#121212]' : 'border border-[var(--mg-line)] text-[var(--mg-muted)] hover:text-[var(--mg-text)]'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="py-40 text-center text-14 text-[var(--mg-muted)]">Loading the shop…</div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-[var(--mg-line)] bg-[#1b1b1b] p-40 text-center">
            <PackageOpen size={34} className="mg-gold mx-auto" />
            <div className="mg-head mt-16 text-22">Nothing on sale here yet</div>
            <p className="mt-8 text-14 text-[var(--mg-muted)]">Check back soon — our branches are stocking up.</p>
          </div>
        ) : (
          <div className="grid gap-16 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        )}

        <div className="mt-28 flex items-center gap-10 text-13 text-[var(--mg-muted)]">
          <ShoppingBag size={16} className="mg-gold" />
          Browse-only for now — reserve on WhatsApp and pay at reception. Online checkout is coming soon.
        </div>
      </Section>
    </>
  )
}

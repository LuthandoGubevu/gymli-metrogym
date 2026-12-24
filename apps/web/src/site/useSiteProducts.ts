import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { toBranch, toProduct } from '../data/convert'
import type { Branch, Product } from '../lib/types'

/** Branches, read publicly for the consumer site's branch picker. */
export function useSiteBranches(): Branch[] {
  const [branches, setBranches] = useState<Branch[]>([])
  useEffect(() => {
    return onSnapshot(
      collection(db, 'branches'),
      (snap) => setBranches(snap.docs.map((d) => toBranch(d.id, d.data())).sort((a, b) => a.name.localeCompare(b.name))),
      () => setBranches([]),
    )
  }, [])
  return branches
}

/**
 * Live products for one branch, filtered to what a customer should see
 * (on sale and not removed). Reads by branchId only — no composite index needed —
 * and filters active/archived on the client.
 */
export function useSiteProducts(branchId: string | null): { products: Product[]; loading: boolean } {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!branchId) {
      setProducts([])
      setLoading(false)
      return
    }
    setLoading(true)
    return onSnapshot(
      query(collection(db, 'products'), where('branchId', '==', branchId)),
      (snap) => {
        const list = snap.docs
          .map((d) => toProduct(d.id, d.data()))
          .filter((p) => p.active && !p.archived)
          .sort((a, b) => a.name.localeCompare(b.name))
        setProducts(list)
        setLoading(false)
      },
      () => {
        setProducts([])
        setLoading(false)
      },
    )
  }, [branchId])
  return { products, loading }
}

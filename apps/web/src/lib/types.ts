import type { DeniedReason, PeriodKind } from './access'
import type { LocalDate } from './dates'
import type { IdType } from './idNumber'

export type Role = 'front_desk' | 'manager' | 'device'

export const ROLE_LABEL: Record<Role, string> = {
  front_desk: 'Front desk',
  manager: 'Manager',
  device: 'Check-in PC',
}

export interface Actor {
  uid: string
  name: string
}

export interface Staff {
  uid: string
  name: string
  email: string
  role: Role
  active: boolean
  /** Front desk and check-in PCs belong to one branch; managers see all (null). */
  branchId: string | null
  /** Front desk may add/adjust stock and manage products only when a manager grants this. Managers always can. */
  canManageStock?: boolean
}

/** Who may add products and receive/adjust stock: managers always, front desk only if granted. */
export const canManageStock = (s: Pick<Staff, 'role' | 'canManageStock'>) => s.role === 'manager' || s.canManageStock === true

export type PriceKey = 'day' | 'm1' | 'm3' | 'm6' | 'm12'
/** Price list per branch, in cents. A missing price means staff type the amount. */
export type Prices = Partial<Record<PriceKey, number | null>>

export interface Branch {
  id: string
  name: string
  prices: Prices
}

export interface Period {
  id: string
  kind: PeriodKind
  qty: number
  start: LocalDate
  end: LocalDate
  loggedBy: Actor
  /** ms since epoch */
  loggedAt: number
  deleted?: boolean
  changedBy?: Actor
  changedAt?: number
  /** How they paid. Missing on older or imported payments. */
  method?: PaymentMethod
  /** Brought over from the previous system by CSV import: access only, not a payment (kept out of Accounts). */
  imported?: boolean
  /** Amount paid in cents (R450 = 45000). Missing on older or imported payments. */
  amountCents?: number
}

export type PaymentMethod = 'cash' | 'card' | 'eft' | 'debit_order'
export const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'card', 'eft', 'debit_order']
export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: 'Cash',
  card: 'Card',
  eft: 'EFT',
  debit_order: 'Debit order',
}

/**
 * Personal details, kept in members/{id}/private/details: readable by staff only,
 * never synced to the check-in PC.
 */
export interface MemberDetails {
  email: string
  dateOfBirth: string
  idType: IdType | null
  /** Last 3 characters of the ID, for the masked display */
  idLast3: string
  emergencyName: string
  emergencyPhone: string
  notes: string
}

/** Full ID number, kept in members/{id}/private/identity: managers only. */
export interface MemberIdentity {
  idType: IdType
  idNumber: string
}

export const EMPTY_DETAILS: MemberDetails = {
  email: '',
  dateOfBirth: '',
  idType: null,
  idLast3: '',
  emergencyName: '',
  emergencyPhone: '',
  notes: '',
}

export interface Fingerprint {
  finger: string
  enrolledAt: number
}

export interface Member {
  id: string
  number: number
  firstName: string
  lastName: string
  cellphone: string
  periods: Period[]
  fingerprint: Fingerprint | null
  createdAt: number
  deleted: boolean
  /** Home branch. Missing only on records from before branches were set up. */
  branchId: string | null
  /** True while a failed debit order is unresolved: the member is turned away at the turnstile. */
  debitBlocked?: boolean
}

export interface DoorLog {
  id: string
  deviceId: string
  branchId: string | null
  memberId: string | null
  memberName: string | null
  memberNumber: number | null
  result: 'allowed' | 'denied'
  reason: DeniedReason | null
  /** Text shown on the turnstile screen, e.g. "Membership ended 30 Sep" */
  text: string
  /** Paid until at the time of the scan (allowed scans) */
  paidUntil: LocalDate | null
  at: number
  date: LocalDate
  offline: boolean
}

export interface Device {
  id: string
  name: string
  branchId: string | null
  lastSeenAt: number
  mode: 'simulation' | 'hardware'
  readerConnected: boolean
  relayConnected: boolean
  pendingLogs: number
  appVersion: string
  /** Reader make reported by the PC, e.g. "ZKTeco ZK9500" (empty from older versions). */
  reader: string
}

export type EnrolStatus = 'pending' | 'scanning' | 'done' | 'failed' | 'cancelled'

export interface EnrolRequest {
  id: string
  memberId: string
  memberName: string
  memberNumber: number
  status: EnrolStatus
  /** Scans captured so far (0–4) */
  step: number
  /** Raised by staff each time they press Capture scan */
  captureSeq: number
  message: string
  requestedBy: Actor
  createdAt: number
}

export interface AuditEntry {
  id: string
  at: number
  actor: Actor & { role: Role }
  action: string
  entity: string
  entityId: string
  summary: string
  before: unknown
  after: unknown
}

export const memberName = (m: Pick<Member, 'firstName' | 'lastName'>) => `${m.firstName} ${m.lastName}`.trim()
export const memberCode = (n: number) => `GY-${n}`
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0]!.toUpperCase())
    .filter((_, i, a) => i === 0 || i === a.length - 1)
    .join('')

/** "082 *** 4101" — personal data is masked in lists. */
export function maskCellphone(c: string): string {
  const digits = c.replace(/\D/g, '')
  if (digits.length < 7) return c
  return `${digits.slice(0, 3)} *** ${digits.slice(-4)}`
}

/** "082 123 4101" */
export function formatCellphone(c: string): string {
  const d = c.replace(/\D/g, '')
  if (d.length === 10) return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`
  return c
}

/** Heartbeat every 15 s; 60 s leaves room for a few missed beats and a PC clock that is slightly off. */
export const DEVICE_ONLINE_MS = 60_000
export const isDeviceOnline = (d: Device | undefined, now: number) => !!d && now - d.lastSeenAt < DEVICE_ONLINE_MS

/* ---------------- Shop: products & sales ---------------- */

/** Till payments: cash, card or EFT. No debit order at the till. */
export type ShopMethod = Extract<PaymentMethod, 'cash' | 'card' | 'eft'>
export const SHOP_METHODS: ShopMethod[] = ['cash', 'card', 'eft']

/** Default low-stock threshold for a new product (staff can change it). */
export const LOW_STOCK_DEFAULT = 5

/** A thing the gym sells at reception (water, shakes, gloves, a day towel …). */
export interface Product {
  id: string
  branchId: string | null
  name: string
  /** Short code or barcode; optional, not forced unique. */
  sku: string
  priceCents: number
  stockQty: number
  /** Warn when stock is at or below this. 0 = never warn. */
  lowStockAt: number
  active: boolean
  /** Small inline product photo (a resized JPEG data URL), shown to customers. '' = none. */
  imageUrl?: string
  /** Soft-removed from the shop entirely. Kept so past sales still resolve its name and price. */
  archived?: boolean
  createdAt: number
}

/** One line on a till sale. Name/sku/price are snapshotted so old receipts never change. */
export interface SaleLine {
  productId: string
  name: string
  sku: string
  /** Unit price at the time of sale, in cents. */
  priceCents: number
  qty: number
  /** priceCents × qty */
  lineCents: number
}

export interface Sale {
  id: string
  branchId: string | null
  lines: SaleLine[]
  totalCents: number
  method: ShopMethod
  soldBy: Actor
  at: number
  date: LocalDate
  /** Manager soft-delete (a mistaken sale); kept out of totals. */
  deleted?: boolean
}

export const saleItemCount = (s: Pick<Sale, 'lines'>) => s.lines.reduce((n, l) => n + l.qty, 0)
export const isLowStock = (p: Pick<Product, 'stockQty' | 'lowStockAt'>) => p.lowStockAt > 0 && p.stockQty <= p.lowStockAt

/* ---------------- Debit orders (Netcash) ---------------- */

/**
 * A recurring debit-order mandate for a member, kept at mandates/{memberId}.
 * The reference is the Netcash mandate/contract id (or a manual note before Netcash is live).
 * Collections are run by the backend (Cloud Functions); see docs/debit-orders-scope.md.
 */
export interface DebitMandate {
  memberId: string
  branchId: string | null
  reference: string
  /** Monthly amount collected, in cents. */
  amountCents: number
  /** Day of the month the collection runs (1–28). */
  dayOfMonth: number
  active: boolean
  createdAt: number
}

/** One collection attempt against a member, written by the backend from the Netcash result. */
export type DebitItemStatus = 'submitted' | 'paid' | 'failed'
export interface DebitItem {
  id: string
  runId: string
  memberId: string
  memberName: string
  memberNumber: number
  branchId: string | null
  amountCents: number
  status: DebitItemStatus
  /** Netcash reason text on a failure (e.g. "Insufficient funds"). */
  reason: string
  at: number
  date: LocalDate
}

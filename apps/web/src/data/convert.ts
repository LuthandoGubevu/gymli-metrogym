import { Timestamp, type DocumentData } from 'firebase/firestore'
import type { Branch, Prices, DebitItem, DebitMandate, Device, DoorLog, EnrolRequest, Member, Period, Product, Sale, SaleLine, Staff, AuditEntry } from '../lib/types'

export const ms = (v: unknown): number => {
  if (v instanceof Timestamp) return v.toMillis()
  if (typeof v === 'number') return v
  return 0
}

export function toMember(id: string, d: DocumentData): Member {
  return {
    id,
    number: d.number ?? 0,
    firstName: d.firstName ?? '',
    lastName: d.lastName ?? '',
    cellphone: d.cellphone ?? '',
    periods: ((d.periods ?? []) as Period[]).map((p) => ({ ...p })),
    fingerprint: d.fingerprint ? { finger: d.fingerprint.finger, enrolledAt: ms(d.fingerprint.enrolledAt) } : null,
    createdAt: ms(d.createdAt),
    deleted: !!d.deleted,
    branchId: d.branchId ?? null,
    debitBlocked: d.debitBlocked === true,
  }
}

export function toStaff(uid: string, d: DocumentData): Staff {
  return { uid, name: d.name ?? '', email: d.email ?? '', role: d.role, active: d.active !== false, branchId: d.branchId ?? null, canManageStock: d.canManageStock === true }
}

export function toDoorLog(id: string, d: DocumentData): DoorLog {
  return {
    id,
    deviceId: d.deviceId ?? '',
    branchId: d.branchId ?? null,
    memberId: d.memberId ?? null,
    memberName: d.memberName ?? null,
    memberNumber: d.memberNumber ?? null,
    result: d.result,
    reason: d.reason ?? null,
    text: d.text ?? '',
    paidUntil: d.paidUntil ?? null,
    at: ms(d.at),
    date: d.date,
    offline: !!d.offline,
  }
}

export function toDevice(id: string, d: DocumentData): Device {
  return {
    id,
    name: d.name ?? 'Turnstile 1',
    branchId: d.branchId ?? null,
    lastSeenAt: ms(d.lastSeenAt),
    mode: d.mode === 'hardware' ? 'hardware' : 'simulation',
    readerConnected: !!d.readerConnected,
    relayConnected: !!d.relayConnected,
    pendingLogs: d.pendingLogs ?? 0,
    appVersion: d.appVersion ?? '',
    reader: d.reader ?? '',
  }
}

export function toBranch(id: string, d: DocumentData): Branch {
  return { id, name: d.name ?? '', prices: (d.prices ?? {}) as Prices }
}

export function toEnrol(id: string, d: DocumentData): EnrolRequest {
  return {
    id,
    memberId: d.memberId,
    memberName: d.memberName,
    memberNumber: d.memberNumber,
    status: d.status,
    step: d.step ?? 0,
    captureSeq: d.captureSeq ?? 0,
    message: d.message ?? '',
    requestedBy: d.requestedBy,
    createdAt: ms(d.createdAt),
  }
}

export function toProduct(id: string, d: DocumentData): Product {
  return {
    id,
    branchId: d.branchId ?? null,
    name: d.name ?? '',
    sku: d.sku ?? '',
    priceCents: d.priceCents ?? 0,
    stockQty: d.stockQty ?? 0,
    lowStockAt: d.lowStockAt ?? 0,
    active: d.active !== false,
    imageUrl: d.imageUrl ?? '',
    archived: d.archived === true,
    createdAt: ms(d.createdAt),
  }
}

export function toSale(id: string, d: DocumentData): Sale {
  return {
    id,
    branchId: d.branchId ?? null,
    lines: ((d.lines ?? []) as SaleLine[]).map((l) => ({ ...l })),
    totalCents: d.totalCents ?? 0,
    method: d.method,
    soldBy: d.soldBy,
    at: ms(d.at),
    date: d.date,
    deleted: !!d.deleted,
  }
}

export function toMandate(memberId: string, d: DocumentData): DebitMandate {
  return {
    memberId,
    branchId: d.branchId ?? null,
    reference: d.reference ?? '',
    amountCents: d.amountCents ?? 0,
    dayOfMonth: d.dayOfMonth ?? 1,
    active: d.active !== false,
    createdAt: ms(d.createdAt),
  }
}

export function toDebitItem(id: string, d: DocumentData): DebitItem {
  return {
    id,
    runId: d.runId ?? '',
    memberId: d.memberId ?? '',
    memberName: d.memberName ?? '',
    memberNumber: d.memberNumber ?? 0,
    branchId: d.branchId ?? null,
    amountCents: d.amountCents ?? 0,
    status: d.status ?? 'submitted',
    reason: d.reason ?? '',
    at: ms(d.at),
    date: d.date,
  }
}

export function toAudit(id: string, d: DocumentData): AuditEntry {
  return {
    id,
    at: ms(d.at),
    actor: d.actor,
    action: d.action,
    entity: d.entity,
    entityId: d.entityId,
    summary: d.summary ?? '',
    before: d.before ?? null,
    after: d.after ?? null,
  }
}

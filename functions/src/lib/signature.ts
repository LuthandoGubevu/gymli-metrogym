import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * Verify an HMAC-SHA256 signature of the raw webhook body against the shared secret.
 * Netcash signs notifications so we can trust the collection results before acting on them.
 * Uses a constant-time compare to avoid timing leaks.
 */
export function verifySignature(rawBody: string, signatureHex: string, secret: string): boolean {
  if (!signatureHex || !secret) return false
  const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex')
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(signatureHex.trim().toLowerCase(), 'utf8')
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

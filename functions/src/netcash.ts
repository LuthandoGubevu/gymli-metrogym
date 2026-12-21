/**
 * Netcash debit-order adapter. The collection flow is run behind this interface so the rest of
 * the backend never talks to Netcash directly — and so the whole thing works in a simulator until
 * a real Netcash merchant account + service key are configured.
 *
 * Going live needs a Netcash account and a DebiCheck / debit-order service (this costs money and
 * needs an external account — see CLAUDE.md §7 and docs/debit-orders-scope.md). Until then the
 * simulator runs, and results arrive through the webhook (which a test, or a manager's manual
 * action in the web app, can stand in for).
 */

export interface CollectionRequest {
  reference: string
  amountCents: number
  dayOfMonth: number
}

export interface SubmitResult {
  provider: 'simulator' | 'netcash'
  batchRef: string
  submitted: number
}

export interface NetcashAdapter {
  submitBatch(requests: readonly CollectionRequest[]): Promise<SubmitResult>
}

/** Records the batch and returns a fake ref. Real results would come back via the webhook. */
export class SimulatorAdapter implements NetcashAdapter {
  async submitBatch(requests: readonly CollectionRequest[]): Promise<SubmitResult> {
    return { provider: 'simulator', batchRef: `sim-${Date.now()}`, submitted: requests.length }
  }
}

/**
 * Real Netcash submission. Structured against the Netcash batch API; the exact endpoint/payload
 * is finalised with the service key during go-live (docs/debit-orders-scope.md open questions).
 * Never commit a real service key — it is read from config at runtime.
 */
export class NetcashLiveAdapter implements NetcashAdapter {
  constructor(
    private readonly serviceKey: string,
    private readonly endpoint = 'https://ws.netcash.co.za/niws/niws.svc',
  ) {}

  async submitBatch(requests: readonly CollectionRequest[]): Promise<SubmitResult> {
    if (!this.serviceKey) throw new Error('NETCASH_SERVICE_KEY is not set — cannot submit a live batch')
    void requests
    // Live submission is enabled during go-live once the account is active. Guard rail: never
    // silently pretend to collect money. Until the request shape is confirmed with Netcash, refuse.
    throw new Error(`Netcash live submission to ${this.endpoint} is not enabled yet. Confirm the batch request with Netcash support, then remove this guard.`)
  }
}

export function makeAdapter(serviceKey: string | undefined): NetcashAdapter {
  return serviceKey ? new NetcashLiveAdapter(serviceKey) : new SimulatorAdapter()
}

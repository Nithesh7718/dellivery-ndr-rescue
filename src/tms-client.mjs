import { createHash } from 'node:crypto';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class TmsError extends Error {
  constructor(message, { status, retryable = false } = {}) {
    super(message);
    this.name = 'TmsError';
    this.status = status;
    this.retryable = retryable;
  }
}

const rateLimiters = new Map();

export class TmsClient {
  constructor({
    baseUrl = process.env.TMS_BASE_URL || 'https://d2fx6o52qv8n2b.cloudfront.net',
    apiKey,
    fetchImpl = fetch,
    minIntervalMs = 2100,
    maxAttempts = 4,
    sleepImpl = sleep,
  }) {
    if (!apiKey) throw new Error('A TMS API key is required');
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.apiKey = apiKey;
    this.fetch = fetchImpl;
    this.minIntervalMs = minIntervalMs;
    this.maxAttempts = maxAttempts;
    this.sleep = sleepImpl;
    const limiterId = createHash('sha256').update(`${this.baseUrl}:${apiKey}`).digest('hex');
    if (!rateLimiters.has(limiterId)) {
      rateLimiters.set(limiterId, { nextAllowedAt: 0, queue: Promise.resolve() });
    }
    this.limiter = rateLimiters.get(limiterId);
  }

  async #throttle() {
    let release;
    const turn = new Promise((resolve) => { release = resolve; });
    const previous = this.limiter.queue;
    this.limiter.queue = previous.then(() => turn);
    await previous;
    try {
      const wait = this.limiter.nextAllowedAt - Date.now();
      if (wait > 0) await this.sleep(wait);
      this.limiter.nextAllowedAt = Date.now() + this.minIntervalMs;
    } finally {
      release();
    }
  }

  async request(path, { method = 'GET', body, idempotencyKey } = {}) {
    let lastError;
    for (let attempt = 0; attempt < this.maxAttempts; attempt += 1) {
      await this.#throttle();
      try {
        const response = await this.fetch(`${this.baseUrl}${path}`, {
          method,
          signal: AbortSignal.timeout(15000),
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            Accept: 'application/json',
            ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
            ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
        if (response.ok) {
          if (response.status === 204) return null;
          return response.json();
        }
        const retryable = response.status === 429 || response.status >= 500;
        const detail = await response.text().catch(() => '');
        lastError = new TmsError(
          `TMS request failed (${response.status})${detail ? `: ${detail.slice(0, 300)}` : ''}`,
          { status: response.status, retryable },
        );
        if (!retryable) throw lastError;
        const retryAfterHeader = response.headers.get('retry-after');
        const retryAfterNumber = Number(retryAfterHeader);
        const retryAfterDate = retryAfterHeader ? Date.parse(retryAfterHeader) - Date.now() : 0;
        const retryAfter = Number.isFinite(retryAfterNumber) && retryAfterNumber > 0
          ? retryAfterNumber * 1000
          : Math.max(0, retryAfterDate);
        const backoff = retryAfter > 0
          ? retryAfter
          : Math.min(8000, 250 * (2 ** attempt)) + Math.floor(Math.random() * 100);
        if (attempt + 1 < this.maxAttempts) await this.sleep(backoff);
      } catch (error) {
        if (error instanceof TmsError && !error.retryable) throw error;
        lastError = error instanceof TmsError
          ? error
          : new TmsError(`TMS network error: ${error.message}`, { retryable: true });
        if (attempt + 1 < this.maxAttempts) {
          await this.sleep(Math.min(8000, 250 * (2 ** attempt)) + Math.floor(Math.random() * 100));
        }
      }
    }
    throw lastError || new TmsError('TMS request failed after retries', { retryable: true });
  }

  async listNdr({ status = 'open', awb, perPage = 50, maxPages = 10000, onPage } = {}) {
    if (awb) {
      const result = await this.request(`/v1/ndr?awb=${encodeURIComponent(awb)}`);
      if (Array.isArray(result)) return result.slice(0, 1);
      for (const key of ['data', 'items', 'events', 'ndr', 'results']) {
        if (Array.isArray(result?.[key])) return result[key].slice(0, 1);
      }
      if (result && typeof result === 'object' && (result.awb || result.awb_number)) return [result];
      if (result?.data && typeof result.data === 'object' && (result.data.awb || result.data.awb_number)) {
        return [result.data];
      }
      throw new TmsError('TMS NDR response did not contain an event');
    }
    const all = [];
    for (let page = 1; page <= maxPages; page += 1) {
      const result = await this.request(
        `/v1/ndr?status=${encodeURIComponent(status)}&page=${page}&per_page=${perPage}`,
      );
      const rows = unwrapList(result);
      all.push(...rows);
      if (onPage) await onPage(rows, page, result);
      if (result && Object.hasOwn(result, 'next_page')) {
        if (result.next_page == null) break;
        continue;
      }
      const totalPages = result?.total_pages ?? result?.pagination?.total_pages;
      if (totalPages != null ? page >= Number(totalPages) : rows.length < perPage) break;
    }
    return all;
  }

  async getShipment(awb) {
    return this.request(`/v1/shipments/${encodeURIComponent(awb)}`);
  }

  async checkPincode(pincode) {
    if (!/^\d{6}$/.test(String(pincode))) return false;
    const result = await this.request(`/v1/pincodes/${encodeURIComponent(pincode)}`);
    if (result?.valid === false) return false;
    const value = result?.serviceable ?? result?.is_serviceable ?? result?.deliverable
      ?? result?.data?.serviceable ?? result?.data?.is_serviceable;
    if (typeof value !== 'boolean') throw new TmsError('Pincode response did not include serviceability');
    return value;
  }

  async registerWebhook(url) {
    return this.request('/v1/webhooks', {
      method: 'POST',
      body: { url },
    });
  }

  async write(awb, action, payload = {}) {
    const routes = {
      reattempt: '/reattempt',
      address: '/address',
      payment: '/payment-mode',
      rto: '/rto',
      optout: '/opt-out',
    };
    const route = routes[action];
    if (!route) throw new Error(`Unsupported TMS write action: ${action}`);
    const canonical = JSON.stringify(payload, Object.keys(payload).sort());
    const digest = createHash('sha256')
      .update(`${awb}:${action}:${canonical}`)
      .digest('hex');
    return this.request(`/v1/shipments/${encodeURIComponent(awb)}${route}`, {
      method: 'POST',
      body: payload,
      idempotencyKey: `ndr-${digest}`,
    });
  }
}

function unwrapList(result) {
  if (Array.isArray(result)) return result;
  for (const key of ['data', 'items', 'events', 'ndr', 'ndr_events', 'results']) {
    if (Array.isArray(result?.[key])) return result[key];
  }
  for (const key of ['items', 'events', 'ndr', 'ndr_events', 'results']) {
    if (Array.isArray(result?.data?.[key])) return result.data[key];
  }
  throw new TmsError('TMS NDR response did not contain an event list');
}

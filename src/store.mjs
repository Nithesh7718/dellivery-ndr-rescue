export const COST_MODEL = {
  whatsappSessionInr: 0.78,
  orchestratorComputeInr: 0.05,
  voiceFallbackCallInr: 2.50,
  avgRtoSavedInr: 175,
};

export function normalizeReasonLabel(reasonCodeOrText = '') {
  const raw = String(reasonCodeOrText || '').trim();
  const labels = {
    CUSTOMER_NOT_REACHABLE: 'Customer unreachable',
    ADDRESS_ISSUE: 'Address issue',
    COD_NOT_READY: 'COD not ready',
    CUSTOMER_REFUSED: 'Customer refused',
    FUTURE_DELIVERY_REQUESTED: 'Future delivery requested',
  };
  return labels[raw.toUpperCase()] || raw || 'Customer unreachable';
}

export class Store {
  constructor() {
    this.shipments = new Map(DEMO_SHIPMENTS.map((shipment) => [shipment.awb, structuredClone(shipment)]));
    this.conversations = new Map();
    this.timeline = new Map();
    this.optedOutAwbs = new Set();
    for (const shipment of DEMO_SHIPMENTS) {
      this.#event(shipment.awb, {
        type: 'ndr_received',
        at: shipment.attempted_at || shipment.created_at,
        details: { reason: shipment.reason_code || shipment.reason, source: 'demo_seed' },
      });
    }
  }

  getShipment(awb) { return this.shipments.get(String(awb)); }
  isOptedOut(awb) { return this.optedOutAwbs.has(String(awb)); }

  upsertShipment(input) {
    const awb = String(input.awb || input.awb_number || '');
    if (!awb) throw new Error('NDR event has no AWB');
    const existing = this.shipments.get(awb) || {};
    const customer = input.customer && typeof input.customer === 'object' ? input.customer : {};
    const address = input.address && typeof input.address === 'object' ? input.address : {};
    const rawReasonCode = input.reason_code || existing.reason_code || '';
    const reason = normalizeReasonLabel(
      input.reason || input.failure_reason || input.ndr_reason || rawReasonCode || existing.reason,
    );
    const rawStatus = String(input.ndr_status || input.status || existing.status || 'open').toLowerCase();
    const status = rawStatus === 'ndr' || rawStatus === 'open'
      ? 'open'
      : ['closed', 'rto_confirmed', 'reattempt_scheduled', 'opted_out'].includes(rawStatus)
        ? 'closed'
        : rawStatus;

    const shipment = {
      ...existing,
      ...input,
      awb,
      reason_code: rawReasonCode || existing.reason_code || '',
      reason,
      status,
      tms_status: input.tms_status || (['NDR', 'REATTEMPT_SCHEDULED', 'RTO_CONFIRMED'].includes(String(input.status)) ? input.status : existing.tms_status),
      brand: input.brand || input.brand_name || existing.brand || 'Unknown brand',
      customer_name: input.customer_name || customer.name || existing.customer_name || 'Customer',
      language: input.language || input.preferred_language || customer.preferred_language || existing.language || '',
      city: input.city || address.city || existing.city || '',
      pincode: input.pincode || address.pincode || existing.pincode || '',
      cod_amount: input.cod_amount ?? input.amount ?? existing.cod_amount ?? 0,
      attempted_at: input.attempted_at || input.created_at || existing.attempted_at || '',
      opted_out: Boolean(input.opted_out || existing.opted_out || this.optedOutAwbs.has(awb)),
    };
    if (shipment.opted_out) this.optedOutAwbs.add(awb);
    this.shipments.set(awb, shipment);

    if (Array.isArray(input.timeline)) {
      const current = this.timeline.get(awb) || [];
      for (const item of input.timeline) {
        const type = String(item.event || item.type || 'tms_event').toLowerCase();
        const at = item.at || new Date().toISOString();
        const text = item.detail || item.text || '';
        const exists = current.some((e) => e.type === type && e.at === at && (e.text || e.detail || '') === text);
        if (!exists) {
          this.#event(awb, { type, at, details: { detail: text, text, source: 'tms' } });
        }
      }
    }

    if (!existing.awb || existing.reason !== shipment.reason || existing.status !== shipment.status
      || existing.updated_at !== shipment.updated_at) {
      this.#event(awb, {
        type: existing.awb ? 'ndr_updated' : 'ndr_received',
        at: shipment.attempted_at || new Date().toISOString(),
        details: { reason: shipment.reason_code || shipment.reason },
      });
    }
    return shipment;
  }

  addConversation(conversation) {
    this.conversations.set(conversation.id, conversation);
    this.#event(conversation.awb, {
      type: 'conversation_started',
      conversationId: conversation.id,
      details: { reason: conversation.shipment.reason_code || conversation.shipment.reason },
    });
    return conversation;
  }

  record(event) {
    const { awb, type, at, conversationId, ...details } = event;
    if (type === 'opt_out_requested' || type === 'tms_optout') this.optedOutAwbs.add(String(awb));
    if (type?.startsWith('tms_')) {
      const shipment = this.shipments.get(String(awb));
      if (shipment) {
        shipment.status = 'closed';
        shipment.resolution = details.outcome;
        shipment.updated_at = at || new Date().toISOString();
      }
    }
    this.#event(awb, { type, at, conversationId, details });
  }

  getConversation(id) { return this.conversations.get(id); }

  listShipments({ status = 'all', reason = '', brand = '' } = {}) {
    return [...this.shipments.values()]
      .filter((shipment) => status === 'all' || String(shipment.status).toLowerCase() === status)
      .filter((shipment) => {
        if (!reason) return true;
        const q = reason.toLowerCase();
        return String(shipment.reason || '').toLowerCase().includes(q)
          || String(shipment.reason_code || '').toLowerCase().includes(q);
      })
      .filter((shipment) => !brand || String(shipment.brand || '').toLowerCase() === brand.toLowerCase())
      .map((shipment) => ({
        ...shipment,
        conversation: this.conversationForAwb(shipment.awb),
        timeline: this.timeline.get(shipment.awb) || [],
      }))
      .sort((a, b) => String(b.updated_at || b.attempted_at || b.created_at || '')
        .localeCompare(String(a.updated_at || a.attempted_at || a.created_at || '')));
  }

  conversationForAwb(awb) {
    const matches = [...this.conversations.values()].filter((conversation) => conversation.awb === String(awb));
    return matches.length ? matches[matches.length - 1] : null;
  }

  metrics() {
    const conversations = [...this.conversations.values()];
    const contacted = conversations.length;
    const resolved = conversations.filter((conversation) => ['resolved', 'rto_confirmed', 'opted_out', 'closed_abuse'].includes(conversation.status));
    const rescued = resolved.filter((conversation) => ['reattempt_scheduled', 'address_updated', 'prepaid'].includes(conversation.outcome));
    const rto = resolved.filter((conversation) => conversation.outcome === 'rto_confirmed');
    const voiceCalls = conversations.filter((conversation) => conversation.voiceCallAttempted).length;
    const durations = resolved
      .map((conversation) => Math.max(0, new Date(conversation.updatedAt).getTime() - new Date(conversation.createdAt).getTime()))
      .sort((a, b) => a - b);

    const totalCostInr = Number((
      contacted * (COST_MODEL.whatsappSessionInr + COST_MODEL.orchestratorComputeInr)
      + voiceCalls * COST_MODEL.voiceFallbackCallInr
    ).toFixed(2));
    const costPerRescuedInr = rescued.length
      ? Number((totalCostInr / rescued.length).toFixed(2))
      : contacted
        ? Number((COST_MODEL.whatsappSessionInr + COST_MODEL.orchestratorComputeInr).toFixed(2))
        : 0;

    const medianMs = durations.length
      ? durations[Math.floor(durations.length / 2)]
      : null;

    return {
      contacted,
      resolved: resolved.length,
      rescued: rescued.length,
      rto: rto.length,
      voiceCalls,
      rescuedPercent: contacted ? Math.round((rescued.length / contacted) * 100) : 0,
      rtoRatePercent: resolved.length ? Math.round((rto.length / resolved.length) * 100) : 0,
      timeToResolveMinutes: medianMs == null ? null : Math.round(medianMs / 60000),
      totalCostInr,
      costPerRescuedInr,
      estimatedSavingsInr: rescued.length * COST_MODEL.avgRtoSavedInr,
      openNdrs: [...this.shipments.values()].filter((shipment) => String(shipment.status).toLowerCase() === 'open').length,
    };
  }

  #event(awb, event) {
    if (!awb) return;
    const timeline = this.timeline.get(awb) || [];
    timeline.push({
      id: `${awb}-${timeline.length + 1}`,
      awb,
      at: event.at || new Date().toISOString(),
      type: event.type,
      conversationId: event.conversationId || null,
      ...event.details,
    });
    this.timeline.set(awb, timeline);
  }
}

export const DEMO_SHIPMENTS = [
  { awb: 'DLVSAMPLE100001', brand: 'Wakefit', reason_code: 'CUSTOMER_NOT_REACHABLE', reason: 'Customer unreachable', courier_remark: 'Phone switched off, no answer at door', status: 'open', customer_name: 'Kavya Sharma', language: 'ta', city: 'Chennai', address: { line1: '108, Civil Lines', city: 'Chennai', pincode: '600020' }, cod_amount: 1499, attempted_at: '2026-12-24T10:20:00+05:30', demo: true },
  { awb: 'DLVSAMPLE100002', brand: 'Plum', reason_code: 'ADDRESS_ISSUE', reason: 'Address issue', courier_remark: 'House number missing / incomplete address', status: 'open', customer_name: 'Aarav Verma', language: 'hi', city: 'Jaipur', address: { line1: '332, Gandhi Nagar', city: 'Jaipur', pincode: '302015' }, cod_amount: 899, attempted_at: '2026-12-24T10:38:00+05:30', demo: true },
  { awb: 'DLVSAMPLE100003', brand: 'boAt', reason_code: 'CUSTOMER_REFUSED', reason: 'Customer refused', courier_remark: 'Customer stated not ordered', status: 'open', customer_name: 'Rohan Mehta', language: 'en', city: 'Pune', address: { line1: '247, Sector 12', city: 'Pune', pincode: '411021' }, cod_amount: 2199, attempted_at: '2026-12-24T11:04:00+05:30', demo: true },
  { awb: 'DLVSAMPLE100004', brand: 'Sugar Cosmetics', reason_code: 'COD_NOT_READY', reason: 'COD not ready', courier_remark: 'Cash not available at delivery', status: 'open', customer_name: 'Meera Kapoor', language: 'hinglish', city: 'Delhi', address: { line1: '46, Indiranagar', city: 'Delhi', pincode: '110016' }, cod_amount: 1299, attempted_at: '2026-12-24T11:25:00+05:30', demo: true },
  { awb: 'DLVSAMPLE100005', brand: 'Mamaearth', reason_code: 'FUTURE_DELIVERY_REQUESTED', reason: 'Future delivery requested', courier_remark: 'Customer travelling, asked for later date', status: 'open', customer_name: 'Priya Nair', language: 'ta', city: 'Coimbatore', address: { line1: '218, RS Puram', city: 'Coimbatore', pincode: '641012' }, cod_amount: 1899, attempted_at: '2026-12-24T12:10:00+05:30', demo: true },
  { awb: 'DLVSAMPLE100006', brand: 'Bewakoof', reason_code: 'ADDRESS_ISSUE', reason: 'Address issue', courier_remark: 'Incorrect pincode on label', status: 'open', customer_name: 'Imran Khan', language: 'hinglish', city: 'Lucknow', address: { line1: '14, Gomti Nagar', city: 'Lucknow', pincode: '226010' }, cod_amount: 749, attempted_at: '2026-12-24T12:42:00+05:30', demo: true },
  { awb: 'DLVSAMPLE100007', brand: 'Snitch', reason_code: 'CUSTOMER_NOT_REACHABLE', reason: 'Customer unreachable', courier_remark: 'No response on doorbell or phone', status: 'open', customer_name: 'Ananya Rao', language: 'en', city: 'Bengaluru', address: { line1: '89, Indiranagar 2nd Stage', city: 'Bengaluru', pincode: '560038' }, cod_amount: 1599, attempted_at: '2026-12-24T13:05:00+05:30', demo: true },
  { awb: 'DLVSAMPLE100008', brand: 'The Souled Store', reason_code: 'COD_NOT_READY', reason: 'COD not ready', courier_remark: 'Customer requested UPI payment option', status: 'open', customer_name: 'Vikram Joshi', language: 'hi', city: 'Indore', address: { line1: '12, Vijay Nagar', city: 'Indore', pincode: '452010' }, cod_amount: 1099, attempted_at: '2026-12-24T13:20:00+05:30', demo: true },
  { awb: 'DLVSAMPLE100009', brand: 'Bombay Shaving Co', reason_code: 'ADDRESS_ISSUE', reason: 'Address issue', courier_remark: 'Landmark missing', status: 'open', customer_name: 'Divya Menon', language: 'en', city: 'Hyderabad', address: { line1: '77, Jubilee Hills', city: 'Hyderabad', pincode: '500032' }, cod_amount: 999, attempted_at: '2026-12-24T13:50:00+05:30', demo: true },
  { awb: 'DLVSAMPLE100010', brand: 'Lenskart Lite', reason_code: 'CUSTOMER_NOT_REACHABLE', reason: 'Customer unreachable', courier_remark: 'Phone unreachable', status: 'closed', customer_name: 'Arun Subramanian', language: 'ta', city: 'Chennai', address: { line1: '5, Adyar', city: 'Chennai', pincode: '600020' }, cod_amount: 1999, attempted_at: '2026-12-24T14:03:00+05:30', demo: true },
  { awb: 'DLVSAMPLE100011', brand: 'Plum', reason_code: 'CUSTOMER_REFUSED', reason: 'Customer refused', courier_remark: 'Customer declined order at gate', status: 'open', customer_name: 'Sana Fatima', language: 'hinglish', city: 'Mumbai', address: { line1: '21, Bandra West', city: 'Mumbai', pincode: '400021' }, cod_amount: 1299, attempted_at: '2026-12-24T14:22:00+05:30', demo: true },
  { awb: 'DLVSAMPLE100012', brand: 'Wakefit', reason_code: 'FUTURE_DELIVERY_REQUESTED', reason: 'Future delivery requested', courier_remark: 'Requested delivery tomorrow evening', status: 'open', customer_name: 'Kiran Tiwari', language: 'en', city: 'Patna', address: { line1: '9, Boring Road', city: 'Patna', pincode: '800012' }, cod_amount: 2399, attempted_at: '2026-12-24T14:48:00+05:30', demo: true },
];

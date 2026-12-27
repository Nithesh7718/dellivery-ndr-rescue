export class Store {
  constructor() {
    this.shipments = new Map(DEMO_SHIPMENTS.map((shipment) => [shipment.awb, structuredClone(shipment)]));
    this.conversations = new Map();
    this.timeline = new Map();
    this.optedOutAwbs = new Set();
  }

  getShipment(awb) { return this.shipments.get(String(awb)); }
  isOptedOut(awb) { return this.optedOutAwbs.has(String(awb)); }

  upsertShipment(input) {
    const awb = String(input.awb || input.awb_number || '');
    if (!awb) throw new Error('NDR event has no AWB');
    const existing = this.shipments.get(awb) || {};
    const shipment = {
      ...existing,
      ...input,
      awb,
      reason: input.reason || input.failure_reason || input.ndr_reason || existing.reason || 'Customer unavailable',
      status: input.status || existing.status || 'open',
      brand: input.brand || input.brand_name || existing.brand || 'Unknown brand',
      cod_amount: input.cod_amount ?? input.amount ?? existing.cod_amount ?? 0,
    };
    this.shipments.set(awb, shipment);
    if (!existing.awb || existing.reason !== shipment.reason || existing.status !== shipment.status
      || existing.updated_at !== shipment.updated_at) {
      this.#event(awb, { type: existing.awb ? 'ndr_updated' : 'ndr_received', details: { reason: shipment.reason } });
    }
    return shipment;
  }

  addConversation(conversation) {
    this.conversations.set(conversation.id, conversation);
    this.#event(conversation.awb, {
      type: 'conversation_started',
      conversationId: conversation.id,
      details: { reason: conversation.shipment.reason },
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

  listShipments({ status = 'all', reason = '' } = {}) {
    return [...this.shipments.values()]
      .filter((shipment) => status === 'all' || String(shipment.status).toLowerCase() === status)
      .filter((shipment) => !reason || shipment.reason.toLowerCase().includes(reason.toLowerCase()))
      .map((shipment) => ({
        ...shipment,
        conversation: this.conversationForAwb(shipment.awb),
        timeline: this.timeline.get(shipment.awb) || [],
      }))
      .sort((a, b) => String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || '')));
  }

  conversationForAwb(awb) {
    return [...this.conversations.values()].find((conversation) => conversation.awb === String(awb)) || null;
  }

  metrics() {
    const conversations = [...this.conversations.values()];
    const contacted = conversations.length;
    const resolved = conversations.filter((conversation) => ['resolved', 'rto_confirmed', 'opted_out', 'closed_abuse'].includes(conversation.status));
    const rescued = resolved.filter((conversation) => ['reattempt_scheduled', 'address_updated', 'prepaid'].includes(conversation.outcome));
    const durations = resolved.map((conversation) => Math.max(
      0,
      new Date(conversation.updatedAt).getTime() - new Date(conversation.createdAt).getTime(),
    ));
    return {
      contacted,
      resolved: resolved.length,
      rescued: rescued.length,
      rescuedPercent: contacted ? Math.round((rescued.length / contacted) * 100) : 0,
      timeToResolveMinutes: durations.length
        ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length / 60000)
        : null,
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
  { awb: 'DLV10028471', brand: 'Nila Home', reason: 'Customer unreachable', status: 'open', customer_name: 'Kavya R.', language: 'ta', city: 'Chennai', cod_amount: 1499, created_at: '2025-04-14T10:20:00+05:30' },
  { awb: 'DLV10028472', brand: 'Urban Loom', reason: 'Wrong address', status: 'open', customer_name: 'Aarav S.', language: 'hi', city: 'Jaipur', cod_amount: 899, created_at: '2025-04-14T10:38:00+05:30' },
  { awb: 'DLV10028473', brand: 'Mitti & Co', reason: 'Not ordered', status: 'open', customer_name: 'Rohan M.', language: 'en', city: 'Pune', cod_amount: 2199, created_at: '2025-04-14T11:04:00+05:30' },
  { awb: 'DLV10028474', brand: 'Sattva Skin', reason: 'Customer refused', status: 'open', customer_name: 'Meera K.', language: 'hinglish', city: 'Delhi', cod_amount: 1299, created_at: '2025-04-14T11:25:00+05:30' },
  { awb: 'DLV10028475', brand: 'Nila Home', reason: 'Customer unreachable', status: 'open', customer_name: 'Priya V.', language: 'ta', city: 'Coimbatore', cod_amount: 1899, created_at: '2025-04-14T12:10:00+05:30' },
  { awb: 'DLV10028476', brand: 'Kora Living', reason: 'Wrong pincode', status: 'open', customer_name: 'Imran A.', language: 'hinglish', city: 'Lucknow', cod_amount: 749, created_at: '2025-04-14T12:42:00+05:30' },
  { awb: 'DLV10028477', brand: 'Mitti & Co', reason: 'Customer unavailable', status: 'open', customer_name: 'Ananya P.', language: 'en', city: 'Bengaluru', cod_amount: 1599, created_at: '2025-04-14T13:05:00+05:30' },
  { awb: 'DLV10028478', brand: 'Urban Loom', reason: 'Customer unreachable', status: 'open', customer_name: 'Vikram J.', language: 'hi', city: 'Indore', cod_amount: 1099, created_at: '2025-04-14T13:20:00+05:30' },
  { awb: 'DLV10028479', brand: 'Sattva Skin', reason: 'Address incomplete', status: 'open', customer_name: 'Divya N.', language: 'en', city: 'Hyderabad', cod_amount: 999, created_at: '2025-04-14T13:50:00+05:30' },
  { awb: 'DLV10028480', brand: 'Nila Home', reason: 'Customer unreachable', status: 'closed', customer_name: 'Arun S.', language: 'ta', city: 'Chennai', cod_amount: 1999, created_at: '2025-04-14T14:03:00+05:30' },
  { awb: 'DLV10028481', brand: 'Kora Living', reason: 'Customer refused', status: 'open', customer_name: 'Sana F.', language: 'hinglish', city: 'Mumbai', cod_amount: 1299, created_at: '2025-04-14T14:22:00+05:30' },
  { awb: 'DLV10028482', brand: 'Mitti & Co', reason: 'Customer unreachable', status: 'open', customer_name: 'Kiran T.', language: 'en', city: 'Kochi', cod_amount: 2399, created_at: '2025-04-14T14:48:00+05:30' },
];

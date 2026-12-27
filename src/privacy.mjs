export function maskPii(value = '') {
  return String(value)
    .replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, '[EMAIL]')
    .replace(/(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, '[PHONE]')
    .replace(/\b(?:Flat|House|Plot|Door|Room|H\.?\s*No\.?|B-\d+|A-\d+|C-\d+)[\w\s,./-]{4,60}/gi, '[ADDRESS]')
    .replace(/\b\d{6}\b/g, '[PINCODE]')
    .replace(/\b\d{10,16}\b/g, '[ID]');
}

export function sanitizeForLlm({ shipment = {}, messages = [] } = {}) {
  return {
    brand: shipment.brand || null,
    reason_code: shipment.reason_code || shipment.reason || null,
    city: shipment.city || shipment.address?.city || null,
    payment_mode: shipment.payment_mode || null,
    messages: messages.map((m) => ({
      role: m.role,
      text: maskPii(m.text),
    })),
  };
}

export function safeLog(event, fields = {}) {
  const sanitized = Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [
      key,
      typeof value === 'object' && value !== null ? maskPii(JSON.stringify(value)) : maskPii(value),
    ]),
  );
  console.info(JSON.stringify({ event, ...sanitized }));
}

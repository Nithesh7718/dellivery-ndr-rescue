export function maskPii(value = '') {
  return String(value)
    .replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, '[EMAIL]')
    .replace(/(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, '[PHONE]')
    .replace(/\b\d{6}\b/g, '[PINCODE]')
    .replace(/\b\d{10,16}\b/g, '[ID]');
}

export function safeLog(event, fields = {}) {
  const sanitized = Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, maskPii(value)]),
  );
  console.info(JSON.stringify({ event, ...sanitized }));
}

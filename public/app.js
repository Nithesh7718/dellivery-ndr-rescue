const $ = (selector) => document.querySelector(selector);
let shipments = [];
let selectedAwb = null;
let activeConversation = null;
let shown = 8;
let busy = false;

const languageNames = { en: 'English', hi: 'हिंदी', ta: 'தமிழ்', hinglish: 'Hinglish' };

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function escapeText(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function time(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(value));
}

async function loadHealthAndBrands() {
  try {
    const [health, brandData] = await Promise.all([api('/api/health'), api('/api/brands')]);
    $('#tms-mode-title').textContent = health.tmsConnected ? 'Live TMS Sandbox' : 'Pilot Demo Mode';
    $('#tms-mode-sub').textContent = health.tmsConnected ? 'TMS API connected' : 'Synthetic sample data';
    $('#live-pill-text').textContent = health.tmsConnected ? 'TMS Live' : 'Demo Mode';
    const currentBrand = $('#brand-filter').value;
    const options = brandData.brands.map((b) => `<option value="${escapeText(b.brand)}">${escapeText(b.brand)}</option>`).join('');
    $('#brand-filter').innerHTML = `<option value="">All brands</option>${options}`;
    $('#brand-filter').value = currentBrand;
  } catch {
    // ignore transient startup check
  }
}

async function loadShipments() {
  const params = new URLSearchParams();
  const status = $('#status-filter').value;
  const reason = $('#reason-filter').value;
  const brand = $('#brand-filter').value;
  params.set('status', status);
  if (reason) params.set('reason', reason);
  if (brand) params.set('brand', brand);
  const result = await api(`/api/ndr?${params}`);
  shipments = result.shipments;
  $('#open-count').textContent = shipments.filter((shipment) => shipment.status === 'open').length;
  renderList();
  if (selectedAwb && shipments.some((item) => item.awb === selectedAwb)) await selectShipment(selectedAwb);
  else if (shipments.length && !selectedAwb) await selectShipment(shipments[0].awb);
  else if (!shipments.length) {
    selectedAwb = null;
    $('#detail-panel').innerHTML = '<div class="empty-state"><h3>No matching deliveries</h3><p>Try changing the filters or sync the TMS.</p></div>';
    $('#detail-panel').classList.add('empty-detail');
  }
}

function renderList() {
  const query = $('#search').value.trim().toLowerCase();
  const filtered = shipments.filter((shipment) =>
    `${shipment.awb} ${shipment.customer_name || ''} ${shipment.brand || ''} ${shipment.reason || ''} ${shipment.reason_code || ''}`.toLowerCase().includes(query),
  );
  const entries = filtered.slice(0, shown);
  $('#list-count').textContent = `${filtered.length} delivery ${filtered.length === 1 ? 'exception' : 'exceptions'}`;
  $('#list-footer').textContent = `Showing ${entries.length} of ${filtered.length}`;
  $('#load-more').hidden = entries.length >= filtered.length;
  $('#shipment-list').innerHTML = entries.length ? entries.map((shipment) => `
    <button class="shipment-row ${shipment.awb === selectedAwb ? 'selected' : ''}" data-awb="${escapeText(shipment.awb)}">
      <span class="shipment-main"><strong>${escapeText(shipment.awb)}</strong><span>${escapeText(shipment.customer_name || shipment.brand || 'Customer')} · ${escapeText(shipment.city || '')}</span></span>
      <span class="reason-cell" title="${escapeText(shipment.reason)}">${escapeText(shipment.reason)}</span>
      <span class="status-pill ${shipment.status === 'closed' ? 'closed' : ''}">${escapeText(shipment.status || 'open')}</span>
      <span class="row-arrow">›</span>
    </button>`).join('') : '<div class="empty-list">No shipments match your search.</div>';
}

async function loadMetrics() {
  const metrics = await api('/api/metrics');
  $('#metric-open').textContent = metrics.openNdrs;
  $('#metric-contacted').textContent = metrics.contacted;
  $('#metric-resolved').textContent = metrics.resolved;
  $('#metric-rescued').textContent = `${metrics.rescuedPercent}%`;
  $('#metric-time').textContent = metrics.timeToResolveMinutes == null ? '—' : `${metrics.timeToResolveMinutes}m`;
  $('#metric-cost').textContent = `₹${Number(metrics.costPerRescuedInr || 0).toFixed(2)}`;
  $('#metric-savings').textContent = `Saved ₹${Number(metrics.estimatedSavingsInr || 0).toLocaleString('en-IN')} · ≤₹10 target`;
}

async function selectShipment(awb) {
  selectedAwb = awb;
  renderList();
  const shipment = shipments.find((item) => item.awb === awb);
  if (!shipment) return;
  activeConversation = shipment.conversation?.id || null;
  renderDetail(shipment, shipment.conversation);
  if (activeConversation) await refreshConversation();
}

function renderDetail(shipment, conversation) {
  $('#detail-panel').classList.remove('empty-detail');
  const events = [...(shipment.timeline || [])].reverse();
  const customer = shipment.customer_name || 'Customer';
  const status = conversation?.humanTakeover ? 'Human takeover' : conversation?.status || 'Not contacted';
  $('#detail-panel').innerHTML = `
    <div class="detail-head">
      <div class="detail-title"><div class="avatar">${escapeText(customer.split(' ').map((x) => x[0]).slice(0, 2).join(''))}</div><div><h2>${escapeText(customer)}</h2><p>${escapeText(shipment.awb)} · ${escapeText(status)}</p></div></div>
      <div class="detail-actions">
        ${conversation && conversation.status === 'active' && !conversation.voiceCallAttempted ? `<button class="small-button" id="voice-button" type="button">Voice fallback</button>` : ''}
        ${conversation ? `<button class="small-button takeover" id="takeover-button" type="button">${conversation.humanTakeover ? 'Resume agent' : 'Take over'}</button>` : `<button class="small-button takeover" id="start-button" type="button">Start rescue chat</button>`}
      </div>
    </div>
    <div class="shipment-summary">
      <div><div class="summary-label">Brand</div><div class="summary-value">${escapeText(shipment.brand || '—')}</div></div>
      <div><div class="summary-label">NDR reason</div><div class="summary-value">${escapeText(shipment.reason || '—')}</div></div>
      <div><div class="summary-label">COD value</div><div class="summary-value">${shipment.cod_amount ? `₹${Number(shipment.cod_amount).toLocaleString('en-IN')}` : '—'}</div></div>
    </div>
    <div class="conversation-label"><span>WHATSAPP-STYLE CONVERSATION</span><span class="language-pill">${escapeText(languageNames[conversation?.language || shipment.language] || 'English')}</span></div>
    ${conversation?.humanTakeover ? '<div class="notice">Human takeover active. Automated agent replies are paused.</div>' : ''}
    <div class="chat-messages" id="chat-messages">${conversation ? conversation.messages.map(messageHtml).join('') : '<div class="empty-list">Start a rescue chat to see customer messages here.</div>'}</div>
    ${conversation ? `<form class="chat-composer" id="chat-form"><input id="chat-input" placeholder="${conversation.humanTakeover ? 'Reply as support…' : 'Simulate customer reply…'}" autocomplete="off" ${conversation.status !== 'active' ? 'disabled' : ''}><button aria-label="Send message" ${conversation.status !== 'active' ? 'disabled' : ''}>➤</button></form>` : ''}
    <div class="timeline"><div class="timeline-head"><span>SHIPMENT TIMELINE</span><span>${events.length} events</span></div><div class="timeline-list">${events.length ? events.map((event) => `<div class="timeline-item"><strong>${escapeText(prettyEvent(event.type))} · ${time(event.at)}</strong><span>${escapeText(event.text || event.detail || event.reason || event.outcome || event.details?.reason || 'Shipment event')}</span></div>`).join('') : '<span class="subtle">No events recorded yet.</span>'}</div></div>`;
  $('#start-button')?.addEventListener('click', startConversation);
  $('#takeover-button')?.addEventListener('click', toggleTakeover);
  $('#voice-button')?.addEventListener('click', triggerVoiceFallback);
  $('#chat-form')?.addEventListener('submit', sendMessage);
  scrollChat();
}

function messageHtml(message) {
  const sender = message.role === 'customer' ? 'customer' : 'agent';
  const label = sender === 'customer' ? 'Customer' : message.role === 'ops' ? 'Ops team' : 'Rescue agent';
  return `<div class="message ${sender}"><div class="message-bubble">${escapeText(message.text)}</div><div class="message-meta">${label} · ${time(message.at)}</div></div>`;
}

function prettyEvent(type = '') {
  return String(type).replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

async function startConversation() {
  if (busy) return;
  busy = true;
  try {
    const result = await api('/api/conversations', { method: 'POST', body: JSON.stringify({ awb: selectedAwb }) });
    activeConversation = result.conversation_id;
    toast('Rescue conversation started.');
    await reload();
  } catch (error) { toast(error.message); }
  finally { busy = false; }
}

async function refreshConversation() {
  if (!activeConversation) return;
  try {
    const [conversation, listData] = await Promise.all([
      api(`/api/conversations/${activeConversation}`),
      api('/api/ndr?status=all'),
    ]);
    const shipment = listData.shipments.find((x) => x.awb === selectedAwb) || shipments.find((item) => item.awb === selectedAwb);
    if (shipment) renderDetail(shipment, conversation);
  } catch (error) { toast(error.message); }
}

async function sendMessage(event) {
  event.preventDefault();
  const input = $('#chat-input');
  const text = input.value.trim();
  if (!text || !activeConversation || busy) return;
  input.value = '';
  busy = true;
  try {
    await api(`/api/conversations/${activeConversation}/messages`, { method: 'POST', body: JSON.stringify({ text }) });
    await reload();
  } catch (error) { toast(error.message); }
  finally { busy = false; }
}

async function toggleTakeover() {
  const button = $('#takeover-button');
  const action = button.textContent.includes('Resume') ? 'resume' : 'takeover';
  try {
    await api(`/api/conversations/${activeConversation}/${action}`, { method: 'POST', body: '{}' });
    await reload();
  } catch (error) { toast(error.message); }
}

async function triggerVoiceFallback() {
  if (!activeConversation) return;
  try {
    await api(`/api/conversations/${activeConversation}/voice-call`, { method: 'POST', body: '{}' });
    toast('Outbound IVR voice fallback triggered & handed to ops.');
    await reload();
  } catch (error) { toast(error.message); }
}

async function checkPincodePrompt() {
  const pin = window.prompt('Enter 6-digit Indian pincode to check serviceability:', '560038');
  if (!pin) return;
  try {
    const res = await api(`/api/pincodes/${encodeURIComponent(pin.trim())}`);
    toast(res.serviceable ? `Pincode ${res.pincode} is serviceable.` : `Pincode ${res.pincode} is NOT serviceable.`);
  } catch (error) { toast(error.message); }
}

async function openBrandModal() {
  const data = await api('/api/brands');
  $('#brand-list').innerHTML = data.brands.map((b) => `
    <div class="brand-row" data-brand="${escapeText(b.brand)}">
      <strong>${escapeText(b.brand)}</strong>
      <select class="brand-tone">
        ${['warm', 'concise', 'formal'].map((t) => `<option value="${t}" ${b.tone === t ? 'selected' : ''}>${t}</option>`).join('')}
      </select>
      <div class="brand-actions">
        ${['reattempt', 'address', 'prepaid', 'rto'].map((act) => `<label><input type="checkbox" value="${act}" ${b.allowedActions.includes(act) ? 'checked' : ''}> ${act}</label>`).join('')}
      </div>
      <button class="small-button takeover save-brand" type="button">Save</button>
    </div>
  `).join('');
  $('#brand-modal').showModal();
}

$('#brand-list')?.addEventListener('click', async (event) => {
  const btn = event.target.closest('.save-brand');
  if (!btn) return;
  const row = btn.closest('.brand-row');
  const brand = row.dataset.brand;
  const tone = row.querySelector('.brand-tone').value;
  const allowedActions = [...row.querySelectorAll('input[type="checkbox"]:checked')].map((el) => el.value);
  try {
    await api(`/api/brands/${encodeURIComponent(brand)}`, {
      method: 'PUT',
      body: JSON.stringify({ tone, allowedActions }),
    });
    toast(`Saved rules for ${brand}.`);
  } catch (error) { toast(error.message); }
});

async function syncTms() {
  const button = $('#sync-button');
  button.disabled = true;
  try {
    const result = await api('/api/ndr/sync', { method: 'POST', body: '{}' });
    toast(`Synced ${result.synced} NDR events from TMS.`);
    await reload();
  } catch (error) { toast(error.message); }
  finally { button.disabled = false; }
}

async function reload() {
  await Promise.all([loadShipments(), loadMetrics()]);
}

function scrollChat() {
  const chat = $('#chat-messages');
  if (chat) chat.scrollTop = chat.scrollHeight;
}

function toast(message) {
  document.querySelector('.toast')?.remove();
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  document.body.append(node);
  setTimeout(() => node.remove(), 3000);
}

$('#shipment-list').addEventListener('click', (event) => {
  const row = event.target.closest('[data-awb]');
  if (row) selectShipment(row.dataset.awb);
});
$('#search').addEventListener('input', renderList);
$('#status-filter').addEventListener('change', () => { shown = 8; loadShipments().catch((error) => toast(error.message)); });
$('#reason-filter').addEventListener('change', () => { shown = 8; loadShipments().catch((error) => toast(error.message)); });
$('#brand-filter').addEventListener('change', () => { shown = 8; loadShipments().catch((error) => toast(error.message)); });
$('#load-more').addEventListener('click', () => { shown += 8; renderList(); });
$('#refresh-button').addEventListener('click', () => reload().catch((error) => toast(error.message)));
$('#sync-button').addEventListener('click', syncTms);
$('#pincode-check-btn').addEventListener('click', checkPincodePrompt);
$('#brand-rules-btn').addEventListener('click', () => openBrandModal().catch((error) => toast(error.message)));
$('#close-brand-modal').addEventListener('click', () => $('#brand-modal').close());
$('#more-button').addEventListener('click', () => toast('Use status, reason, brand, or search filters.'));

Promise.all([loadHealthAndBrands(), reload()]).catch((error) => toast(error.message));

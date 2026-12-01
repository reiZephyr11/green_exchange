/* GreenExchange Interactive Web App Engine (PRD FR-1 through FR-6) */

const STORAGE_SESSION = 'gx_session_v2';
const STORAGE_STATE = 'gx_app_state_v2';

const MATERIALS = {
  pet: {
    id: 'pet',
    name: 'Clear PET Plastic',
    rate: 400,
    confidence: 94,
    tips: [
      'Empty any remaining liquid and give bottles a quick rinse.',
      'Peel off shrink-wrap brand sleeves and separate HDPE caps.',
      'Flatten bottles to save space in the pickup sack.'
    ]
  },
  cardboard: {
    id: 'cardboard',
    name: 'Dry Cardboard & Paper',
    rate: 220,
    confidence: 91,
    tips: [
      'Keep cardboard dry and free from food grease or oil stains.',
      'Strip heavy plastic packing tape from box seams.',
      'Fold boxes flat and tie stacks for quick weighing.'
    ]
  },
  aluminum: {
    id: 'aluminum',
    name: 'Aluminum Cans & Metal',
    rate: 650,
    confidence: 96,
    tips: [
      'Rinse sugary drink residue so cans stay clean indoors.',
      'Separate aluminum cans from steel tins or pressurized aerosols.',
      'Lightly crush can sides if space is tight.'
    ]
  },
  glass: {
    id: 'glass',
    name: 'Clear Glass Bottles & Jars',
    rate: 180,
    confidence: 89,
    tips: [
      'Remove metal or plastic lids from bottle necks.',
      'Do not mix loose broken glass without a thick cardboard box.',
      'Keep clear flint glass separate from amber or green bottles.'
    ]
  },
  organic: {
    id: 'organic',
    name: 'Sorted Kitchen Organics',
    rate: 90,
    confidence: 87,
    tips: [
      'Drain excess broth or liquid before placing scraps in the bin.',
      'Keep plastic wrappers, skewers, and hard bones out.',
      'Best scheduled for a same-day morning collection slot.'
    ]
  },
  b3: {
    id: 'b3',
    name: 'Small Electronics & Batteries',
    rate: 310,
    confidence: 54, // Low confidence triggers manual confirmation notice
    tips: [
      'Never dismantle spent batteries or fluorescent bulbs at home.',
      'Tape battery terminals with dry paper masking tape.',
      'Hand off only at licensed e-waste drop-off points or dedicated slots.'
    ]
  }
};

const HUBS = [
  { id: 'hub-citarum', name: 'Citarum Waste Bank', kind: 'Community Waste Bank', dist: '0.6 km', eta: '20–30 min', district: 'Coblong', hours: '08:00–16:00', x: 186, y: 112 },
  { id: 'hub-melati', name: 'Melati Dago Waste Bank', kind: 'Neighborhood Hub', dist: '1.2 km', eta: '30–45 min', district: 'Coblong', hours: '08:30–15:30', x: 325, y: 78 },
  { id: 'hub-dipati', name: 'Kang Dedi Collector', kind: 'Independent Collector', dist: '1.5 km', eta: '25–40 min', district: 'Lengkong', hours: '07:30–17:00', x: 322, y: 198 },
  { id: 'hub-sadang', name: 'Sadang Co-op Drop-off', kind: 'Resident Drop-off Point', dist: '2.1 km', eta: 'Self drop-off', district: 'Cicendo', hours: '08:00–18:00', x: 108, y: 198 },
  { id: 'hub-tamansari', name: 'Tamansari E-Waste Post', kind: 'Licensed E-Waste Hub', dist: '2.4 km', eta: 'Self drop-off', district: 'Sukajadi', hours: '09:00–15:00', x: 425, y: 144 }
];

const REWARDS = [
  { id: 'rw-gopay', title: 'GoPay IDR 20,000 Credit', sub: 'Instant transfer to registered phone', cost: 2000, statusAfter: 'Completed' },
  { id: 'rw-dana', title: 'DANA IDR 25,000 Credit', sub: 'Verified MVP e-wallet partner', cost: 2500, statusAfter: 'Completed' },
  { id: 'rw-pln', title: 'PLN IDR 20,000 Power Token', sub: '20-digit meter code saved to ledger', cost: 2000, statusAfter: 'Completed' },
  { id: 'rw-pdam', title: 'PDAM IDR 15,000 Water Credit', sub: 'Applied to current monthly bill', cost: 1500, statusAfter: 'Pending' },
  { id: 'rw-sembako', title: 'Local Co-op IDR 15,000 Voucher', sub: 'Redeem for rice or cooking oil nearby', cost: 1500, statusAfter: 'Completed' },
  { id: 'rw-pulsa', title: '5 GB Mobile Data Pack', sub: 'Valid on major national carriers', cost: 1800, statusAfter: 'Completed' }
];

const INITIAL_STATE = {
  points: 4280,
  offlineMode: false,
  offlineQueue: [],
  transactions: [
    { code: 'GX-408', citizen: 'Rina Nuryanti', district: 'Coblong', hub: 'Citarum Waste Bank', mode: 'Pickup', slot: 'Today, 09:15', materialId: 'pet', estKg: 4.0, actualKg: 4.2, points: 1680, status: 'Completed' },
    { code: 'GX-409', citizen: 'Budi Santoso', district: 'Lengkong', hub: 'Citarum Waste Bank', mode: 'Pickup', slot: 'Today, 10:00', materialId: 'cardboard', estKg: 6.5, actualKg: null, points: 1430, status: 'Confirmed' },
    { code: 'GX-410', citizen: 'Dewi Wulandari', district: 'Coblong', hub: 'Melati Dago Waste Bank', mode: 'Pickup', slot: 'Today, 10:30', materialId: 'aluminum', estKg: 2.2, actualKg: null, points: 1430, status: 'Scheduled' },
    { code: 'GX-411', citizen: 'Agus Pratama', district: 'Cicendo', hub: 'Sadang Co-op Drop-off', mode: 'Drop-off', slot: 'Today, 11:00', materialId: 'glass', estKg: 5.0, actualKg: 5.0, points: 900, status: 'Completed' },
    { code: 'GX-412', citizen: 'Siti Rahma', district: 'Sukajadi', hub: 'Kang Dedi Collector', mode: 'Pickup', slot: 'Yesterday, 14:00', materialId: 'cardboard', estKg: 8.0, actualKg: 8.4, points: 1848, status: 'Completed' }
  ],
  ledger: [
    { id: 'LD-903', date: 'Today, 09:22', desc: 'QR Verified #GX-408 (4.2 kg Clear PET × 400)', delta: +1680, status: 'Completed' },
    { id: 'LD-902', date: '28 Nov 2026', desc: 'Redeemed PLN IDR 20,000 Power Token', delta: -2000, status: 'Completed' },
    { id: 'LD-901', date: '24 Nov 2026', desc: 'QR Verified #GX-391 (6.0 kg Aluminum × 650)', delta: +3900, status: 'Completed' },
    { id: 'LD-900', date: '19 Nov 2026', desc: 'QR Verified #GX-377 (5.0 kg Cardboard × 220)', delta: +1100, status: 'Completed' },
    { id: 'LD-899', date: '15 Nov 2026', desc: 'First AI waste scan activation bonus', delta: +500, status: 'Completed' },
    { id: 'LD-898', date: '14 Nov 2026', desc: 'Redeemed Local Co-op IDR 15,000 Voucher', delta: -1500, status: 'Completed' },
    { id: 'LD-897', date: '12 Nov 2026', desc: 'QR Verified #GX-360 (3.3 kg Clear Glass × 180)', delta: +600, status: 'Completed' }
  ],
  districtBaseKg: {
    Coblong: 520,
    Lengkong: 390,
    Cicendo: 310,
    Sukajadi: 265,
    Buahbatu: 210,
    Antapani: 145
  }
};

function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_SESSION);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return {
    name: 'Rina Nuryanti',
    email: 'rina@resident.id',
    role: 'household',
    roleLabel: 'Household',
    district: 'Coblong, Bandung',
    points: 4280
  };
}

function loadState(session) {
  try {
    const raw = localStorage.getItem(STORAGE_STATE);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  const seeded = structuredClone(INITIAL_STATE);
  if (typeof session.points === 'number' && session.role === 'household') {
    seeded.points = session.points;
  }
  return seeded;
}

let session = loadSession();
let state = loadState(session);
let activeRole = session.role || 'household';
let selectedMaterialId = 'pet';
let selectedHubId = 'hub-citarum';
let latestTicketCode = 'GX-408';
let cameraStream = null;

function persist() {
  localStorage.setItem(STORAGE_STATE, JSON.stringify(state));
}

function fmtNum(n) {
  return new Intl.NumberFormat('en-US').format(Math.round(n));
}

/* Deterministic crisp QR-like Matrix SVG per transaction code */
function renderQrSvg(code) {
  let hash = 2166136261;
  for (let i = 0; i < code.length; i++) {
    hash ^= code.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const size = 13;
  const cells = [];
  const isFinder = (r, c) =>
    (r < 4 && c < 4) || (r < 4 && c >= size - 4) || (r >= size - 4 && c < 4);

  const drawFinder = (ox, oy) => {
    cells.push(`<rect x="${ox}" y="${oy}" width="4" height="4" fill="#0f2f24"/>`);
    cells.push(`<rect x="${ox + 0.7}" y="${oy + 0.7}" width="2.6" height="2.6" fill="#ffffff"/>`);
    cells.push(`<rect x="${ox + 1.3}" y="${oy + 1.3}" width="1.4" height="1.4" fill="#0f2f24"/>`);
  };
  drawFinder(0, 0);
  drawFinder(size - 4, 0);
  drawFinder(0, size - 4);

  let seed = hash >>> 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinder(r, c)) continue;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      if ((seed & 3) === 0 || (seed & 5) === 1) {
        cells.push(`<rect x="${c}" y="${r}" width="0.92" height="0.92" fill="#0f2f24"/>`);
      }
    }
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="92" height="92" role="img" aria-label="Transaction QR code ${code}">${cells.join('')}</svg>`;
}

/* Role Switching */
function setRoleView(role) {
  activeRole = role;
  document.querySelectorAll('[data-role-btn]').forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.roleBtn === role));
  });
  document.getElementById('view-household').hidden = role !== 'household';
  document.getElementById('view-collector').hidden = role !== 'collector';
  document.getElementById('view-gov').hidden = role !== 'gov';
  renderAll();
}

/* Household Sub-tabs */
function setHouseholdTab(tabId) {
  document.querySelectorAll('[data-subtab]').forEach((btn) => {
    const on = btn.dataset.subtab === tabId;
    btn.setAttribute('aria-selected', String(on));
    const pane = document.getElementById(`sub-${btn.dataset.subtab}`);
    if (pane) pane.hidden = !on;
  });
}

/* AI Scan & Classification (FR-2) */
function applyClassification(matId, customConfidence = null, sourceLabel = 'Gemini Vision Simulation') {
  selectedMaterialId = MATERIALS[matId] ? matId : 'pet';
  const mat = MATERIALS[selectedMaterialId];
  const conf = customConfidence ?? mat.confidence;

  document.querySelectorAll('[data-preset]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.preset === selectedMaterialId);
  });

  const badge = document.getElementById('ai-conf-badge');
  badge.textContent = `${sourceLabel} · ${conf}% Confidence`;
  badge.classList.toggle('is-low', conf < 70);

  document.getElementById('ai-detected-name').textContent = mat.name;
  document.getElementById('ai-rate-label').textContent = `${fmtNum(mat.rate)} Green Points / kg`;
  document.getElementById('manual-category').value = selectedMaterialId;

  const fallbackBox = document.getElementById('low-conf-alert');
  fallbackBox.hidden = conf >= 70;

  const tipsEl = document.getElementById('ai-tips-list');
  tipsEl.innerHTML = mat.tips.map((t) => `<li>${t}</li>`).join('');

  updateEstimatedPoints();
}

function updateEstimatedPoints() {
  const mat = MATERIALS[selectedMaterialId] || MATERIALS.pet;
  const kg = Math.max(0.5, parseFloat(document.getElementById('scan-est-kg').value) || 1);
  const pts = Math.round(kg * mat.rate);
  document.getElementById('ai-est-points').textContent = `+${fmtNum(pts)} Green Points`;

  // Sync to booking form
  const bookMat = document.getElementById('book-material');
  const bookKg = document.getElementById('book-kg');
  if (bookMat) bookMat.value = selectedMaterialId;
  if (bookKg) bookKg.value = kg.toFixed(1);
}

async function toggleCamera() {
  const video = document.getElementById('camera-video');
  const preview = document.getElementById('scan-preview-img');
  const placeholder = document.getElementById('scan-placeholder');
  const btn = document.getElementById('btn-camera');

  if (cameraStream) {
    cameraStream.getTracks().forEach((t) => t.stop());
    cameraStream = null;
    video.hidden = true;
    placeholder.hidden = false;
    btn.textContent = 'Open Browser Camera';
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    placeholder.textContent = 'Live camera access is unavailable on this device. Use Upload Waste Photo or pick a preset sample below.';
    return;
  }

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    video.srcObject = cameraStream;
    video.hidden = false;
    preview.hidden = true;
    placeholder.hidden = true;
    btn.textContent = 'Capture & Classify Photo';
  } catch {
    placeholder.textContent = 'Camera permission was declined or unavailable. Choose Upload Waste Photo or click a preset sample below.';
  }
}

/* Map & Pickup Booking (FR-3) */
function renderMapAndHubs() {
  const svgPins = document.getElementById('map-pins-group');
  const hubList = document.getElementById('hub-list');
  if (!svgPins || !hubList) return;

  svgPins.innerHTML = HUBS.map((h) => {
    const sel = h.id === selectedHubId ? 'is-selected' : '';
    return `
      <g class="map-pin ${sel}" data-hub-pin="${h.id}" tabindex="0" role="button" aria-label="${h.name}, distance ${h.dist}">
        <circle class="pin-outer" cx="${h.x}" cy="${h.y}" r="${h.id === selectedHubId ? 11 : 8}"></circle>
        <text x="${h.x}" y="${h.y - 14}" text-anchor="middle" fill="#0f2f24" font-size="11" font-weight="600">${h.name.replace(' Waste Bank', ' Hub')}</text>
      </g>
    `;
  }).join('');

  hubList.innerHTML = HUBS.map((h) => `
    <button type="button" class="hub-item ${h.id === selectedHubId ? 'is-selected' : ''}" data-hub-btn="${h.id}">
      <div>
        <strong>${h.name}</strong>
        <span>${h.kind} &middot; Hours ${h.hours} &middot; Est. ${h.eta}</span>
      </div>
      <span class="hub-dist">${h.dist}</span>
    </button>
  `).join('');

  const activeHub = HUBS.find((h) => h.id === selectedHubId) || HUBS[0];
  document.getElementById('selected-hub-label').value = `${activeHub.name} (${activeHub.dist})`;
}

/* Render Household Summary, QR Ticket, Ledger & Catalog */
function renderHousehold() {
  document.getElementById('hh-points').textContent = `${fmtNum(state.points)} pts`;
  const eqIdr = state.points * 10;
  document.getElementById('hh-idr-eq').textContent = `Approx. IDR ${fmtNum(eqIdr)} redemption value`;

  const doneTx = state.transactions.filter((t) => t.status === 'Completed');
  const totalKg = doneTx.reduce((acc, t) => acc + (t.actualKg || t.estKg || 0), 0);
  document.getElementById('hh-total-kg').textContent = `${totalKg.toFixed(1)} kg`;
  const pendingCount = state.transactions.filter((t) => t.status !== 'Completed').length;
  document.getElementById('hh-active-tx').textContent = `${pendingCount} ${pendingCount === 1 ? 'booking' : 'bookings'}`;

  // Latest QR ticket
  const ticket = state.transactions.find((t) => t.code === latestTicketCode) || state.transactions[0];
  if (ticket) {
    const mat = MATERIALS[ticket.materialId] || MATERIALS.pet;
    document.getElementById('qr-svg-holder').innerHTML = renderQrSvg(ticket.code);
    document.getElementById('qr-code-title').textContent = `QR Code #${ticket.code} · ${ticket.status}`;
    document.getElementById('qr-code-meta').textContent = `${ticket.hub} · ${ticket.mode} (${ticket.slot}) · ${ticket.actualKg ?? ticket.estKg} kg ${mat.name}`;
  }

  // Ledger table
  const ledgerBody = document.getElementById('ledger-tbody');
  ledgerBody.innerHTML = state.ledger.map((row) => `
    <tr>
      <td><code>${row.id}</code><br><span style="font-size:12px;color:#355a4a">${row.date}</span></td>
      <td>${row.desc}</td>
      <td style="font-family:var(--font-mono);font-weight:600;color:${row.delta >= 0 ? '#1f4d3a' : '#8a4b14'}">${row.delta >= 0 ? '+' : ''}${fmtNum(row.delta)}</td>
      <td><span class="status-pill" data-st="${row.status}">${row.status}</span></td>
    </tr>
  `).join('');

  // Redemption catalog
  const catEl = document.getElementById('reward-catalog');
  catEl.innerHTML = REWARDS.map((rw) => {
    const canAfford = state.points >= rw.cost;
    return `
      <div class="reward-card">
        <div>
          <strong>${rw.title}</strong>
          <span>${rw.sub}</span>
        </div>
        <div class="reward-card__foot">
          <span class="reward-cost">${fmtNum(rw.cost)} pts</span>
          <button type="button" class="${canAfford ? 'btn-primary' : 'btn-secondary'}" style="min-height:38px;padding:6px 12px;font-size:13.5px" data-redeem="${rw.id}" ${canAfford ? '' : 'disabled'}>
            ${canAfford ? 'Redeem points' : 'Insufficient pts'}
          </button>
        </div>
      </div>
    `;
  }).join('');
}

/* Collector View (FR-4 + Offline Sync Queue) */
function renderCollector() {
  const banner = document.getElementById('collector-offline-banner');
  banner.hidden = !state.offlineMode && state.offlineQueue.length === 0;
  document.getElementById('offline-count-label').textContent = state.offlineMode
    ? `Offline / weak-signal mode active — ${state.offlineQueue.length} weigh-in(s) queued locally.`
    : `${state.offlineQueue.length} offline weigh-in(s) ready to sync to the server.`;

  const queueSelect = document.getElementById('col-tx-select');
  const openTx = state.transactions.filter((t) => t.status !== 'Completed');
  queueSelect.innerHTML = openTx.length
    ? openTx.map((t) => `<option value="${t.code}">#${t.code} — ${t.citizen} (${MATERIALS[t.materialId]?.name || t.materialId}, est. ${t.estKg} kg)</option>`).join('')
    : '<option value="">All scheduled pickups for today have been weighed</option>';

  if (openTx.length) {
    const first = openTx[0];
    document.getElementById('col-material').value = first.materialId;
    document.getElementById('col-actual-kg').value = first.estKg;
  }

  const tbody = document.getElementById('collector-tbody');
  tbody.innerHTML = state.transactions.map((t) => {
    const mat = MATERIALS[t.materialId] || MATERIALS.pet;
    return `
      <tr>
        <td><code>#${t.code}</code></td>
        <td><strong>${t.citizen}</strong><br><span style="font-size:12.5px;color:#355a4a">${t.mode} &middot; ${t.slot}</span></td>
        <td>${mat.name}</td>
        <td style="font-family:var(--font-mono)">${t.actualKg ? `${t.actualKg} kg (actual)` : `${t.estKg} kg (est.)`}</td>
        <td style="font-family:var(--font-mono);font-weight:600">+${fmtNum(t.points)}</td>
        <td>
          <span class="status-pill" data-st="${t.status}">${t.status}</span>
          ${t.status === 'Scheduled' ? `<button type="button" class="preset-chip" style="margin-left:6px;min-height:30px;padding:3px 8px" data-confirm-tx="${t.code}">Confirm</button>` : ''}
        </td>
      </tr>
    `;
  }).join('');
}

/* Partner & Local Government Dashboard (FR-6 + KPI Section 10) */
function renderGov() {
  const verifiedTx = state.transactions.filter((t) => t.status === 'Completed');
  const extraKg = verifiedTx.reduce((s, t) => s + (t.actualKg || t.estKg || 0), 0);
  const baseTotal = Object.values(state.districtBaseKg).reduce((a, b) => a + b, 0);
  const grandTotalKg = baseTotal + extraKg;
  const completionRate = Math.round((verifiedTx.length / Math.max(1, state.transactions.length)) * 100);

  document.getElementById('gov-total-kg').textContent = `${fmtNum(grandTotalKg)} kg`;
  document.getElementById('gov-completion').textContent = `${completionRate}%`;

  // District bars
  const districtTotals = { ...state.districtBaseKg };
  verifiedTx.forEach((t) => {
    const d = t.district || 'Coblong';
    districtTotals[d] = (districtTotals[d] || 150) + (t.actualKg || t.estKg || 0);
  });
  const maxD = Math.max(...Object.values(districtTotals), 1);

  document.getElementById('gov-district-bars').innerHTML = Object.entries(districtTotals)
    .sort((a, b) => b[1] - a[1])
    .map(([dist, kg]) => `
      <div class="bar-row">
        <div class="bar-row__meta"><strong>${dist} District</strong><span style="font-family:var(--font-mono)">${kg.toFixed(1)} kg</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.round((kg / maxD) * 100)}%"></div></div>
      </div>
    `).join('');

  // Material breakdown
  const matTotals = {
    'PET & HDPE Plastics': 690,
    'Cardboard & Paper': 540,
    'Metals & Cans': 260,
    'Clear Glass': 195,
    'Sorted Organics': 125,
    'Household E-Waste': 30
  };
  const maxM = Math.max(...Object.values(matTotals), 1);
  document.getElementById('gov-material-bars').innerHTML = Object.entries(matTotals)
    .map(([name, kg]) => `
      <div class="bar-row">
        <div class="bar-row__meta"><span>${name}</span><span style="font-family:var(--font-mono)">${fmtNum(kg)} kg</span></div>
        <div class="bar-track"><div class="bar-fill bar-fill--alt" style="width:${Math.round((kg / maxM) * 100)}%"></div></div>
      </div>
    `).join('');
}

function exportGovCsv() {
  const headers = ['QR_Code', 'Resident', 'District', 'Collector_Partner', 'Method', 'Material_Category', 'Actual_Weight_Kg', 'Green_Points', 'Status'];
  const rows = state.transactions.map((t) => [
    t.code,
    `"${t.citizen}"`,
    t.district || 'Coblong',
    `"${t.hub}"`,
    t.mode,
    `"${MATERIALS[t.materialId]?.name || t.materialId}"`,
    t.actualKg ?? t.estKg,
    t.points,
    t.status
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'greenexchange-recycling-report-2026.csv';
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  document.getElementById('csv-status').textContent = 'Downloaded greenexchange-recycling-report-2026.csv.';
}

function renderAll() {
  document.getElementById('header-user-name').textContent = session.name || 'GreenExchange Resident';
  document.getElementById('header-user-district').textContent = session.district || 'Coblong, Bandung';
  renderMapAndHubs();
  renderHousehold();
  renderCollector();
  renderGov();
}

/* Wire Interactive Events */
function initEvents() {
  // Role switcher
  document.querySelectorAll('[data-role-btn]').forEach((btn) => {
    btn.addEventListener('click', () => setRoleView(btn.dataset.roleBtn));
  });

  // Household subtabs
  document.querySelectorAll('[data-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => setHouseholdTab(btn.dataset.subtab));
  });

  // Preset waste samples
  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => applyClassification(btn.dataset.preset));
  });

  // File upload classification
  const fileInput = document.getElementById('waste-file-input');
  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = document.getElementById('scan-preview-img');
      const ph = document.getElementById('scan-placeholder');
      img.src = String(reader.result);
      img.hidden = false;
      ph.hidden = true;
      const lower = file.name.toLowerCase();
      const guessed = lower.includes('cardboard') || lower.includes('box') || lower.includes('paper') || lower.includes('kardus')
        ? 'cardboard'
        : lower.includes('can') || lower.includes('aluminum') || lower.includes('kaleng')
        ? 'aluminum'
        : lower.includes('glass') || lower.includes('jar') || lower.includes('kaca')
        ? 'glass'
        : lower.includes('battery') || lower.includes('ewaste') || lower.includes('b3')
        ? 'b3'
        : 'pet';
      applyClassification(guessed, guessed === 'b3' ? 58 : 93, 'Uploaded Photo');
    };
    reader.readAsDataURL(file);
  });

  // Camera button
  document.getElementById('btn-camera')?.addEventListener('click', toggleCamera);

  // Manual fallback override & weight slider
  document.getElementById('manual-category')?.addEventListener('change', (e) => {
    applyClassification(e.target.value, 100, 'Manual User Override');
  });
  document.getElementById('scan-est-kg')?.addEventListener('input', updateEstimatedPoints);

  // Proceed from Scan to Map
  document.getElementById('btn-to-booking')?.addEventListener('click', () => {
    setHouseholdTab('map');
  });

  // Map pins & hub list selection
  document.addEventListener('click', (e) => {
    const pin = e.target.closest?.('[data-hub-pin]');
    const hubBtn = e.target.closest?.('[data-hub-btn]');
    const chosen = pin?.dataset.hubPin || hubBtn?.dataset.hubBtn;
    if (chosen) {
      selectedHubId = chosen;
      renderMapAndHubs();
    }

    // Redeem reward
    const redeemBtn = e.target.closest?.('[data-redeem]');
    if (redeemBtn) {
      const rw = REWARDS.find((r) => r.id === redeemBtn.dataset.redeem);
      if (rw && state.points >= rw.cost) {
        state.points -= rw.cost;
        state.ledger.unshift({
          id: 'LD-' + Math.floor(904 + Math.random() * 90),
          date: 'Just now',
          desc: `Redeemed ${rw.title}`,
          delta: -rw.cost,
          status: rw.statusAfter
        });
        persist();
        renderHousehold();
        document.getElementById('redeem-msg').textContent = `${rw.title} submitted (${rw.statusAfter}). Remaining balance: ${fmtNum(state.points)} pts.`;
      }
    }

    // Confirm scheduled pickup in collector table
    const confirmBtn = e.target.closest?.('[data-confirm-tx]');
    if (confirmBtn) {
      const tx = state.transactions.find((t) => t.code === confirmBtn.dataset.confirmTx);
      if (tx && tx.status === 'Scheduled') {
        tx.status = 'Confirmed';
        persist();
        renderAll();
      }
    }
  });

  // Booking form submit (creates unique QR transaction)
  document.getElementById('booking-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const hub = HUBS.find((h) => h.id === selectedHubId) || HUBS[0];
    const matId = document.getElementById('book-material').value;
    const mat = MATERIALS[matId] || MATERIALS.pet;
    const estKg = Math.max(0.5, parseFloat(document.getElementById('book-kg').value) || 2);
    const mode = document.getElementById('book-mode').value;
    const slot = document.getElementById('book-slot').value;
    const code = 'GX-' + Math.floor(417 + Math.random() * 500);
    const estPts = Math.round(estKg * mat.rate);

    state.transactions.unshift({
      code,
      citizen: session.name || 'Rina Nuryanti',
      district: (session.district || 'Coblong').split(',')[0].trim(),
      hub: hub.name,
      mode,
      slot,
      materialId: matId,
      estKg,
      actualKg: null,
      points: estPts,
      status: 'Scheduled'
    });
    latestTicketCode = code;
    persist();
    renderAll();
    document.getElementById('booking-status').textContent = `${mode} slot booked with unique QR ticket #${code}. Notification sent to ${hub.name}.`;
  });

  // Collector transaction select sync
  document.getElementById('col-tx-select')?.addEventListener('change', (e) => {
    const tx = state.transactions.find((t) => t.code === e.target.value);
    if (tx) {
      document.getElementById('col-material').value = tx.materialId;
      document.getElementById('col-actual-kg').value = tx.estKg;
    }
  });

  // Collector offline toggle & sync
  const offlineCheck = document.getElementById('col-offline-toggle');
  offlineCheck?.addEventListener('change', () => {
    state.offlineMode = offlineCheck.checked;
    persist();
    renderCollector();
  });

  document.getElementById('btn-sync-offline')?.addEventListener('click', () => {
    if (!state.offlineQueue.length) return;
    state.offlineQueue.forEach((item) => applyVerifiedWeighIn(item.code, item.matId, item.kg));
    state.offlineQueue = [];
    state.offlineMode = false;
    if (offlineCheck) offlineCheck.checked = false;
    persist();
    renderAll();
    document.getElementById('collector-msg').textContent = 'All offline weigh-in entries synced and household balances updated.';
  });

  // Collector QR weigh-in form
  document.getElementById('collector-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = document.getElementById('col-tx-select').value;
    if (!code) return;
    const matId = document.getElementById('col-material').value;
    const kg = Math.max(0.2, parseFloat(document.getElementById('col-actual-kg').value) || 1);

    if (state.offlineMode) {
      state.offlineQueue.push({ code, matId, kg });
      persist();
      renderCollector();
      document.getElementById('collector-msg').textContent = `Ticket #${code} (${kg} kg) saved in local device queue. Click Sync once online.`;
      return;
    }

    applyVerifiedWeighIn(code, matId, kg);
    persist();
    renderAll();
    document.getElementById('collector-msg').textContent = `QR Ticket #${code} verified (${kg} kg). Green Points credited to the household wallet.`;
  });

  // CSV Export
  document.getElementById('btn-export-csv')?.addEventListener('click', exportGovCsv);

  // Sign Out
  document.getElementById('btn-signout')?.addEventListener('click', async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin'
      });
      if (!response.ok) throw new Error(`Logout request failed: ${response.status}`);
    } catch (error) {
      console.error('Could not clear server session:', error);
    } finally {
      localStorage.removeItem(STORAGE_SESSION);
      window.location.href = 'signin.html';
    }
  });
}

function applyVerifiedWeighIn(code, matId, kg) {
  const tx = state.transactions.find((t) => t.code === code);
  if (!tx) return;
  const mat = MATERIALS[matId] || MATERIALS.pet;
  const pts = Math.round(kg * mat.rate);
  tx.materialId = matId;
  tx.actualKg = Number(kg.toFixed(1));
  tx.points = pts;
  tx.status = 'Completed';
  state.points += pts;
  state.ledger.unshift({
    id: 'LD-' + Math.floor(910 + Math.random() * 89),
    date: 'Just now',
    desc: `QR Verified #${code} (${tx.actualKg} kg ${mat.name} × ${mat.rate})`,
    delta: +pts,
    status: 'Completed'
  });
}

initEvents();
applyClassification('pet');
setRoleView(activeRole);

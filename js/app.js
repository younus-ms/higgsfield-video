/* ============================================================
   app.js — ربط الواجهة بالمحرك: حالة، رصيد، سجل، مكتبة، AI copy
   Wires the UI to the engine: state, credits, logs, library,
   and the AI copywriter (optional OpenAI-compatible endpoint).
   ============================================================ */

/* ---------- state ---------- */
const state = {
  img: null,             // HTMLImageElement of the product photo
  imgName: '',
  templateId: 'lux',
  format: '9:16',
  quality: '720',
  duration: 8,
  music: 'upbeat',
  texts: { brand: '', headline: '', sub: '', price: '', cta: '' },
  credits: 20,
  plan: 'free',
  lastBlob: null,
  lastPoster: null,
  recording: false
};

let LOGS = [];
let LEDGER = [];
let previewRAF = null;

const PLANS = [
  { id: 'free', nameKey: 'planFree', price: 0,  credits: 20,   features: { ar: ['20 كريديت تجريبية', 'قالب واحد', 'بدون علامة مائية'], en: ['20 trial credits', 'One template', 'No watermark'] } },
  { id: 'pro',  nameKey: 'planPro',  price: 149, credits: 300,  features: { ar: ['300 كريديت شهرياً', 'كل القوالب', '1080p', 'موسيقى'], en: ['300 credits / month', 'All templates', '1080p', 'Music beds'] } },
  { id: 'biz',  nameKey: 'planBiz',  price: 499, credits: 1500, features: { ar: ['1500 كريديت شهرياً', '5 مستخدمين', 'هوية بصرية', 'أولوية دعم'], en: ['1,500 credits / month', '5 seats', 'Brand kit', 'Priority support'] } }
];

/* ---------- logging ---------- */
function log(level, action, detail){
  const entry = { ts: new Date().toISOString(), level, action, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) };
  LOGS.unshift(entry);
  if (LOGS.length > 400) LOGS.length = 400;
  dbPut('kv', LOGS, 'logs').catch(() => {});
  renderLogs();
}
function renderLogs(){
  const tb = document.querySelector('#logTable tbody');
  if (!tb) return;
  if (!LOGS.length){ tb.innerHTML = `<tr><td colspan="4" style="text-align:center;color:#93a1b3">${t('logsEmpty')}</td></tr>`; return; }
  tb.innerHTML = LOGS.slice(0, 200).map(l => `<tr>
      <td class="mono">${l.ts.replace('T', ' ').slice(0, 19)}</td>
      <td class="lvl-${l.level}">${l.level}</td>
      <td>${esc(l.action)}</td>
      <td class="mono">${esc(l.detail)}</td></tr>`).join('');
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- credits ---------- */
function costOf(){
  const base = Math.ceil(state.duration * 1.5);
  const mult = state.quality === '1080' ? 2 : 1;
  return base * mult;
}
function renderCredits(){
  document.getElementById('creditsValue').textContent = state.credits;
  document.getElementById('costValue').textContent = costOf();
  const tb = document.querySelector('#ledgerTable tbody');
  if (tb){
    tb.innerHTML = LEDGER.length
      ? LEDGER.slice(0, 100).map(l => `<tr><td class="mono">${l.ts.replace('T', ' ').slice(0, 19)}</td><td>${esc(l.reason)}</td><td>${l.delta > 0 ? '+' : ''}${l.delta}</td><td>${l.balance}</td></tr>`).join('')
      : `<tr><td colspan="4" style="text-align:center;color:#93a1b3">—</td></tr>`;
  }
}
function spend(n, reason){
  state.credits = Math.max(0, state.credits - n);
  LEDGER.unshift({ ts: new Date().toISOString(), reason, delta: -n, balance: state.credits });
  persistWallet(); renderCredits();
}
function addCredits(n, reason){
  state.credits += n;
  LEDGER.unshift({ ts: new Date().toISOString(), reason, delta: n, balance: state.credits });
  persistWallet(); renderCredits();
}
function persistWallet(){
  dbPut('kv', { credits: state.credits, plan: state.plan, ledger: LEDGER.slice(0, 200) }, 'wallet').catch(() => {});
}

/* ---------- templates + plans ---------- */
function renderTemplates(){
  const grid = document.getElementById('templateGrid');
  grid.innerHTML = TEMPLATES.map(tp => `
    <div class="tpl ${tp.id === state.templateId ? 'active' : ''}" data-tpl="${tp.id}">
      <div class="sw" style="background:${tp.swatch}"></div>
      <span class="nm">${t(tp.nameKey)}</span>
    </div>`).join('');
  grid.querySelectorAll('.tpl').forEach(el => el.onclick = () => {
    state.templateId = el.dataset.tpl;
    renderTemplates(); redrawStatic();
    log('info', 'template.selected', state.templateId);
  });
}
function renderPlans(){
  const grid = document.getElementById('planGrid');
  grid.innerHTML = PLANS.map(p => `
    <div class="plan ${state.plan === p.id ? 'current' : ''}">
      <h4>${t(p.nameKey)}</h4>
      <div class="price">${p.price === 0 ? (LANG === 'ar' ? 'مجاناً' : 'Free') : p.price + ' ' + (LANG === 'ar' ? 'ج.م/' : 'EGP/') + t('mo')}</div>
      <ul>${(p.features[LANG] || p.features.en).map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      <button class="btn ${state.plan === p.id ? 'ghost' : 'primary'} tiny" data-plan="${p.id}" ${state.plan === p.id ? 'disabled' : ''}>
        ${state.plan === p.id ? t('current') : t('upgrade')}
      </button>
    </div>`).join('');
  grid.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => {
    const p = PLANS.find(x => x.id === b.dataset.plan);
    state.plan = p.id;
    addCredits(p.credits, `plan.${p.id}`);
    log('info', 'plan.activated', `${p.id} +${p.credits} credits`);
    renderPlans();
    setStatus(t('planUpgraded'), false);
  });
}

/* ---------- canvas preview ---------- */
function buildCfg(){
  const [w, h] = dimsFor(state.format, state.quality);
  const tpl = TEMPLATES.find(x => x.id === state.templateId) || TEMPLATES[0];
  return { w, h, tpl, texts: state.texts, img: state.img, duration: state.duration };
}
function syncCanvasSize(){
  const c = document.getElementById('stage');
  const [w, h] = dimsFor(state.format, state.quality);
  c.width = w; c.height = h;
  document.getElementById('previewBadge').textContent = `${state.quality}p · ${state.duration}s · ${state.format}`;
}
function redrawStatic(){
  const c = document.getElementById('stage');
  const ctx = c.getContext('2d');
  drawFrame(ctx, buildCfg(), Math.min(1.6, state.duration / 2));
}
function readFields(){
  state.texts = {
    brand: document.getElementById('fBrand').value.trim(),
    headline: document.getElementById('fHeadline').value.trim(),
    sub: document.getElementById('fSub').value.trim(),
    price: document.getElementById('fPrice').value.trim(),
    cta: document.getElementById('fCta').value.trim()
  };
  redrawStatic();
}
function setStatus(msg, isErr){
  const el = document.getElementById('status');
  el.textContent = msg || '';
  el.hidden = !msg;
  el.className = 'hint' + (isErr ? ' err' : '');
}

/* ---------- image upload ---------- */
function wireUpload(){
  const dz = document.getElementById('dropZone');
  const input = document.getElementById('fileInput');
  dz.onclick = () => input.click();
  dz.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') input.click(); };
  ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) loadImage(f); });
  input.onchange = e => { const f = e.target.files[0]; if (f) loadImage(f); };
}
function loadImage(file){
  if (!/^image\//.test(file.type)) { setStatus('Only image files are supported.', true); return; }
  const fr = new FileReader();
  fr.onload = () => {
    const img = new Image();
    img.onload = () => {
      state.img = img; state.imgName = file.name;
      const prev = document.getElementById('imgPreview');
      prev.src = img.src; prev.hidden = false;
      document.getElementById('dropHint').hidden = true;
      redrawStatic();
      log('info', 'image.loaded', { name: file.name, bytes: file.size, w: img.width, h: img.height });
    };
    img.onerror = () => setStatus('Could not read that image.', true);
    img.src = fr.result;
  };
  fr.readAsDataURL(file);
}

/* ---------- copy bank + AI ---------- */
const COPY_BANK = {
  ar: [
    { headline: 'خصم ٣٠٪ لفترة محدودة', sub: 'اطلب دلوقتي والتوصيل لحد باب البيت', price: '١٩٩ ج', cta: 'اطلب الآن' },
    { headline: 'جديد وصل عندنا', sub: 'كمية محدودة وآخر قطعة بتخلص بسرعة', price: '٢٤٩ ج', cta: 'اعرف أكتر' },
    { headline: 'اللي بتدور عليه موجود', sub: 'جودة تستاهل وسعر أرخص من السوق', price: '١٤٩ ج', cta: 'اشتري دلوقتي' },
    { headline: 'عرض رمضان الكبير', sub: 'كل المنتجات بخصم لحد آخر الشهر', price: 'خصم ٤٠٪', cta: 'اطلب عبر واتساب' },
    { headline: 'توصيل نفس اليوم', sub: 'اطلب قبل ٤ العصر ويوصلك النهاردة', price: '١٩٩ ج', cta: 'اطلب الآن' }
  ],
  en: [
    { headline: '30% off for a limited time', sub: 'Order today, delivered to your door', price: '199', cta: 'Order now' },
    { headline: 'Just landed in store', sub: 'Limited stock, the last piece goes fast', price: '249', cta: 'See more' },
    { headline: 'The one you were looking for', sub: 'Real quality at a better price', price: '149', cta: 'Buy now' },
    { headline: 'Ramadan offer', sub: 'Everything discounted until month end', price: '-40%', cta: 'Order on WhatsApp' },
    { headline: 'Same-day delivery', sub: 'Order before 4pm, get it today', price: '199', cta: 'Order now' }
  ]
};
function localCopy(){
  const bank = COPY_BANK[LANG] || COPY_BANK.ar;
  const pick = bank[Math.floor(Math.random() * bank.length)];
  const brand = document.getElementById('fBrand').value.trim() || (LANG === 'ar' ? 'متجرك' : 'Your store');
  return { brand, ...pick };
}
async function aiCopy(){
  const st = document.getElementById('aiCopyStatus');
  const btn = document.getElementById('aiCopyBtn');
  st.hidden = false;
  btn.disabled = true;
  st.textContent = t('aiWorking');
  const cfg = await getSettings();
  const key = sessionStorage.getItem('i3lan.key') || '';
  log('info', 'ai.copy.request', { endpoint: cfg.endpoint || '', model: cfg.model || '', hasKey: !!key });
  let out = null;
  if (cfg.endpoint && key){
    try {
      const body = {
        model: cfg.model || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are an Arabic ad copywriter. Reply with strict JSON only: {"brand":"","headline":"","sub":"","price":"","cta":""}. Headline max 6 words, sub max 10 words, price short, cta max 3 words. Write in Egyptian Arabic unless told otherwise.' },
          { role: 'user', content: `Product: ${state.imgName || 'product photo'}. Store: ${document.getElementById('fBrand').value}. Language: ${LANG === 'ar' ? 'Egyptian Arabic' : 'English'}.` }
        ],
        temperature: 0.9
      };
      const res = await fetch(cfg.endpoint.replace(/\/$/, '') + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const txt = json.choices?.[0]?.message?.content || '';
      const m = txt.match(/\{[\s\S]*\}/);
      if (m) out = JSON.parse(m[0]);
      log('info', 'ai.copy.ok', { model: body.model });
    } catch (err){
      log('error', 'ai.copy.failed', String(err && err.message || err));
      out = null;
    }
  }
  if (!out){ out = localCopy(); st.textContent = cfg.endpoint && key ? t('aiFail') : t('aiNoKey'); }
  else st.textContent = t('aiOk');
  ['fBrand', 'fHeadline', 'fSub', 'fPrice', 'fCta'].forEach((id, i) => {
    const k = ['brand', 'headline', 'sub', 'price', 'cta'][i];
    if (out[k]) document.getElementById(id).value = out[k];
  });
  readFields();
  btn.disabled = false;
}

/* ---------- generation ---------- */
async function generate(){
  if (state.recording) return;
  if (!state.img){ setStatus(t('needImg'), true); log('warn', 'generate.blocked', 'no image'); return; }
  const cost = costOf();
  if (state.credits < cost){ setStatus(t('noCredits'), true); log('warn', 'generate.blocked', 'credits'); return; }

  syncCanvasSize();
  const canvas = document.getElementById('stage');
  const cfg = buildCfg();
  const btn = document.getElementById('generateBtn');
  const wrap = document.getElementById('progressWrap');
  const bar = document.getElementById('progressBar');
  btn.disabled = true; wrap.hidden = false; bar.style.width = '0%';
  setStatus(t('generating'), false);
  state.recording = true;
  log('info', 'generate.start', { template: state.templateId, format: state.format, quality: state.quality, duration: state.duration, music: state.music, cost });

  const music = startMusic(state.music, state.duration);
  try {
    const { blob, mime, ms } = await recordClip({
      canvas, duration: state.duration, audioStream: music.stream, cfg,
      draw: (c, tt) => drawFrame(canvas.getContext('2d'), c, tt),
      onProgress: p => { bar.style.width = (p * 100).toFixed(1) + '%'; }
    });
    music.stop();
    state.lastBlob = blob;
    const url = URL.createObjectURL(blob);
    const vid = document.getElementById('resultVideo');
    vid.src = url; vid.hidden = false;
    const dl = document.getElementById('downloadBtn');
    dl.href = url;
    dl.download = `i3lan-${state.templateId}-${Date.now()}.webm`;
    dl.hidden = false;
    document.getElementById('posterBtn').hidden = false;
    document.getElementById('saveBtn').hidden = false;
    spend(cost, 'generate.video');
    setStatus(t('done'), false);
    log('info', 'generate.done', { bytes: blob.size, mime, ms, cost });
  } catch (err){
    music.stop();
    setStatus('Generation failed: ' + (err && err.message || err), true);
    log('error', 'generate.failed', String(err && err.message || err));
  } finally {
    state.recording = false;
    btn.disabled = false;
    setTimeout(() => { wrap.hidden = true; bar.style.width = '0%'; }, 700);
    redrawStatic();
  }
}

/* ---------- poster + save ---------- */
async function makePoster(){
  const canvas = document.getElementById('stage');
  syncCanvasSize();
  const blob = await grabPoster(canvas, buildCfg(), Math.min(1.6, state.duration / 2));
  state.lastPoster = blob;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `i3lan-poster-${Date.now()}.png`;
  a.click();
  log('info', 'poster.export', { bytes: blob.size });
  redrawStatic();
}

async function saveProject(){
  if (!state.lastBlob){ setStatus(t('needGen'), true); return; }
  const canvas = document.getElementById('stage');
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = 320; thumbCanvas.height = Math.round(320 * canvas.height / canvas.width);
  thumbCanvas.getContext('2d').drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
  const project = {
    id: 'p-' + Date.now(),
    name: state.texts.headline || t('project'),
    createdAt: new Date().toISOString(),
    thumb: thumbCanvas.toDataURL('image/jpeg', 0.8),
    settings: {
      templateId: state.templateId, format: state.format, quality: state.quality,
      duration: state.duration, music: state.music, texts: { ...state.texts }
    }
  };
  await dbPut('projects', project);
  log('info', 'project.saved', { id: project.id, name: project.name });
  setStatus(t('saved'), false);
  renderLibrary();
}

async function renderLibrary(){
  const grid = document.getElementById('libraryGrid');
  const items = (await dbAll('projects')).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!items.length){ grid.innerHTML = `<div class="empty">${t('libEmpty')}</div>`; return; }
  grid.innerHTML = items.map(p => `
    <div class="card" data-id="${p.id}">
      <img src="${p.thumb}" alt="" />
      <div class="body">
        <strong>${esc(p.name)}</strong>
        <small>${p.settings.format} · ${p.settings.quality}p · ${p.settings.duration}s · ${esc(p.settings.templateId)}</small>
        <div class="actions">
          <button class="btn tiny" data-open="${p.id}">${t('open')}</button>
          <button class="btn tiny ghost" data-del="${p.id}">${t('delete')}</button>
        </div>
      </div>
    </div>`).join('');
  grid.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    await dbDel('projects', b.dataset.del);
    log('info', 'project.deleted', b.dataset.del);
    renderLibrary();
  });
  grid.querySelectorAll('[data-open]').forEach(b => b.onclick = async () => {
    const p = items.find(x => x.id === b.dataset.open);
    if (!p) return;
    state.templateId = p.settings.templateId;
    state.format = p.settings.format;
    state.quality = p.settings.quality;
    state.duration = p.settings.duration;
    state.music = p.settings.music;
    state.texts = { ...p.settings.texts };
    document.getElementById('fBrand').value = state.texts.brand || '';
    document.getElementById('fHeadline').value = state.texts.headline || '';
    document.getElementById('fSub').value = state.texts.sub || '';
    document.getElementById('fPrice').value = state.texts.price || '';
    document.getElementById('fCta').value = state.texts.cta || '';
    document.getElementById('fFormat').value = state.format;
    document.getElementById('fQuality').value = state.quality;
    document.getElementById('fDuration').value = state.duration;
    document.getElementById('fMusic').value = state.music;
    document.getElementById('durLabel').textContent = state.duration + 's';
    renderTemplates(); syncCanvasSize(); redrawStatic(); renderCredits();
    log('info', 'project.opened', p.id);
    setStatus(LANG === 'ar' ? 'تم فتح إعدادات المشروع. ارفع صورة المنتج لتوليد نسخة جديدة.' : 'Project settings loaded. Upload the product photo to regenerate.', false);
  });
}

/* ---------- exports ---------- */
function download(name, text, type){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain;charset=utf-8' }));
  a.download = name;
  a.click();
  log('info', 'export.file', { name, bytes: text.length });
}
function exportLogsJson(){
  download(`i3lan-logs-${Date.now()}.json`, JSON.stringify({ app: 'i3lan-studio', version: '0.9.0', exportedAt: new Date().toISOString(), entries: LOGS }, null, 2), 'application/json');
}
function exportLogsCsv(){
  const rows = [['ts', 'level', 'action', 'detail']].concat(LOGS.map(l => [l.ts, l.level, l.action, l.detail]));
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  download(`i3lan-logs-${Date.now()}.csv`, '\ufeff' + csv, 'text/csv;charset=utf-8');
}

/* ---------- settings ---------- */
async function openSettings(){
  const s = await getSettings();
  document.getElementById('setLang').value = LANG;
  document.getElementById('setEndpoint').value = s.endpoint || '';
  document.getElementById('setModel').value = s.model || '';
  document.getElementById('setKey').value = sessionStorage.getItem('i3lan.key') || '';
  document.getElementById('settingsDlg').showModal();
}
async function saveSettings(){
  const endpoint = document.getElementById('setEndpoint').value.trim();
  const model = document.getElementById('setModel').value.trim();
  const key = document.getElementById('setKey').value;
  const lang = document.getElementById('setLang').value;
  await setSettings({ endpoint, model, lang });
  if (key) sessionStorage.setItem('i3lan.key', key); else sessionStorage.removeItem('i3lan.key');
  LANG = lang; localStorage.setItem(LANG_KEY, LANG); applyLang();
  log('info', 'settings.saved', { endpoint: endpoint || '(none)', model: model || '(none)', hasKey: !!key });
}

/* ---------- tabs ---------- */
function wireTabs(){
  document.querySelectorAll('.tab').forEach(tab => tab.onclick = () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === tab));
    document.querySelectorAll('.tabpane').forEach(p => p.classList.remove('active'));
    document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
    if (tab.dataset.tab === 'library') renderLibrary();
  });
}

/* ---------- lang change hook (called by i18n.applyLang) ---------- */
function onLangChanged(){
  renderTemplates(); renderPlans(); renderLogs(); renderCredits(); renderLibrary();
  document.getElementById('langBtn').textContent = LANG === 'ar' ? 'EN' : 'ع';
  document.getElementById('durLabel').textContent = state.duration + 's';
  redrawStatic();
}

/* ---------- boot ---------- */
async function boot(){
  /* restore language */
  LANG = localStorage.getItem(LANG_KEY) || 'ar';
  applyLang();

  /* restore wallet + logs */
  const w = await dbGet('kv', 'wallet');
  if (w){ state.credits = w.credits ?? 20; state.plan = w.plan || 'free'; LEDGER = w.ledger || []; }
  const lg = await dbGet('kv', 'logs');
  if (lg) LOGS = lg;

  wireUpload();
  wireTabs();
  renderTemplates();
  renderPlans();
  renderCredits();
  renderLogs();
  syncCanvasSize();
  readFields();
  renderLibrary();

  /* form events */
  ['fBrand', 'fHeadline', 'fSub', 'fPrice', 'fCta'].forEach(id => {
    document.getElementById(id).addEventListener('input', readFields);
  });
  document.getElementById('fFormat').onchange = e => { state.format = e.target.value; syncCanvasSize(); redrawStatic(); log('info', 'format.changed', state.format); };
  document.getElementById('fQuality').onchange = e => { state.quality = e.target.value; syncCanvasSize(); redrawStatic(); renderCredits(); };
  document.getElementById('fMusic').onchange = e => { state.music = e.target.value; log('info', 'music.changed', state.music); };
  document.getElementById('fDuration').oninput = e => {
    state.duration = +e.target.value;
    document.getElementById('durLabel').textContent = state.duration + 's';
    document.getElementById('previewBadge').textContent = `${state.quality}p · ${state.duration}s · ${state.format}`;
    renderCredits();
  };
  document.getElementById('generateBtn').onclick = generate;
  document.getElementById('aiCopyBtn').onclick = aiCopy;
  document.getElementById('posterBtn').onclick = makePoster;
  document.getElementById('saveBtn').onclick = saveProject;
  document.getElementById('settingsBtn').onclick = openSettings;
  document.getElementById('saveSettings').onclick = saveSettings;
  document.getElementById('langBtn').onclick = () => {
    LANG = LANG === 'ar' ? 'en' : 'ar';
    localStorage.setItem(LANG_KEY, LANG);
    applyLang();
    log('info', 'lang.changed', LANG);
  };
  document.getElementById('exportLogsJson').onclick = exportLogsJson;
  document.getElementById('exportLogsCsv').onclick = exportLogsCsv;
  document.getElementById('clearLogs').onclick = () => { LOGS = []; dbPut('kv', LOGS, 'logs'); renderLogs(); setStatus(t('cleared'), false); };
  document.getElementById('clearLibrary').onclick = async () => { await dbClear('projects'); renderLibrary(); };

  /* animated preview (no recording) */
  document.getElementById('playBtn').onclick = () => {
    if (previewRAF) return;
    const c = document.getElementById('stage');
    const cfg = buildCfg();
    const t0 = performance.now();
    const stopBtn = document.getElementById('stopBtn');
    stopBtn.hidden = false;
    const loop = () => {
      const el = ((performance.now() - t0) / 1000) % state.duration;
      drawFrame(c.getContext('2d'), cfg, el);
      previewRAF = requestAnimationFrame(loop);
    };
    loop();
    log('info', 'preview.play', null);
  };
  document.getElementById('stopBtn').onclick = () => {
    if (previewRAF) cancelAnimationFrame(previewRAF);
    previewRAF = null;
    document.getElementById('stopBtn').hidden = true;
    redrawStatic();
    log('info', 'preview.stop', null);
  };

  log('info', 'app.boot', { version: '0.9.0', lang: LANG, credits: state.credits });
  window.__i3lan = { state, LOGS, generate, drawFrame, buildCfg, redrawStatic };  // debug handle
}

document.addEventListener('DOMContentLoaded', boot);

/* ============================================================
   engine.js — محرك الرسم: قوالب، حركة، موسيقى، تسجيل الفيديو
   The render engine: templates, animation, synthesised music bed,
   and WebM recording. Everything runs locally in the browser.
   ============================================================ */

/* ---------- 1. formats ---------- */
function dimsFor(format, quality){
  const hd = quality === '1080';
  if (format === '1:1')  return hd ? [1080, 1080] : [720, 720];
  if (format === '16:9') return hd ? [1920, 1080] : [1280, 720];
  return hd ? [1080, 1920] : [720, 1280];           // 9:16 default
}

/* ---------- 2. templates ----------
   Each template = colours + layout switches, no HTML, all canvas.
   ------------------------------------------------------------ */
const TEMPLATES = [
  {
    id: 'lux', nameKey: 'tplLux',
    bg: ['#0b1220', '#1b2a44'], accent: '#f6c76a', ink: '#ffffff', sub: '#c8d4e6',
    style: 'lux', swatch: 'linear-gradient(140deg,#0b1220,#f6c76a)'
  },
  {
    id: 'sale', nameKey: 'tplSale',
    bg: ['#c1121f', '#ff7a1a'], accent: '#ffe066', ink: '#ffffff', sub: '#fff3d6',
    style: 'sale', swatch: 'linear-gradient(140deg,#c1121f,#ff7a1a)'
  },
  {
    id: 'ramadan', nameKey: 'tplRamadan',
    bg: ['#06231f', '#0f4d3f'], accent: '#e9c46a', ink: '#f7f3e8', sub: '#cfe3d8',
    style: 'ramadan', swatch: 'linear-gradient(140deg,#06231f,#e9c46a)'
  },
  {
    id: 'minimal', nameKey: 'tplMinimal',
    bg: ['#f6f1e9', '#e8dfd1'], accent: '#111111', ink: '#141414', sub: '#5b5348',
    style: 'minimal', swatch: 'linear-gradient(140deg,#f6f1e9,#141414)'
  }
];

const FONT = '"Noto Sans Arabic","Segoe UI",Tahoma,sans-serif';

/* ---------- 3. small helpers ---------- */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);   // normalised progress between a..b seconds

function roundRect(ctx, x, y, w, h, r){
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/* wrap text into lines that fit maxWidth */
function wrapLines(ctx, text, maxWidth){
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = []; let line = '';
  for (const w of words){
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line){ lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

/* ---------- 4. the frame renderer ---------- */
/**
 * drawFrame(ctx, cfg, t)
 * cfg: { w, h, tpl, texts:{brand,headline,sub,price,cta}, img, duration }
 * t  : seconds since the start of the clip
 */
function drawFrame(ctx, cfg, t){
  const { w, h, tpl, texts, img } = cfg;
  const D = cfg.duration || 8;
  const pad = Math.round(w * 0.07);
  const rtl = true;                       // Arabic-first; canvas direction handles shaping
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  /* -- background -- */
  const g = ctx.createLinearGradient(0, 0, w * 0.6, h);
  g.addColorStop(0, tpl.bg[0]);
  g.addColorStop(1, tpl.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  /* soft moving light blob, gives life to a static plate */
  const blobX = w * (0.5 + 0.35 * Math.sin(t * 0.6));
  const blobY = h * (0.28 + 0.06 * Math.cos(t * 0.8));
  const rg = ctx.createRadialGradient(blobX, blobY, 0, blobX, blobY, w * 0.75);
  rg.addColorStop(0, hexA(tpl.accent, 0.18));
  rg.addColorStop(1, hexA(tpl.accent, 0));
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);

  /* template-specific decoration */
  if (tpl.style === 'sale') drawSaleDecor(ctx, w, h, tpl, t);
  if (tpl.style === 'ramadan') drawRamadanDecor(ctx, w, h, tpl, t);
  if (tpl.style === 'minimal') drawMinimalDecor(ctx, w, h, tpl, t);
  if (tpl.style === 'lux') drawLuxDecor(ctx, w, h, tpl, t);

  /* -- brand line (top) -- */
  const brandA = seg(t, 0.1, 0.7);
  ctx.globalAlpha = brandA;
  ctx.fillStyle = tpl.style === 'minimal' ? '#3a352d' : hexA('#ffffff', 0.85);
  ctx.font = `600 ${Math.round(w * 0.036)}px ${FONT}`;
  ctx.fillText(texts.brand || '', w / 2, pad * 0.75);
  ctx.globalAlpha = 1;

  /* -- product image -- */
  const productTop = h * (tpl.style === 'minimal' ? 0.30 : 0.27);
  const boxW = w * (tpl.style === 'minimal' ? 0.66 : 0.72);
  const boxH = boxW * (tpl.style === 'minimal' ? 1.0 : 0.92);
  const cx = w / 2, cy = productTop + boxH / 2;

  const appear = easeOut(seg(t, 0.05, 0.9));
  const floatY = Math.sin(t * 1.6) * h * 0.006;
  const zoom = 1 + 0.05 * easeInOut(seg(t, 0, D));      // slow push-in, "Ken Burns"
  const rot = Math.sin(t * 0.7) * 0.012;

  ctx.save();
  ctx.globalAlpha = appear;
  ctx.translate(cx, cy + floatY);
  ctx.rotate(rot);
  ctx.scale((0.92 + 0.08 * appear) * zoom, (0.92 + 0.08 * appear) * zoom);

  /* frame behind the product */
  if (tpl.style === 'minimal'){
    ctx.shadowColor = 'rgba(0,0,0,.18)';
    ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -boxW / 2 - 8, -boxH / 2 - 8, boxW + 16, boxH + 16, 26);
    ctx.fill();
    ctx.shadowColor = 'transparent';
  } else {
    ctx.shadowColor = hexA(tpl.accent, 0.35);
    ctx.shadowBlur = 60;
    ctx.fillStyle = hexA('#ffffff', 0.06);
    roundRect(ctx, -boxW / 2 - 10, -boxH / 2 - 10, boxW + 20, boxH + 20, 34);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = hexA(tpl.accent, 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  if (img){
    /* cover-fit the photo inside the box, clipped to rounded corners */
    const scale = Math.max(boxW / img.width, boxH / img.height);
    const dw = img.width * scale, dh = img.height * scale;
    ctx.save();
    roundRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 22);
    ctx.clip();
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  } else {
    ctx.fillStyle = hexA('#000000', 0.18);
    roundRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 22);
    ctx.fill();
    ctx.fillStyle = hexA('#ffffff', 0.7);
    ctx.font = `500 ${Math.round(w * 0.032)}px ${FONT}`;
    ctx.fillText(LANG === 'ar' ? 'صورة المنتج' : 'Product image', 0, 0);
  }
  ctx.restore();

  /* -- headline (slides up, fades in) -- */
  const headA = easeOut(seg(t, 0.45, 1.15));
  const headY = h * 0.705 - (1 - headA) * h * 0.04;
  ctx.globalAlpha = headA;
  ctx.fillStyle = tpl.ink;
  ctx.font = `800 ${Math.round(w * 0.072)}px ${FONT}`;
  const lines = wrapLines(ctx, texts.headline, w - pad * 2);
  lines.forEach((ln, i) => {
    ctx.fillText(ln, w / 2, headY + i * w * 0.085);
  });
  ctx.globalAlpha = 1;

  /* -- sub line -- */
  const subA = easeOut(seg(t, 0.75, 1.5));
  ctx.globalAlpha = subA * 0.95;
  ctx.fillStyle = tpl.sub;
  ctx.font = `500 ${Math.round(w * 0.040)}px ${FONT}`;
  const subLines = wrapLines(ctx, texts.sub, w - pad * 2.2);
  subLines.forEach((ln, i) => {
    ctx.fillText(ln, w / 2, h * 0.815 + i * w * 0.05);
  });
  ctx.globalAlpha = 1;

  /* -- price badge (pops with a bounce) -- */
  if (texts.price){
    const p = seg(t, 1.15, 1.6);
    if (p > 0){
      const bounce = p < 1 ? 1 + 0.25 * Math.sin(p * Math.PI) : 1;
      const bx = w * 0.5, by = h * 0.245;
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(bounce, bounce);
      ctx.rotate(-0.06);
      const bw = w * 0.34, bh = w * 0.13;
      ctx.fillStyle = tpl.accent;
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
      roundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = tpl.style === 'minimal' ? '#ffffff' : '#1a1205';
      ctx.font = `800 ${Math.round(w * 0.055)}px ${FONT}`;
      ctx.fillText(texts.price, 0, 2);
      ctx.restore();
    }
  }

  /* -- CTA pill (pulses gently) -- */
  const ctaA = seg(t, 1.7, 2.2);
  if (ctaA > 0){
    const pulse = 1 + 0.02 * Math.sin(t * 6);
    ctx.save();
    ctx.globalAlpha = ctaA;
    ctx.translate(w / 2, h * 0.905);
    ctx.scale(pulse, pulse);
    const cw = w * 0.46, ch = w * 0.115;
    ctx.fillStyle = tpl.style === 'minimal' ? '#141414' : hexA('#ffffff', 0.95);
    roundRect(ctx, -cw / 2, -ch / 2, cw, ch, ch / 2);
    ctx.fill();
    ctx.fillStyle = tpl.style === 'minimal' ? '#ffffff' : '#12161d';
    ctx.font = `700 ${Math.round(w * 0.042)}px ${FONT}`;
    ctx.fillText(texts.cta || '', 0, 1);
    ctx.restore();
  }

  /* -- end card tint in the last half second -- */
  const endA = seg(t, D - 0.5, D);
  if (endA > 0){
    ctx.fillStyle = hexA('#000000', 0.10 * endA);
    ctx.fillRect(0, 0, w, h);
  }

  /* -- watermark -- */
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = tpl.style === 'minimal' ? '#7a7266' : hexA('#ffffff', 0.8);
  ctx.font = `500 ${Math.round(w * 0.026)}px ${FONT}`;
  ctx.fillText('i3lan studio', w / 2, h - h * 0.022);
  ctx.globalAlpha = 1;

  ctx.restore();
}

/* template decorations ------------------------------------- */
function drawLuxDecor(ctx, w, h, tpl, t){
  ctx.save();
  ctx.strokeStyle = hexA(tpl.accent, 0.35);
  ctx.lineWidth = 2;
  const inset = w * 0.05;
  roundRect(ctx, inset, inset, w - inset * 2, h - inset * 2, 28);
  ctx.stroke();
  /* thin gold lines that draw themselves in */
  const p = seg(t, 0, 1.2);
  ctx.strokeStyle = hexA(tpl.accent, 0.8);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - (w * 0.18) * p, h * 0.665);
  ctx.lineTo(w * 0.5 + (w * 0.18) * p, h * 0.665);
  ctx.stroke();
  ctx.restore();
}

function drawSaleDecor(ctx, w, h, tpl, t){
  ctx.save();
  /* diagonal ribbon */
  ctx.translate(w * 0.86, h * 0.10);
  ctx.rotate(0.5);
  ctx.fillStyle = hexA('#000000', 0.15);
  ctx.fillRect(-w * 0.5, -h * 0.03, w, h * 0.06);
  ctx.restore();
  /* confetti dots drifting */
  for (let i = 0; i < 14; i++){
    const px = ((i * 137) % w) + Math.sin(t * 0.8 + i) * 12;
    const py = ((i * 311 + t * 60) % h);
    ctx.fillStyle = hexA(tpl.accent, 0.25);
    ctx.beginPath();
    ctx.arc(px, py, w * 0.008 + (i % 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRamadanDecor(ctx, w, h, tpl, t){
  ctx.save();
  /* crescent + stars, slow twinkle */
  const cx = w * 0.84, cy = h * 0.10, r = w * 0.075;
  ctx.fillStyle = hexA(tpl.accent, 0.9);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tpl.bg[0];
  ctx.beginPath(); ctx.arc(cx - r * 0.42, cy - r * 0.18, r * 0.86, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 10; i++){
    const a = (i / 10) * Math.PI * 2 + t * 0.2;
    const rr = w * (0.22 + 0.05 * Math.sin(i));
    const x = w / 2 + Math.cos(a) * rr, y = h * 0.16 + Math.sin(a) * rr * 0.35;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i);
    ctx.fillStyle = tpl.accent;
    ctx.beginPath(); ctx.arc(x, y, w * 0.006, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  /* bottom arch */
  ctx.strokeStyle = hexA(tpl.accent, 0.4);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.95, w * 0.42, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawMinimalDecor(ctx, w, h, tpl, t){
  ctx.save();
  ctx.strokeStyle = 'rgba(20,20,20,.12)';
  ctx.lineWidth = 1.5;
  const off = (t * 6) % 40;
  for (let y = -40 + off; y < h; y += 40){
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  ctx.restore();
}

/* hex + alpha helper */
function hexA(hex, a){
  const h = hex.replace('#', '');
  const n = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

/* ---------- 5. synthesised music bed ----------
   Real audio, generated with oscillators so the export has sound
   without shipping any audio file. Three styles.
   -------------------------------------------------------- */
function startMusic(style, duration, destination){
  if (style === 'none') return { stream: null, stop(){} };
  const AC = window.AudioContext || window.webkitAudioContext;
  const ac = new AC();
  const dest = ac.createMediaStreamDestination();
  const master = ac.createGain();
  master.gain.value = 0.0;
  master.connect(dest);
  master.connect(ac.destination);       // let the user hear it while rendering
  master.gain.linearRampToValueAtTime(style === 'calm' ? 0.16 : 0.22, ac.currentTime + 0.6);

  const now = ac.currentTime + 0.05;
  const notes = { upbeat: [220, 277.18, 329.63, 440], calm: [196, 246.94, 293.66, 392], oriental: [220, 261.63, 293.66, 349.23] };
  const chord = notes[style] || notes.upbeat;
  const bpm = style === 'calm' ? 78 : style === 'oriental' ? 96 : 124;
  const beat = 60 / bpm;

  /* pad chord per bar */
  const bars = Math.ceil(duration / (beat * 4));
  for (let b = 0; b < bars; b++){
    const t0 = now + b * beat * 4;
    chord.forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = style === 'calm' ? 'triangle' : 'sawtooth';
      o.frequency.value = f * (i === 3 ? 2 : 1);
      const filt = ac.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = style === 'calm' ? 900 : 1800;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.06, t0 + 0.4);
      g.gain.linearRampToValueAtTime(0.001, t0 + beat * 4);
      o.connect(filt); filt.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + beat * 4 + 0.1);
    });
  }

  /* percussion */
  if (style !== 'calm'){
    const hits = Math.floor(duration / (beat / 2));
    for (let i = 0; i < hits; i++){
      const t0 = now + i * (beat / 2);
      const strong = i % 4 === 0;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(strong ? 110 : 190, t0);
      o.frequency.exponentialRampToValueAtTime(48, t0 + 0.12);
      g.gain.setValueAtTime(strong ? 0.5 : 0.16, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + 0.2);
    }
  }
  /* oriental: plucked lead every bar */
  if (style === 'oriental'){
    const lead = [440, 523.25, 587.33, 523.25, 440, 392];
    lead.forEach((f, i) => {
      const t0 = now + i * beat;
      if (t0 > now + duration) return;
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = f;
      const filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 2200;
      g.gain.setValueAtTime(0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35);
      o.connect(filt); filt.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + 0.4);
    });
  }

  return {
    stream: dest.stream,
    stop(){
      try { master.gain.linearRampToValueAtTime(0, ac.currentTime + 0.15); } catch (e) {}
      setTimeout(() => { try { ac.close(); } catch (e) {} }, 300);
    }
  };
}

/* ---------- 6. recording ---------- */
function pickMime(){
  const list = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  for (const m of list) if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
  return '';
}

/**
 * recordClip({canvas, duration, audioStream, onProgress}) -> Promise<{blob, mime, ms}>
 * Plays the timeline in real time while MediaRecorder captures canvas + audio.
 */
function recordClip({ canvas, duration, audioStream, onProgress, draw, cfg }){
  return new Promise((resolve, reject) => {
    if (!window.MediaRecorder) return reject(new Error('MediaRecorder unsupported'));
    const fps = 30;
    const stream = canvas.captureStream(fps);
    if (audioStream) audioStream.getAudioTracks().forEach(tr => stream.addTrack(tr));
    const mime = pickMime();
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6_000_000 } : undefined);
    const chunks = [];
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onerror = e => reject(e.error || new Error('recorder error'));
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: mime || 'video/webm' });
      stream.getTracks().forEach(tr => { if (tr.kind === 'video') tr.stop(); });
      resolve({ blob, mime: mime || 'video/webm', ms: Math.round(duration * 1000) });
    };
    const t0 = performance.now();
    rec.start(200);
    function tick(){
      const el = (performance.now() - t0) / 1000;
      const t = Math.min(el, duration);
      draw(cfg, t);
      if (onProgress) onProgress(t / duration);
      if (el < duration) requestAnimationFrame(tick);
      else { try { rec.stop(); } catch (e) { reject(e); } }
    }
    requestAnimationFrame(tick);
  });
}

/* ---------- 7. poster ---------- */
function grabPoster(canvas, cfg, atTime){
  drawFrame(canvas.getContext('2d'), cfg, atTime);
  return new Promise(res => canvas.toBlob(b => res(b), 'image/png', 0.95));
}

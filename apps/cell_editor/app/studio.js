// Reusable Data-Driven Cel Animation Studio
// Loads any project.json + xs.json + sheet.json + audio + tight-cropped WebP cels.
// Supports 24fps 2-frame-hold (2コマ打ち) playback, X-sheet scrubbing, 3D multiplane explode,
// background-matched color grading, diffusion bloom, PNG frame export, and WebM recording.

const $ = id => document.getElementById(id);
const CAN_FILTER = 'filter' in CanvasRenderingContext2D.prototype;
const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);

const EYE_SVG = '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="#a59c8f" stroke-width="1.8"/><circle cx="12" cy="12" r="3.2" fill="#a59c8f"/><line class="sl" x1="4" y1="20" x2="20" y2="4" stroke="#f0675d" stroke-width="2.2" opacity="0"/></svg>';

let PROJ = null;
let X = null;
let SH = null;
let IMG = {};
let OFF = {};
let LAYERS = [];
let LY = {};
let IW = 1672, IH = 941, VW = 1340, VH = 754;
let FPS = 24, DUR = 30;

const S = {
  t: 0,
  playing: false,
  explode: 0,
  bg: 0,
  bgPrev: 0,
  bgT: -1e9,
  caps: true,
  bloom: true,
  yaw: 0,
  pitch: 0,
  vis: {},
  chars: {},    // charId -> { scale, hue, offsetX }
  stamps: []    // { stampId, key, x, y, born }
};

let dirty = true;
let lastFrame = -1;
let audio = null;
let clock = null;
let rafId = null;

// Offscreen buffers for photography pass & recording
const glow = $('glow'), gg = glow.getContext('2d');
const vig = $('vig'), vg = vig.getContext('2d');
const tmp = document.createElement('canvas'), tg2 = tmp.getContext('2d');
const recCanvas = document.createElement('canvas'), recCtx = recCanvas.getContext('2d');
let recorder = null, recChunks = [];

function resolveUrl(baseUrl, rel) {
  return new URL(rel, new URL(baseUrl, window.location.href)).href;
}

function loadImg(src) {
  return new Promise(r => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = () => r(i);
    i.onerror = () => r(null);
    i.src = src;
  });
}

function put(g, k) {
  const im = IMG[k];
  const off = OFF[k];
  if (im && off) g.drawImage(im, off[0], off[1]);
}

function celLabel(charDef, celName) {
  if (!celName) return '';
  if (celName.startsWith('ib_')) return 'In-between';
  const base = celName.split('__')[0];
  let mouth = 'Closed';
  if (celName.includes('__m_open')) mouth = 'Open';
  else if (celName.includes('__m_half')) mouth = 'Half';
  else if (celName.includes('__blink')) mouth = 'Blink';
  else if (celName.includes('__after')) mouth = 'After';
  else if ((charDef.defaultOpenPoses || []).includes(base) && !celName.includes('__')) mouth = 'Open';
  const poseLabel = (charDef.poses && charDef.poses[base]) || base;
  return `${poseLabel} · ${mouth}`;
}

function capAt(t) {
  const lines = (PROJ && PROJ.lines) || [];
  const endAll = (PROJ && PROJ.lineEnd) || DUR;
  for (let i = lines.length - 1; i >= 0; i--) {
    if (t >= lines[i][0]) {
      const end = i < lines.length - 1 ? lines[i + 1][0] : endAll;
      return t < end ? lines[i][1] : '';
    }
  }
  return '';
}

function bgMix(now) {
  const plates = PROJ.plates || [{ filter: { b: 1, s: 1, h: 0 } }];
  const f = ease((now - S.bgT) / 250);
  const P = plates[S.bgPrev]?.filter || { b: 1, s: 1, h: 0 };
  const Q = plates[S.bg]?.filter || { b: 1, s: 1, h: 0 };
  return { f, b: P.b + (Q.b - P.b) * f, s: P.s + (Q.s - P.s) * f, h: P.h + (Q.h - P.h) * f };
}

function buildLayerStack() {
  const stack = $('stack');
  stack.innerHTML = '';
  const defs = [];
  defs.push({ id: 'bg', nm: 'Background Plate', sub: 'Painted empty plate', type: 'bg' });
  if (PROJ.screen && PROJ.screen.enabled) {
    defs.push({ id: 'screen', nm: PROJ.screen.label || 'Screen', sub: PROJ.screen.sublabel || '', type: 'screen' });
  }
  for (const ch of PROJ.characters || []) {
    for (const bp of ch.behindProps || []) {
      defs.push({ id: `prop_${bp.id}`, nm: bp.label || bp.id, sub: '', type: 'behindProp', charId: ch.id, propKey: bp.key });
    }
    defs.push({ id: `char_${ch.id}`, nm: ch.label || ch.id, sub: ch.sublabel || '', type: 'char', charDef: ch });
  }
  if ((PROJ.stamps || []).length) {
    defs.push({ id: 'stamps', nm: 'Added Stamps', sub: 'Props', type: 'stamps' });
  }

  S.vis = {};
  LAYERS = defs.map((def, i) => {
    S.vis[def.id] = 1;
    const d = document.createElement('div'); d.className = 'L';
    const cv = document.createElement('canvas'); cv.width = IW; cv.height = IH; d.appendChild(cv);
    const e = document.createElement('div'); e.className = 'edge'; d.appendChild(e);
    const tg = document.createElement('div'); tg.className = 'tag'; d.appendChild(tg);
    stack.appendChild(d);
    return { ...def, i, d, cv, g: cv.getContext('2d'), e, tg };
  });
  LY = Object.fromEntries(LAYERS.map(L => [L.id, L]));
}

function buildLayerList() {
  const box = $('layers');
  box.innerHTML = '';
  [...LAYERS].reverse().forEach(L => {
    if (L.type === 'stamps' && !S.stamps.length) return;
    const r = document.createElement('div');
    r.className = 'ly' + (S.vis[L.id] ? '' : ' off');
    const sub = L.type === 'stamps' ? `${S.stamps.length} placed` : L.sub;
    r.innerHTML = `<em></em><span class="nm">${L.nm}${sub ? '<small>' + sub + '</small>' : ''}</span><button class="eye" type="button" aria-pressed="${!S.vis[L.id]}">${EYE_SVG}</button>`;
    r.querySelector('.sl').setAttribute('opacity', S.vis[L.id] ? 0 : 1);
    r.querySelector('button').onclick = () => { S.vis[L.id] = S.vis[L.id] ? 0 : 1; buildLayerList(); dirty = true; };
    box.appendChild(r);
  });
}

function buildCharacterControls() {
  const host = $('charControls');
  host.innerHTML = '';
  S.chars = {};
  for (const ch of PROJ.characters || []) {
    S.chars[ch.id] = { scale: 1, hue: 0, offsetX: 0 };
    const sec = document.createElement('div');
    sec.className = 'sec';
    sec.innerHTML = `<h3>${ch.label || ch.id}</h3>`;

    const addSlider = (label, min, max, step, init, fmt, onVal) => {
      const wrap = document.createElement('div'); wrap.className = 'ctl';
      const valSpan = document.createElement('span'); valSpan.className = 'val'; valSpan.textContent = fmt(init);
      const row = document.createElement('div'); row.className = 'row';
      row.innerHTML = `<label>${label}</label>`; row.appendChild(valSpan);
      const inp = document.createElement('input');
      inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = init;
      inp.dataset.char = ch.id; inp.dataset.init = init;
      inp.addEventListener('input', () => {
        const v = +inp.value;
        valSpan.textContent = fmt(v);
        onVal(v);
        dirty = true;
      });
      wrap.appendChild(row); wrap.appendChild(inp); sec.appendChild(wrap);
    };

    addSlider('Scale', 0.7, 1.4, 0.01, 1, v => Math.round(v * 100) + '%', v => { S.chars[ch.id].scale = v; });
    addSlider('Position X', -250, 250, 1, 0, v => (v > 0 ? '+' : '') + Math.round(v), v => { S.chars[ch.id].offsetX = v; });
    if (ch.hueMaskPrefix) {
      addSlider(ch.hueLabel || 'Garment Hue', 0, 360, 1, 0, v => Math.round(v) % 360 + '°', v => { S.chars[ch.id].hue = v; });
    }
    host.appendChild(sec);
  }
}

function buildStamps(assetBaseUrl) {
  const stamps = PROJ.stamps || [];
  const sec = $('stampSec');
  const list = $('stampList');
  list.innerHTML = '';
  sec.hidden = false;

  const ghost = $('ghost');
  stamps.forEach(st => {
    const imgUrl = resolveUrl(assetBaseUrl, `${st.key}.webp`);
    const btn = document.createElement('button');
    btn.className = 'src'; btn.type = 'button';
    btn.innerHTML = `<span class="th" style="background-image:url('${imgUrl}')"></span><span>${st.label}<small>${st.hint || 'Click or drag onto stage'}</small></span>`;

    let dragState = null;
    btn.addEventListener('pointerdown', ev => {
      dragState = { x: ev.clientX, y: ev.clientY, moved: false };
      btn.setPointerCapture(ev.pointerId);
      ghost.style.backgroundImage = `url('${imgUrl}')`;
    });
    btn.addEventListener('pointermove', ev => {
      if (!dragState) return;
      if (Math.hypot(ev.clientX - dragState.x, ev.clientY - dragState.y) > 6) dragState.moved = true;
      if (dragState.moved) {
        ghost.style.display = 'block';
        ghost.style.transform = `translate(${ev.clientX - 48}px, ${ev.clientY - 35}px)`;
      }
    });
    const end = ev => {
      if (!dragState) return;
      ghost.style.display = 'none';
      if (!dragState.moved) {
        const [dx, dy] = st.defaultPos || [IW / 2, IH / 3];
        addStamp(st, dx, dy);
      } else {
        const [x, y, inside] = toImg(ev.clientX, ev.clientY);
        if (inside) addStamp(st, x, y);
      }
      dragState = null;
    };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', () => { ghost.style.display = 'none'; dragState = null; });
    list.appendChild(btn);
  });
}

function addStamp(st, x, y) {
  const max = st.maxCount || 12;
  if (S.stamps.length >= max) S.stamps.shift();
  S.stamps.push({ stampId: st.id, key: st.key, x, y, born: performance.now() });
  syncStamps();
}

function syncStamps() {
  $('stampClear').hidden = !S.stamps.length;
  buildLayerList();
  dirty = true;
}

function toImg(cx, cy) {
  const r = $('vw').getBoundingClientRect();
  return [(cx - r.left) / r.width * IW, (cy - r.top) / r.height * IH, cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom];
}

function setBg(i) {
  if (i === S.bg) return;
  S.bgPrev = S.bg; S.bg = i; S.bgT = performance.now(); dirty = true;
  document.querySelectorAll('#thumbs button').forEach((b, j) => b.setAttribute('aria-pressed', j === i));
}

function draw(now) {
  if (!X || !PROJ) return;
  const fi = Math.min(X.frames.length - 1, Math.max(0, Math.floor(S.t * FPS + 1e-6)));
  const frame = X.frames[fi];
  const scr = frame[0];
  const charCels = frame[1];

  const F = bgMix(now);
  const cf = `brightness(${F.b}) saturate(${F.s}) hue-rotate(${F.h}deg)`;
  const setF = (g, f) => { if (CAN_FILTER) g.filter = f; };
  const e = S.explode;

  // 1. Background plate
  const plates = PROJ.plates || [];
  let g = LY.bg.g;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, IW, IH);
  if (plates[S.bgPrev]) put(g, plates[S.bgPrev].key);
  if ((F.f < 1 || S.bg !== S.bgPrev) && plates[S.bg]) {
    g.globalAlpha = F.f;
    put(g, plates[S.bg].key);
    g.globalAlpha = 1;
  }

  // 2. Screen layer
  if (LY.screen) {
    g = LY.screen.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, IW, IH);
    if (scr) {
      g.globalAlpha = PROJ.screen.alpha ?? 0.9;
      put(g, scr);
      g.globalAlpha = 1;
    }
  }

  // 3. Characters & their props
  const subLabels = {};
  for (const ch of PROJ.characters || []) {
    const cs = S.chars[ch.id] || { scale: 1, hue: 0, offsetX: 0 };
    const [ax, ay] = ch.anchor || [IW / 2, IH];
    const applyT = gc => gc.setTransform(cs.scale, 0, 0, cs.scale, ax - ax * cs.scale + cs.offsetX, ay - ay * cs.scale);

    for (const bp of ch.behindProps || []) {
      const L = LY[`prop_${bp.id}`];
      if (!L) continue;
      L.g.setTransform(1, 0, 0, 1, 0, 0);
      L.g.clearRect(0, 0, IW, IH);
      applyT(L.g);
      setF(L.g, cf);
      put(L.g, bp.key);
      setF(L.g, 'none');
      L.g.setTransform(1, 0, 0, 1, 0, 0);
    }

    const L = LY[`char_${ch.id}`];
    if (!L) continue;
    const celName = charCels[ch.slot];
    subLabels[L.id] = celLabel(ch, celName);

    L.g.setTransform(1, 0, 0, 1, 0, 0);
    L.g.clearRect(0, 0, IW, IH);
    applyT(L.g);
    setF(L.g, cf);
    for (const ap of ch.attachedProps || []) put(L.g, ap);
    if (celName) {
      put(L.g, (ch.celPrefix || 'c_') + celName);
      if (ch.hueMaskPrefix && cs.hue % 360 > 0.5 && IMG[ch.hueMaskPrefix + celName] && CAN_FILTER) {
        setF(L.g, cf + ` hue-rotate(${cs.hue}deg)`);
        put(L.g, ch.hueMaskPrefix + celName);
      }
    }
    setF(L.g, 'none');
    L.g.setTransform(1, 0, 0, 1, 0, 0);
  }

  // 4. Stamps
  if (LY.stamps) {
    g = LY.stamps.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, IW, IH);
    for (const st of S.stamps) {
      const ci = IMG[st.key];
      if (!ci) continue;
      const k = Math.min(1, (now - st.born) / 180);
      const z = 0.85 + 0.15 * k + 0.06 * Math.sin(Math.PI * k);
      g.setTransform(z, 0, 0, z, st.x - st.x * z, st.y - st.y * z);
      g.globalAlpha = k;
      setF(g, cf);
      g.drawImage(ci, st.x - ci.width / 2, st.y - ci.height / 2);
      setF(g, 'none');
      g.globalAlpha = 1;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  // 5. 3D Multiplane explode
  const mid = (LAYERS.length - 1) / 2;
  $('stack').style.transform = `translate(${40 * e}px,${46 * e}px) translateZ(${-260 * e}px) rotateX(${(11 + S.pitch) * e}deg) rotateY(${(-34 + S.yaw) * e}deg) scale(${1 - 0.3 * e})`;
  LAYERS.forEach((L, i) => {
    const on = S.vis[L.id] && (L.type !== 'stamps' || S.stamps.length);
    L.d.style.visibility = S.vis[L.id] ? 'visible' : 'hidden';
    L.d.style.transform = `translateZ(${(i - mid) * 165 * e}px)`;
    L.e.style.opacity = on ? e : 0;
    L.tg.style.opacity = on ? Math.max(0, e * 1.4 - 0.4) : 0;
    L.tg.innerHTML = `${L.nm}<small>${subLabels[L.id] || L.sub}</small>`;
  });

  // 6. Photography (撮影): Bloom + Vignette
  const post = 1 - Math.min(1, e * 3);
  const bl = PROJ.photography?.bloom;
  if (CAN_FILTER && post > 0 && S.bloom && bl?.enabled) {
    tg2.clearRect(0, 0, tmp.width, tmp.height);
    LAYERS.forEach(L => { if (S.vis[L.id]) tg2.drawImage(L.cv, 0, 0, tmp.width, tmp.height); });
    gg.clearRect(0, 0, glow.width, glow.height);
    gg.filter = `blur(${bl.blurPx ?? 5}px) brightness(${bl.brightness ?? 0.85}) contrast(${bl.contrast ?? 1.9})`;
    gg.globalAlpha = bl.alpha ?? 0.2;
    gg.drawImage(tmp, 0, 0);
    gg.filter = 'none';
    gg.globalAlpha = 1;
    glow.style.opacity = 1;
  } else {
    glow.style.opacity = 0;
  }
  $('post').style.opacity = post;

  // 7. Subtitles & timecode
  const cap = $('cap');
  cap.textContent = S.caps ? capAt(S.t) : '';
  cap.style.opacity = post;
  const s = Math.floor(S.t), fz = Math.floor((S.t - s) * FPS);
  $('tc').textContent = `00:${String(s).padStart(2, '0')}:${String(fz).padStart(2, '0')}`;
  $('frameInfo').textContent = `f${String(fi).padStart(3, '0')}/${X.frames.length}`;
  $('hint').style.opacity = e > 0.3 ? 1 : 0;

  drawSheet();

  // If recording, composite flattened frame onto recCanvas
  if (recorder && recorder.state === 'recording') {
    compositeFlat(recCtx, recCanvas.width, recCanvas.height);
  }
}

function compositeFlat(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  LAYERS.forEach(L => { if (S.vis[L.id]) ctx.drawImage(L.cv, 0, 0, w, h); });
  if (S.bloom && glow.style.opacity !== '0') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(glow, 0, 0, w, h);
    ctx.restore();
  }
  if (PROJ.photography?.vignette?.enabled) {
    ctx.drawImage(vig, 0, 0, w, h);
  }
  if (S.caps) {
    const txt = capAt(S.t);
    if (txt) {
      ctx.save();
      ctx.font = `900 ${Math.round(h * 0.048)}px "Zen Kaku Gothic New", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = Math.max(4, h * 0.008);
      ctx.strokeStyle = '#141016';
      ctx.strokeText(txt, w / 2, h - h * 0.045);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(txt, w / 2, h - h * 0.045);
      ctx.restore();
    }
  }
}

// ---- X-Sheet Renderer & Scrubber ----
const sheet = $('sheet'), sg = sheet.getContext('2d');
function drawSheet() {
  if (!SH || !PROJ) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = sheet.clientWidth, H = sheet.clientHeight;
  if (!W || !H) return;
  if (sheet.width !== Math.round(W * dpr)) { sheet.width = Math.round(W * dpr); sheet.height = Math.round(H * dpr); }
  sg.setTransform(dpr, 0, 0, dpr, 0, 0);
  sg.clearRect(0, 0, W, H);

  const chars = PROJ.characters || [];
  const rows = [];
  chars.forEach(c => rows.push({ label: `Voice (${c.id})`, key: c.sheetEnv, kind: 'env', color: c.waveColor || '#8fb7d6' }));
  chars.forEach(c => rows.push({ label: `Mouth (${c.id})`, key: c.sheetMouth, kind: 'mouth' }));
  chars.forEach(c => rows.push({ label: `Cel (${c.id})`, key: c.sheetPose, kind: 'pose' }));

  const firstKey = rows.find(r => SH[r.key])?.key;
  if (!firstKey) return;
  const n = SH[firstKey].length;
  const lw = W < 520 ? 78 : 112, x0 = lw, w = W - lw - 6, rh = (H - 22) / Math.max(1, rows.length);

  sg.font = `${W < 520 ? 10.5 : 12}px "Zen Kaku Gothic New", sans-serif`;
  sg.textBaseline = 'middle';
  rows.forEach((row, r) => {
    const arr = SH[row.key];
    if (!arr) return;
    const y = 6 + r * rh + rh / 2;
    sg.fillStyle = '#9d9488';
    sg.fillText(row.label, 0, y + 1);
    const hh = Math.min(14, rh - 5);
    for (let f = 0; f < n; f++) {
      const x = x0 + (f / n) * w, dw = w / n + 0.4;
      if (row.kind === 'env') {
        const v = arr[f], h = Math.max(1, v * (rh - 4));
        sg.fillStyle = row.color;
        sg.fillRect(x, y - h / 2, dw, h);
      } else if (row.kind === 'mouth') {
        const c = arr[f];
        sg.fillStyle = c === 'o' ? '#f3c77a' : c === 'h' ? '#b07a3c' : c === 'b' ? '#7a6fb0' : '#3a3540';
        sg.fillRect(x, y - hh / 2, dw, hh);
      } else {
        const c = arr[f];
        sg.fillStyle = c === 'i' ? '#9cd0ef' : '#35607e';
        sg.fillRect(x, y - hh / 2, dw, hh);
      }
    }
  });

  // Seconds ruler
  sg.fillStyle = '#6d665d';
  sg.font = '10.5px "JetBrains Mono", monospace';
  sg.textBaseline = 'alphabetic';
  const step = DUR <= 15 ? 2 : (W < 520 ? 10 : 5);
  for (let s = 0; s <= DUR; s += step) {
    const x = x0 + (s / DUR) * w;
    sg.fillRect(x, H - 14, 1, 4);
    sg.fillText(s + 's', Math.min(x + 3, W - 24), H - 3);
  }
  const px = x0 + Math.min(1, S.t / DUR) * w;
  sg.fillStyle = '#f0675d';
  sg.fillRect(px - 1, 2, 2, H - 18);
  sheet._geo = { x0, w };
}

function seekFromSheet(ev) {
  if (!sheet._geo) return;
  const r = sheet.getBoundingClientRect();
  const { x0, w } = sheet._geo;
  const u = (ev.clientX - r.left - x0) / w;
  setTime(Math.max(0, Math.min(DUR - 0.01, u * DUR)));
}
sheet.addEventListener('pointerdown', ev => { sheet.setPointerCapture(ev.pointerId); seekFromSheet(ev); sheet.onpointermove = seekFromSheet; });
sheet.addEventListener('pointerup', () => { sheet.onpointermove = null; });

// ---- Playback ----
function setTime(t) {
  S.t = Math.max(0, Math.min(DUR - 0.01, t));
  if (audio) { try { audio.currentTime = S.t; } catch (_) {} }
  if (clock) clock = { t0: performance.now(), base: S.t };
  dirty = true;
}

function setPlaying(p) {
  S.playing = p;
  $('big').hidden = true;
  $('ppT').textContent = p ? 'Pause' : 'Play';
  $('ppI').innerHTML = p
    ? '<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/>'
    : '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>';
  if (p) {
    if (S.t >= DUR - 0.05) setTime(0);
    if (audio) {
      try { audio.currentTime = S.t; } catch (_) {}
      audio.play().then(() => { clock = null; }).catch(() => { clock = { t0: performance.now(), base: S.t }; });
    } else {
      clock = { t0: performance.now(), base: S.t };
    }
  } else {
    if (audio) audio.pause();
    clock = null;
  }
}

$('pp').onclick = () => setPlaying(!S.playing);
$('big').onclick = () => setPlaying(true);
$('stepBack').onclick = () => { setPlaying(false); setTime(S.t - 2 / FPS); };
$('stepFwd').onclick = () => { setPlaying(false); setTime(S.t + 2 / FPS); };
$('capOn').onchange = e => { S.caps = e.target.checked; dirty = true; };
$('bloomOn').onchange = e => { S.bloom = e.target.checked; dirty = true; };
$('explode').addEventListener('input', e => {
  S.explode = +e.target.value;
  $('v_explode').textContent = S.explode.toFixed(2);
  dirty = true;
});
$('stampClear').onclick = () => { S.stamps = []; syncStamps(); };
$('reset').onclick = () => {
  $('explode').value = 0; S.explode = 0; $('v_explode').textContent = '0.00';
  S.yaw = 0; S.pitch = 0; S.stamps = [];
  LAYERS.forEach(L => { S.vis[L.id] = 1; });
  document.querySelectorAll('#charControls input[type="range"]').forEach(inp => {
    inp.value = inp.dataset.init;
    inp.dispatchEvent(new Event('input'));
  });
  setBg(0); S.bgPrev = 0;
  syncStamps();
};

document.addEventListener('keydown', e => {
  if (/INPUT|BUTTON|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.code === 'Space') { e.preventDefault(); setPlaying(!S.playing); }
  else if (e.code === 'ArrowRight') { e.preventDefault(); setPlaying(false); setTime(S.t + 2 / FPS); }
  else if (e.code === 'ArrowLeft') { e.preventDefault(); setPlaying(false); setTime(S.t - 2 / FPS); }
});

// Stage drag: move stamps (flat) or orbit 3D stack (exploded)
{
  let drag = null;
  const vw = $('vw');
  vw.addEventListener('pointerdown', ev => {
    if (ev.target.closest('#big')) return;
    const [x, y] = toImg(ev.clientX, ev.clientY);
    if (S.explode < 0.15 && S.vis.stamps) {
      for (let i = S.stamps.length - 1; i >= 0; i--) {
        const st = S.stamps[i], ci = IMG[st.key];
        if (ci && Math.abs(x - st.x) < ci.width / 2 && Math.abs(y - st.y) < ci.height / 2) {
          drag = { st, dx: x - st.x, dy: y - st.y }; break;
        }
      }
    }
    if (!drag && S.explode >= 0.15) drag = { orbit: true, x: ev.clientX, y: ev.clientY, yaw: S.yaw, pitch: S.pitch };
    if (drag) { vw.setPointerCapture(ev.pointerId); vw.style.cursor = 'grabbing'; }
  });
  vw.addEventListener('pointermove', ev => {
    if (!drag) return;
    if (drag.st) {
      const [x, y] = toImg(ev.clientX, ev.clientY);
      drag.st.x = Math.max(0, Math.min(IW, x - drag.dx));
      drag.st.y = Math.max(0, Math.min(IH, y - drag.dy));
    } else {
      S.yaw = Math.max(-60, Math.min(60, drag.yaw + (ev.clientX - drag.x) * 0.25));
      S.pitch = Math.max(-20, Math.min(25, drag.pitch - (ev.clientY - drag.y) * 0.15));
    }
    dirty = true;
  });
  const up = () => { drag = null; vw.style.cursor = ''; };
  vw.addEventListener('pointerup', up);
  vw.addEventListener('pointercancel', up);
}

// ---- Export PNG & Record WebM ----
$('snapBtn').onclick = () => {
  const c = document.createElement('canvas'); c.width = IW; c.height = IH;
  compositeFlat(c.getContext('2d'), IW, IH);
  const a = document.createElement('a');
  a.download = `${PROJ?.id || 'cel'}_f${String(Math.floor(S.t * FPS)).padStart(3, '0')}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
};

$('recBtn').onclick = () => {
  const btn = $('recBtn');
  if (recorder && recorder.state === 'recording') {
    recorder.stop();
    btn.classList.remove('recording');
    btn.textContent = 'Record WebM';
    return;
  }
  recCanvas.width = VW; recCanvas.height = VH;
  const stream = recCanvas.captureStream(FPS);
  recChunks = [];
  recorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
  recorder.ondataavailable = e => { if (e.data.size) recChunks.push(e.data); };
  recorder.onstop = () => {
    const blob = new Blob(recChunks, { type: 'video/webm' });
    const a = document.createElement('a');
    a.download = `${PROJ?.id || 'cel'}_capture.webm`;
    a.href = URL.createObjectURL(blob);
    a.click();
  };
  recorder.start();
  btn.classList.add('recording');
  btn.textContent = 'Stop Rec';
  setTime(0);
  setPlaying(true);
};

function fit() {
  const k = $('vw').clientWidth / VW;
  const inn = $('in');
  inn.style.width = VW + 'px';
  inn.style.height = VH + 'px';
  inn.style.transform = `scale(${k})`;
  inn.style.setProperty('--tk', Math.max(1, 0.5 / k).toFixed(3));
  inn.style.setProperty('--tg', Math.max(1, 0.72 / k).toFixed(3));
  dirty = true;
}
new ResizeObserver(fit).observe($('vw'));

function loop(now) {
  if (S.playing) {
    S.t = clock ? clock.base + (now - clock.t0) / 1000 : (audio ? audio.currentTime : S.t);
    if (S.t >= DUR - 0.01) {
      S.t = DUR - 0.01;
      setPlaying(false);
      if (recorder && recorder.state === 'recording') {
        recorder.stop();
        $('recBtn').classList.remove('recording');
        $('recBtn').textContent = 'Record WebM';
      }
    }
  }
  const fi = Math.floor(S.t * FPS);
  const anim = now - S.bgT < 300 || S.stamps.some(c => now - c.born < 200);
  if (dirty || anim || fi !== lastFrame || S.playing) {
    draw(now);
    dirty = false;
    lastFrame = fi;
  }
  rafId = requestAnimationFrame(loop);
}

async function loadProject(projectJsonPath) {
  setPlaying(false);
  $('load').style.display = 'grid';
  $('loadMsg').textContent = 'Loading project manifest…';
  $('bar').style.width = '5%';

  const projUrl = new URL(projectJsonPath, window.location.href).href;
  PROJ = await (await fetch(projUrl)).json();

  IW = PROJ.canvas?.width || 1672;
  IH = PROJ.canvas?.height || 941;
  VW = PROJ.canvas?.viewportWidth || 1340;
  VH = PROJ.canvas?.viewportHeight || 754;

  // Size photography canvases
  glow.width = tmp.width = Math.round(IW / 2);
  glow.height = tmp.height = Math.round(IH / 2);
  vig.width = VW; vig.height = VH;
  vg.clearRect(0, 0, VW, VH);
  if (PROJ.photography?.vignette?.enabled) {
    const v = PROJ.photography.vignette;
    const gr = vg.createRadialGradient(VW / 2, VH / 2, VH * (v.innerRatio ?? 0.45), VW / 2, VH / 2, VH * (v.outerRatio ?? 0.95));
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, v.color || 'rgba(20,8,0,0.3)');
    vg.fillStyle = gr;
    vg.fillRect(0, 0, VW, VH);
  }

  $('projTitle').textContent = PROJ.title || 'Cel Animation Studio';
  $('projSub').textContent = PROJ.subtitle || '';
  $('credits').textContent = PROJ.credits || '';

  const xsUrl = resolveUrl(projUrl, PROJ.xsheetUrl);
  const shUrl = resolveUrl(projUrl, PROJ.sheetUrl);
  const assetBaseUrl = resolveUrl(projUrl, PROJ.assetBase);

  X = await (await fetch(xsUrl)).json();
  SH = await (await fetch(shUrl)).json();
  OFF = X.img; FPS = X.fps || 24; DUR = X.dur || (X.frames.length / FPS);

  if (PROJ.audioUrl) {
    audio = new Audio(resolveUrl(projUrl, PROJ.audioUrl));
    audio.preload = 'auto';
    audio.addEventListener('ended', () => { S.t = DUR - 0.01; setPlaying(false); dirty = true; });
  } else {
    audio = null;
  }

  IMG = {};
  const keys = Object.keys(OFF);
  let done = 0;
  $('loadMsg').textContent = `Loading ${keys.length} cels…`;
  await Promise.all(keys.map(k =>
    loadImg(resolveUrl(assetBaseUrl, `${k}.webp`)).then(im => {
      IMG[k] = im;
      $('bar').style.width = `${Math.round((++done / keys.length) * 100)}%`;
    })
  ));

  buildLayerStack();
  buildCharacterControls();

  // Plates UI
  const plates = PROJ.plates || [];
  $('bgSec').hidden = !plates.length;
  $('thumbs').innerHTML = plates.map((p, i) =>
    `<button type="button" aria-pressed="${i === 0}" style="background-image:url('${resolveUrl(assetBaseUrl, p.key + '.webp')}')"><span>${p.name}</span></button>`
  ).join('');
  document.querySelectorAll('#thumbs button').forEach((b, i) => { b.onclick = () => setBg(i); });

  buildStamps(assetBaseUrl);
  buildLayerList();
  S.bg = 0; S.bgPrev = 0; S.stamps = []; S.t = Math.min(0.5, DUR * 0.1);
  fit();
  $('load').style.display = 'none';
  $('big').hidden = false;
  dirty = true;
  if (!rafId) rafId = requestAnimationFrame(loop);
}

$('projLoad').onclick = () => loadProject($('projPath').value.trim());

const params = new URLSearchParams(window.location.search);
const initialProj = params.get('project') || '../projects/manzai/project.json';
$('projPath').value = initialProj;
loadProject(initialProj).catch(err => {
  $('loadMsg').textContent = 'Failed to load project: ' + err.message;
});

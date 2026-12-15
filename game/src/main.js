// Senja di Dermaga: Spot the Difference — game logic and UI.
// Two panels of the same procedural pier scene; the right one carries
// programmed mutations. Find them all before the clock runs out: fast
// finds build a streak, wrong taps cost time, hints cost score.
// Levels are seeded (endless), progress + stars persist in localStorage,
// and a daily level uses the date as its seed so everyone plays the same
// pier that day. Zoom, high contrast and big tap targets included.

import { generateScene, chooseDifferences, mutatedObject, THEMES, MUTATION_LABEL } from './scene.js';
import { drawPanel } from './render.js';
import { sfx, setMuted, muted } from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('board'), ctx = canvas.getContext('2d');
const PANEL_W = 620, PANEL_H = 560, GAP = 24;
let view = { scale: 1, ox: 0, oy: 0 }; // zoom/pan in board space

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('spot-' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('spot-' + k, JSON.stringify(v)); } catch {} },
};

const LEVELS = [
  { name: 'Dermaga Pagi', theme: 'dermaga', diffs: 5, time: 150 },
  { name: 'Pasar Baru Buka', theme: 'pasar', diffs: 6, time: 150 },
  { name: 'Kunang Pertama', theme: 'hutan', diffs: 7, time: 160 },
  { name: 'Kapal Masuk', theme: 'fajar', diffs: 7, time: 160 },
  { name: 'Warung Senja', theme: 'dermaga', diffs: 8, time: 170 },
  { name: 'Bianglala', theme: 'pasar', diffs: 8, time: 170 },
  { name: 'Burung Hantu', theme: 'hutan', diffs: 9, time: 180 },
  { name: 'Derek Ganda', theme: 'fajar', diffs: 9, time: 180 },
  { name: 'Lampu Pelabuhan', theme: 'dermaga', diffs: 10, time: 190 },
  { name: 'Puncak Pasar Malam', theme: 'pasar', diffs: 10, time: 190 },
  { name: 'Jantung Hutan', theme: 'hutan', diffs: 11, time: 200 },
  { name: 'Malam di Dermaga', theme: 'dermaga', diffs: 12, time: 210 },
];
const MODES = { gallery: '🖼️ Gallery', daily: '📅 Harian', blitz: '⚡ Blitz', mirror: '🪞 Mirror' };

let G = null; // current game state
let raf = 0, lastTs = 0;

function dailySeed() {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

function startLevel(levelIdx, seedOverride, label, mode = 'gallery', carry = null) {
  const cfg = LEVELS[Math.min(levelIdx, LEVELS.length - 1)];
  const theme = mode === 'daily' ? THEMES[dailySeed() % 4].id : cfg.theme;
  const seed = seedOverride ?? (1000 + levelIdx * 137 + Math.floor(Math.random() * 50000));
  const scene = generateScene(seed, theme);
  const diffCount = mode === 'blitz' ? 5 : cfg.diffs;
  const diffs = chooseDifferences(scene, diffCount, seed);
  const mutated = new Map(diffs.map((d) => [d.obj, mutatedObject(d)]));
  const themeName = THEMES.find((x) => x.id === theme).name;
  G = {
    levelIdx, mode, theme, label: label || `${cfg.name} · ${themeName}`, seed, scene, diffs, mutated,
    found: 0, score: carry?.score || 0, streak: carry?.streak || 0, bestStreak: carry?.bestStreak || 0,
    mistakes: carry?.mistakes || 0, chain: carry?.chain || 1, totalFound: carry?.totalFound || 0,
    hints: mode === 'blitz' ? 1 : 3, hintUsed: 0, hintMark: null,
    timeLeft: carry?.timeLeft ?? (mode === 'blitz' ? 60 : cfg.time),
    timeTotal: mode === 'blitz' ? 60 : cfg.time,
    state: 'playing', ripples: [], floaters: [], shake: 0, startedAt: performance.now(),
  };
  view = { scale: 1, ox: 0, oy: 0 };
  $('overlay').classList.add('hidden');
  updateHud();
}

function starsFor(g) {
  if (g.mistakes === 0 && g.hintUsed === 0) return 3;
  if (g.mistakes <= 3 && g.hintUsed <= 1) return 2;
  return 1;
}

function endLevel(won) {
  if (won && G.mode === 'blitz') { // chain: next scene, +20s, combo carries
    const carry = { score: G.score + 150, streak: G.streak, bestStreak: G.bestStreak, mistakes: G.mistakes,
      chain: G.chain + 1, totalFound: G.totalFound + G.found, timeLeft: Math.min(75, G.timeLeft + 20) };
    sfx.win();
    startLevel((G.levelIdx + 1) % LEVELS.length, undefined, `⚡ Blitz rantai ${carry.chain}`, 'blitz', carry);
    G.floaters.push({ x: 632, y: 60, text: `Rantai ${carry.chain} · +20 dtk`, t: 0 });
    updateHud(); renderLevelButtons();
    return;
  }
  G.state = won ? 'won' : 'lost';
  if (won) {
    G.score += Math.round(G.timeLeft) * 5;
    G.stars = starsFor(G);
    const prog = store.get('progress', {});
    const key = 'L' + G.levelIdx;
    prog[key] = { stars: Math.max(prog[key]?.stars || 0, G.stars), score: Math.max(prog[key]?.score || 0, G.score) };
    store.set('progress', prog);
    store.set('unlocked', Math.max(store.get('unlocked', 0), Math.min(G.levelIdx + 1, LEVELS.length - 1)));
    const stamps = store.get('stamps', {});
    stamps[G.theme] = (stamps[G.theme] || 0) + 1;
    store.set('stamps', stamps);
    G.newStamp = THEMES.find((x) => x.id === G.theme);
    sfx.win();
  } else sfx.lose();
  const bestKey = 'best-' + G.mode;
  G.best = Math.max(store.get(bestKey, 0), G.score);
  store.set(bestKey, G.best);
  updateHud();
  showOverlay(won);
  renderLevelButtons();
}

function showOverlay(won) {
  const el = $('overlay');
  const missed = G.diffs.filter((d) => !d.found).length;
  el.innerHTML = `
    <div class="card">
      <h2>${won ? 'Semua ketemu! 🎉' : 'Waktu habis ⏰'}</h2>
      ${won ? `<div class="stars">${'★'.repeat(G.stars)}${'☆'.repeat(3 - G.stars)}</div>` : `<p>Masih ${missed} perbedaan tersembunyi. Coba lagi, matamu pasti bisa.</p>`}
      <p class="big-score">${G.score.toLocaleString('id-ID')} poin</p>
      <p class="sub">${MODES[G.mode]} · ${G.label} · streak terbaik ×${G.bestStreak} · salah ${G.mistakes} · hint ${G.hintUsed}${G.mode === 'blitz' ? ` · rantai ${G.chain} · ketemu ${G.totalFound + G.found}` : ''}</p>
      ${won && G.newStamp ? `<p class="sub">Stempel terkumpul: ${G.newStamp.stamp} ${G.newStamp.name} — koleksi ${THEMES.map((x) => store.get('stamps', {})[x.id] ? x.stamp : '▢').join(' ')}</p>` : ''}
      <p class="sub">🏆 Skor terbaik ${MODES[G.mode]}: ${G.best.toLocaleString('id-ID')}</p>
      <div class="row">
        <button id="ov-retry">Ulangi</button>
        ${won && G.levelIdx < LEVELS.length - 1 ? '<button id="ov-next" class="primary">Level berikutnya →</button>' : ''}
        <button id="ov-share">Bagikan skor</button>
      </div>
    </div>`;
  el.classList.remove('hidden');
  $('ov-retry').onclick = () => startLevel(G.levelIdx, G.mode === 'blitz' ? undefined : G.seed, G.label, G.mode);
  const next = $('ov-next'); if (next) next.onclick = () => startLevel(G.levelIdx + 1, undefined, undefined, G.mode === 'mirror' ? 'mirror' : 'gallery');
  $('ov-share').onclick = async (e) => {
    const text = `Senja di Dermaga: Spot the Difference — ${G.label}: ${G.score} poin, ${'★'.repeat(G.stars || 0)}`;
    try { await navigator.clipboard.writeText(text); e.target.textContent = 'Tersalin ✓'; } catch { e.target.textContent = text; }
  };
}

function syncState() {
  // Machine-readable state for automated playtests (invisible in the UI).
  let el = document.getElementById('spot-state');
  if (!el) { el = document.createElement('script'); el.type = 'application/json'; el.id = 'spot-state'; document.body.appendChild(el); }
  el.textContent = JSON.stringify({
    state: G.state, mode: G.mode, theme: G.theme, chain: G.chain, found: G.found, total: G.diffs.length, score: G.score,
    mistakes: G.mistakes, hints: G.hints, timeLeft: Math.round(G.timeLeft),
    diffs: G.diffs.map((d) => ({ x: Math.round(d.x), y: Math.round(d.y), r: d.r, kind: d.obj.kind, mutation: d.mutation, found: d.found })),
  });
}

function updateHud() {
  if (!G) return;
  syncState();
  $('hud-level').textContent = `${MODES[G.mode]} · ${G.label}`;
  const stamps = store.get('stamps', {});
  $('hud-stamps').textContent = THEMES.map((x) => stamps[x.id] ? x.stamp : '▢').join('');
  $('hud-best').textContent = Math.max(store.get('best-' + G.mode, 0), G.score).toLocaleString('id-ID');
  $('btn-pause').textContent = G.state === 'paused' ? '▶️ Lanjut' : '⏸️ Jeda';
  $('hud-found').textContent = `${G.found}/${G.diffs.length}`;
  $('hud-score').textContent = G.score.toLocaleString('id-ID');
  $('hud-streak').textContent = G.streak > 1 ? `🔥×${G.streak}` : '';
  $('hud-hints').textContent = '💡'.repeat(G.hints) || '—';
  const t = Math.max(0, Math.ceil(G.timeLeft));
  $('hud-time').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  $('hud-time').classList.toggle('danger', G.timeLeft <= 20 && G.state === 'playing');
  $('timebar').style.width = `${Math.max(0, (G.timeLeft / G.timeTotal) * 100)}%`;
}

// Board coordinates: two panels side by side, GAP between, total 1264x560.
function panelAt(bx, by) {
  if (by < 0 || by > PANEL_H) return null;
  if (bx >= 0 && bx <= PANEL_W) return { side: 0, x: bx, y: by };
  if (bx >= PANEL_W + GAP && bx <= PANEL_W * 2 + GAP) {
    const x = bx - PANEL_W - GAP;
    return { side: 1, x: G?.mode === 'mirror' ? PANEL_W - x : x, y: by };
  }
  return null;
}

function tap(bx, by) {
  if (!G || G.state !== 'playing') return 'idle';
  const p = panelAt(bx, by);
  if (!p) return 'outside';
  // Generous tap radius (thumb-friendly), tighter on later levels.
  const slack = Math.max(14, 30 - G.levelIdx * 3);
  const hit = G.diffs.find((d) => !d.found && Math.hypot(d.x - p.x, d.y - p.y) <= d.r + slack);
  if (hit) {
    hit.found = true; G.found++; G.streak++;
    G.bestStreak = Math.max(G.bestStreak, G.streak);
    const combo = G.mode === 'blitz' ? Math.min(4, 1 + Math.floor(G.streak / 3)) : 1;
    const gained = (100 + (G.streak - 1) * 25) * combo;
    G.score += gained;
    if (G.mode === 'blitz') G.timeLeft = Math.min(75, G.timeLeft + 2);
    sfx.found(G.streak);
    G.ripples.push({ x: hit.x, y: hit.y, side: p.side, t: 0, good: true });
    G.floaters.push({ x: bx, y: by - 14, text: `+${gained} · ${MUTATION_LABEL[hit.mutation] || ''}`, t: 0 });
    if (G.hintMark && G.hintMark.obj === hit.obj) G.hintMark = null;
    updateHud();
    if (G.found >= G.diffs.length) endLevel(true);
    return 'found';
  }
  // Wrong tap: -5 seconds, streak reset, red ripple + shake.
  G.mistakes++; G.streak = 0; G.timeLeft -= 5; G.shake = 6;
  sfx.wrong();
  G.ripples.push({ x: p.x, y: p.y, side: p.side, t: 0, good: false });
  G.floaters.push({ x: bx, y: by - 14, text: '−5 dtk', t: 0, bad: true });
  updateHud();
  if (G.timeLeft <= 0) { G.timeLeft = 0; endLevel(false); }
  return 'wrong';
}

function useHint() {
  if (!G || G.state !== 'playing' || G.hints <= 0) return;
  const left = G.diffs.filter((d) => !d.found);
  if (!left.length) return;
  G.hints--; G.hintUsed++; G.score = Math.max(0, G.score - 50);
  G.hintMark = left[Math.floor(Math.random() * left.length)];
  sfx.hint();
  updateHud();
}

function draw(ts) {
  const t = ts / 1000;
  const W = canvas.width, H = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#171233'; ctx.fillRect(0, 0, W, H);
  if (!G) return;
  const boardW = PANEL_W * 2 + GAP;
  const base = Math.min(W / boardW, H / PANEL_H);
  const scale = base * view.scale;
  const ox = (W - boardW * scale) / 2 + view.ox + (G.shake ? (Math.random() - 0.5) * G.shake : 0);
  const oy = (H - PANEL_H * scale) / 2 + view.oy;
  const contrast = document.body.classList.contains('contrast');
  for (const side of [0, 1]) {
    ctx.save();
    ctx.translate(ox + side * (PANEL_W + GAP) * scale, oy);
    ctx.scale(scale, scale);
    if (side === 1 && G.mode === 'mirror') { ctx.translate(PANEL_W, 0); ctx.scale(-1, 1); }
    ctx.beginPath(); ctx.rect(0, 0, PANEL_W, PANEL_H); ctx.clip();
    drawPanel(ctx, G.scene, side === 1 ? G.mutated : new Map(), t, contrast);
    // Found markers on both panels
    for (const d of G.diffs) {
      if (!d.found) continue;
      ctx.strokeStyle = '#2ecc71'; ctx.lineWidth = 4;
      ctx.shadowColor = 'rgba(46,204,113,0.8)'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r + 6, 0, 7); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#2ecc71';
      ctx.beginPath(); ctx.arc(d.x + d.r + 2, d.y - d.r - 2, 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('✓', d.x + d.r + 2, d.y - d.r - 1);
    }
    // Hint pulse
    if (G.hintMark && !G.hintMark.found) {
      const pulse = 1 + Math.sin(t * 5) * 0.12;
      ctx.strokeStyle = 'rgba(255,215,110,0.95)'; ctx.lineWidth = 3.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(G.hintMark.x, G.hintMark.y, (G.hintMark.r + 16) * pulse, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
    }
    // Ripples
    for (const r of G.ripples) {
      if (r.side !== side) continue;
      ctx.strokeStyle = r.good ? `rgba(46,204,113,${1 - r.t})` : `rgba(231,76,60,${1 - r.t})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(r.x, r.y, 12 + r.t * 46, 0, 7); ctx.stroke();
      if (!r.good) {
        ctx.beginPath();
        ctx.moveTo(r.x - 9, r.y - 9); ctx.lineTo(r.x + 9, r.y + 9);
        ctx.moveTo(r.x + 9, r.y - 9); ctx.lineTo(r.x - 9, r.y + 9);
        ctx.stroke();
      }
    }
    ctx.restore();
    // Panel frame + label
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
    ctx.strokeRect(ox + side * (PANEL_W + GAP) * scale, oy, PANEL_W * scale, PANEL_H * scale);
  }
  if (loupe.on && loupe.pos && G.state === 'playing') drawLoupe(ctx, ox, oy, scale, t, contrast);
  if (G.state === 'paused') {
    ctx.fillStyle = 'rgba(10,6,30,0.62)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 44px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('⏸️ Jeda', W / 2, H / 2);
    ctx.font = '19px system-ui'; ctx.fillStyle = '#f5eedd';
    ctx.fillText('Tekan ▶️ Lanjut untuk meneruskan', W / 2, H / 2 + 38);
  }
  // Floaters in board space
  ctx.font = 'bold 21px system-ui'; ctx.textAlign = 'center';
  for (const f of G.floaters) {
    ctx.fillStyle = f.bad ? `rgba(255,120,110,${1 - f.t})` : `rgba(140,255,180,${1 - f.t})`;
    ctx.fillText(f.text, ox + f.x * scale, oy + (f.y - f.t * 42) * scale);
  }
  G._transform = { scale, ox, oy };
}

const loupe = { on: false, pos: null };
function drawLoupe(c, ox, oy, scale, t, contrast) {
  const { bx, by } = loupe.pos;
  const p = panelAt(bx, by); if (!p) return;
  const R = 92, Z = 2.3;
  const cx = ox + bx * scale, cy = oy + by * scale - R - 26;
  c.save();
  c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
  c.fillStyle = '#171233'; c.fillRect(cx - R, cy - R, R * 2, R * 2);
  c.translate(cx, cy); c.scale(scale * Z, scale * Z); c.translate(-p.x, -p.y);
  if (p.side === 1 && G.mode === 'mirror') { c.translate(PANEL_W, 0); c.scale(-1, 1); c.translate(-(PANEL_W - 2 * p.x), 0); }
  drawPanel(c, G.scene, p.side === 1 ? G.mutated : new Map(), t, contrast);
  for (const d of G.diffs) if (d.found) {
    c.strokeStyle = '#2ecc71'; c.lineWidth = 3;
    c.beginPath(); c.arc(d.x, d.y, d.r + 6, 0, 7); c.stroke();
  }
  c.restore();
  c.strokeStyle = '#ffd76e'; c.lineWidth = 4;
  c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(255,215,110,0.8)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(cx, cy + R); c.lineTo(ox + bx * scale, oy + by * scale); c.stroke();
  c.fillStyle = '#ffd76e'; c.font = 'bold 15px system-ui'; c.textAlign = 'center';
  c.fillText('🔍 ×2,3', cx, cy - R - 8);
}

function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0);
  lastTs = ts;
  if (G && G.state === 'playing') {
    G.timeLeft -= dt;
    if (G.timeLeft <= 0) { G.timeLeft = 0; updateHud(); endLevel(false); }
    else if (Math.floor(G.timeLeft * 4) !== Math.floor((G.timeLeft + dt) * 4)) updateHud();
  }
  if (G) {
    G.ripples = G.ripples.filter((r) => (r.t += dt * 1.8) < 1);
    G.floaters = G.floaters.filter((f) => (f.t += dt * 1.1) < 1);
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 22);
  }
  draw(ts);
  raf = requestAnimationFrame(loop);
}

function resize() {
  const wrap = $('stage');
  const w = wrap.clientWidth, h = Math.max(320, Math.min(w * 0.52, window.innerHeight * 0.72));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
}

// Pointer: tap = find; drag while zoomed = pan; wheel/pinch = zoom.
const pointers = new Map();
let downAt = null, pinchDist = 0;
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  downAt = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (loupe.on && G?._transform) {
    const rect = canvas.getBoundingClientRect();
    const cx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const cy = (e.clientY - rect.top) * (canvas.height / rect.height);
    loupe.pos = { bx: (cx - G._transform.ox) / G._transform.scale, by: (cy - G._transform.oy) / G._transform.scale };
  }
  if (!pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchDist) view.scale = Math.min(3, Math.max(1, view.scale * (d / pinchDist)));
    pinchDist = d;
    if (downAt) downAt.moved = true;
  } else if (downAt && view.scale > 1) {
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    if (Math.abs(e.clientX - downAt.x) + Math.abs(e.clientY - downAt.y) > 9) downAt.moved = true;
    if (downAt.moved) { view.ox += dx * (canvas.width / canvas.clientWidth); view.oy += dy * (canvas.width / canvas.clientWidth); }
  }
});
canvas.addEventListener('pointerup', (e) => {
  pointers.delete(e.pointerId);
  if (!downAt || downAt.moved || performance.now() - downAt.t > 600) { downAt = null; return; }
  downAt = null;
  const rect = canvas.getBoundingClientRect();
  const cx = (e.clientX - rect.left) * (canvas.width / rect.width);
  const cy = (e.clientY - rect.top) * (canvas.height / rect.height);
  const tr = G?._transform; if (!tr) return;
  tap((cx - tr.ox) / tr.scale, (cy - tr.oy) / tr.scale);
});
canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); downAt = null; });
canvas.addEventListener('pointerleave', () => { loupe.pos = null; });
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  view.scale = Math.min(3, Math.max(1, view.scale * (e.deltaY < 0 ? 1.14 : 0.88)));
  if (view.scale === 1) { view.ox = 0; view.oy = 0; }
}, { passive: false });

function renderLevelButtons() {
  const unlocked = store.get('unlocked', 0);
  const prog = store.get('progress', {});
  $('levels').innerHTML = LEVELS.map((l, i) => {
    const stars = prog['L' + i]?.stars || 0;
    const locked = i > unlocked;
    return `<button class="level ${G && G.levelIdx === i ? 'active' : ''}" data-level="${i}" ${locked ? 'disabled' : ''}>
      ${locked ? '🔒' : i + 1}. ${THEMES.find((x) => x.id === l.theme).stamp} ${l.name}<small>${l.diffs} beda · ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</small></button>`;
  }).join('');
  document.querySelectorAll('[data-level]').forEach((b) => {
    b.onclick = () => { startLevel(Number(b.dataset.level), undefined, undefined, G?.mode === 'mirror' ? 'mirror' : 'gallery'); renderLevelButtons(); };
  });
}

$('btn-hint').onclick = useHint;
$('btn-zoom').onclick = () => {
  view.scale = view.scale >= 2.4 ? 1 : view.scale + 0.7;
  if (view.scale === 1) { view.ox = 0; view.oy = 0; }
};
$('btn-contrast').onclick = () => document.body.classList.toggle('contrast');
$('btn-sound').onclick = (e) => { setMuted(!muted); e.target.textContent = muted ? '🔇 Suara mati' : '🔊 Suara nyala'; };
$('btn-daily').onclick = () => { startLevel(2, dailySeed(), 'Level Harian', 'daily'); renderLevelButtons(); };
$('btn-blitz').onclick = () => { startLevel(0, undefined, '⚡ Blitz rantai 1', 'blitz'); renderLevelButtons(); };
$('btn-mirror').onclick = () => { startLevel(G.levelIdx, G.seed, G.label, G.mode === 'mirror' ? 'gallery' : 'mirror'); renderLevelButtons(); };
$('btn-loupe').onclick = (e) => { loupe.on = !loupe.on; e.target.textContent = loupe.on ? '🔍 Loupe nyala' : '🔍 Loupe'; };
$('btn-pause').onclick = () => {
  if (!G) return;
  if (G.state === 'playing') G.state = 'paused';
  else if (G.state === 'paused') G.state = 'playing';
  updateHud();
};
$('btn-restart').onclick = () => startLevel(G.levelIdx, G.mode === 'blitz' ? undefined : G.seed, G.label, G.mode);
window.addEventListener('resize', resize);

// Screenshot / playtest hooks: ?shot=play|found|win|daily&seed=N
const params = new URLSearchParams(location.search);
resize();
const seedParam = params.get('seed') ? Number(params.get('seed')) : undefined;

const modeParam = ['blitz', 'mirror', 'daily'].includes(params.get('mode')) ? params.get('mode') : 'gallery';
startLevel(params.get('level') ? Number(params.get('level')) : 0, seedParam, undefined, modeParam);
renderLevelButtons();
const shot = params.get('shot');
if (shot === 'found' || shot === 'win') {
  const n = shot === 'win' ? G.diffs.length : Math.ceil(G.diffs.length / 2);
  G.diffs.slice(0, n).forEach((d, i) => tap(d.x, d.y));
  if (shot === 'found') { G.hintMark = G.diffs.find((d) => !d.found); }
}
if (shot === 'daily') startLevel(2, dailySeed(), 'Level Harian', 'daily');
if (params.get('loupe')) { loupe.on = true; loupe.pos = { bx: 300, by: 435 }; }
raf = requestAnimationFrame(loop);

// Exposed for automated playtests (not used by the UI).
window.spotGame = document.spotGame = {
  state: () => G && ({ state: G.state, found: G.found, total: G.diffs.length, score: G.score, mistakes: G.mistakes, timeLeft: G.timeLeft, hints: G.hints }),
  diffs: () => G.diffs.map((d) => ({ x: d.x, y: d.y, r: d.r, kind: d.obj.kind, mutation: d.mutation, found: d.found })),
  tap, useHint, startLevel, levels: LEVELS,
};

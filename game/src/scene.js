// Senja di Dermaga — procedural scene generator, four themes.
// Every level is drawn from a seed: dermaga senja (sunset pier), pasar
// malam (night market), hutan kunang-kunang (firefly forest) and
// pelabuhan fajar (dawn harbour). Each theme has its own palette, object
// mix and silhouette, placed by a seeded RNG, so levels never run out and
// no image assets are needed. A level's differences are programmed
// mutations of named objects (vanish, recolour, move, flip, recount,
// retext, go dark); the right panel renders the mutated variant.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const THEMES = [
  { id: 'dermaga', name: 'Dermaga Senja', stamp: '🌅' },
  { id: 'pasar', name: 'Pasar Malam', stamp: '🎡' },
  { id: 'hutan', name: 'Hutan Kunang-Kunang', stamp: '✨' },
  { id: 'fajar', name: 'Pelabuhan Fajar', stamp: '⚓' },
];

const SIGNS = {
  dermaga: ['WARUNG SENJA', 'KOPI & IKAN', 'DERMAGA 7', 'ES TEH MANIS', 'SATE IKAN', 'PELABUHAN'],
  pasar: ['PASAR MALAM', 'SATE & SOTO', 'MAINAN ANAK', 'KOPI TUBRUK', 'MARTABAK', 'ES CAMPUR'],
  hutan: ['HUTAN LARANGAN', 'JALUR KUNANG', 'POS RONDA', 'SUMBER AIR', 'RUMAH POHON', 'AWAS ULAR'],
  fajar: ['PELABUHAN FAJAR', 'DERMAGA 3', 'GUDANG 9', 'KANTIN BURUH', 'JANGKAR EMAS', 'MUATAN BERAT'],
};
const BOAT_NAMES = ['SAGA', 'SENJA', 'OMBAK', 'BINTANG', 'ARUNIKA', 'CEMARA'];
const HULLS = ['#c0392b', '#2471a3', '#1e8449', '#b7950b', '#7d3c98', '#ca6f1e'];
const LAMPS = ['#ffd76e', '#ffb347', '#fff3b0', '#ff9f68'];
const PALETTES = {
  dermaga: { skyTop: ['#2e2a72', '#3b2f6e', '#26355d', '#4a2c6d'], skyMid: ['#c65d7b', '#d96c47', '#b85c8a', '#e07a5f'], skyLow: ['#f6bd60', '#f7c873', '#f2a65a', '#ffd29d'], sea: ['#1d4e6b', '#175676', '#1b4965', '#145374'] },
  pasar: { skyTop: ['#12082e', '#1b0f3d', '#0d1b3e'], skyMid: ['#3d1d5e', '#4a2566', '#2c2a6e'], skyLow: ['#8a4a6b', '#a85a5e', '#7a4a7d'], sea: ['#241a3d', '#1d1533'] },
  hutan: { skyTop: ['#04150f', '#06231a', '#03120d'], skyMid: ['#0a3524', '#0d4030', '#08301f'], skyLow: ['#14532d', '#1a5c38', '#0f4a2a'], sea: ['#06231a', '#041a12'] },
  fajar: { skyTop: ['#35507a', '#2c4a73', '#405a85'], skyMid: ['#e8a87c', '#f0b48a', '#e29a7a'], skyLow: ['#ffe3b3', '#ffedb8', '#ffd9a0'], sea: ['#2a6a8a', '#357a99', '#2f7292'] },
};

// Scene space is 620x560 per panel. Objects carry a hit circle (x, y, r)
// in scene space; mutations describe how the right panel differs.
export function generateScene(seed, theme = 'dermaga') {
  const rnd = mulberry32(seed);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const range = (lo, hi) => lo + rnd() * (hi - lo);
  const objects = [];
  const add = (o) => { objects.push(o); return o; };
  const pal = PALETTES[theme] || PALETTES.dermaga;

  const scene = {
    seed, theme,
    skyTop: pick(pal.skyTop), skyMid: pick(pal.skyMid), skyLow: pick(pal.skyLow),
    sunX: range(120, 500), sunY: theme === 'fajar' ? range(255, 295) : range(215, 265), sunR: range(34, 46),
    sea: pick(pal.sea), sign: pick(SIGNS[theme] || SIGNS.dermaga), objects, pierY: 452,
  };

  // Shared sky furniture, weighted per theme.
  const clouds = theme === 'hutan' ? 2 : 5, birds = theme === 'pasar' ? 2 : 7;
  const stars = theme === 'fajar' ? 4 : theme === 'dermaga' ? 14 : 26;
  for (let i = 0; i < clouds; i++) add({ kind: 'cloud', x: range(50, 570), y: range(35, 150), s: range(0.7, 1.5), tone: range(0, 1) });
  for (let i = 0; i < birds; i++) add({ kind: 'bird', x: range(40, 580), y: range(40, 190), s: range(0.7, 1.3), flip: rnd() < 0.5 });
  for (let i = 0; i < stars; i++) add({ kind: 'star', x: range(15, 605), y: range(12, 170), s: range(0.6, 1.4) });
  add({ kind: 'moon', x: range(60, 150), y: range(45, 85), phase: range(0.25, 0.9) });
  if (theme === 'dermaga' || theme === 'fajar') add({ kind: 'sun', x: scene.sunX, y: scene.sunY, r: scene.sunR });

  if (theme === 'dermaga') buildDermaga(scene, add, pick, range, rnd);
  else if (theme === 'pasar') buildPasar(scene, add, pick, range, rnd);
  else if (theme === 'hutan') buildHutan(scene, add, pick, range, rnd);
  else buildFajar(scene, add, pick, range, rnd);

  const RADII = { cloud: 34, bird: 20, star: 13, lighthouse: 30, boat: 52, lamp: 26, crate: 24, bucket: 19, cat: 24, rod: 30, sign: 40, awning: 44, stool: 18, lantern: 19, palm: 42, bunting: 60, fish: 20, moon: 26, sun: 48, ferris: 62, tent: 52, balloon: 22, tree: 52, firefly: 16, mushroom: 20, owl: 22, crane: 58, container: 44 };
  for (const o of objects) o.r = RADII[o.kind] || 24;
  return scene;
}

function buildDermaga(scene, add, pick, range, rnd) {
  scene.hillSeed = Math.floor(range(1, 9999));
  add({ kind: 'lighthouse', x: range(520, 575), y: 300, stripe: pick(HULLS), lit: true });
  for (let i = 0; i < 3; i++) add({ kind: 'boat', x: 90 + i * 185 + range(-35, 35), y: range(338, 382), s: range(0.8, 1.25), hull: pick(HULLS), name: pick(BOAT_NAMES), flip: rnd() < 0.5, sail: rnd() < 0.65, flag: pick(HULLS) });
  for (let i = 0; i < 4; i++) add({ kind: 'lamp', x: 60 + i * 165 + range(-18, 18), y: scene.pierY, glow: pick(LAMPS), lit: true });
  for (let i = 0; i < 4; i++) add({ kind: 'crate', x: range(35, 585), y: scene.pierY - 14, s: range(0.8, 1.2), tone: pick(['#a9743f', '#8d5a2b', '#bf8a4e']) });
  for (let i = 0; i < 3; i++) add({ kind: 'bucket', x: range(40, 580), y: scene.pierY - 8, color: pick(HULLS), fish: Math.floor(range(0, 4)) });
  add({ kind: 'cat', x: range(80, 540), y: scene.pierY - 6, color: pick(['#3a3a44', '#e8e3d9', '#c97b3d']), flip: rnd() < 0.5 });
  for (let i = 0; i < 2; i++) add({ kind: 'rod', x: range(60, 560), y: scene.pierY, flip: rnd() < 0.5, bobber: pick(HULLS) });
  scene.warungX = range(400, 455);
  add({ kind: 'sign', x: scene.warungX + 62, y: 330, text: scene.sign });
  add({ kind: 'awning', x: scene.warungX + 62, y: 352, color: pick(['#c0392b', '#1e8449', '#2471a3', '#ca6f1e']) });
  for (let i = 0; i < 3; i++) add({ kind: 'stool', x: scene.warungX + 18 + i * 44, y: scene.pierY - 4, color: pick(HULLS) });
  for (let i = 0; i < 3; i++) add({ kind: 'lantern', x: scene.warungX + 16 + i * 46, y: 372, color: pick(['#e74c3c', '#f39c12', '#e67e22', '#f1c40f']), lit: true });
  add({ kind: 'palm', x: range(28, 58), y: scene.pierY, flip: false, fronds: 6 });
  scene.bunting = Array.from({ length: 9 }, () => pick(HULLS));
  add({ kind: 'bunting', x: 310, y: 392, colors: scene.bunting.slice() });
  for (let i = 0; i < 3; i++) add({ kind: 'fish', x: range(60, 560), y: range(415, 445), flip: rnd() < 0.5, color: pick(['#aed6f1', '#f5cba7', '#a9dfbf']) });
}

function buildPasar(scene, add, pick, range, rnd) {
  scene.groundY = 470;
  add({ kind: 'ferris', x: range(455, 520), y: 235, cabins: 8, color: pick(['#e74c3c', '#f39c12', '#9b59b6', '#1abc9c']), lit: true });
  for (let i = 0; i < 3; i++) {
    const x = 95 + i * 165 + range(-22, 22);
    add({ kind: 'tent', x, y: scene.groundY, color: pick(['#c0392b', '#1e8449', '#2471a3', '#ca6f1e', '#7d3c98']), s: range(0.85, 1.1) });
    add({ kind: 'sign', x, y: 352, text: pick(SIGNS.pasar) });
    add({ kind: 'lantern', x: x - 44, y: 392, color: pick(['#e74c3c', '#f39c12', '#e67e22', '#f1c40f']), lit: true });
    add({ kind: 'lantern', x: x + 44, y: 392, color: pick(['#e74c3c', '#f39c12', '#e67e22', '#f1c40f']), lit: true });
    add({ kind: 'stool', x: x + range(-40, 40), y: scene.groundY - 4, color: pick(HULLS) });
  }
  scene.bunting = Array.from({ length: 11 }, () => pick(HULLS));
  add({ kind: 'bunting', x: 310, y: 300, colors: scene.bunting.slice() });
  for (let i = 0; i < 4; i++) add({ kind: 'balloon', x: range(50, 580), y: range(150, 280), color: pick(['#e74c3c', '#3498db', '#f1c40f', '#e67e22', '#9b59b6']), flip: rnd() < 0.5 });
  for (let i = 0; i < 3; i++) add({ kind: 'crate', x: range(35, 585), y: scene.groundY - 14, s: range(0.8, 1.2), tone: pick(['#a9743f', '#8d5a2b', '#bf8a4e']) });
  for (let i = 0; i < 3; i++) add({ kind: 'lamp', x: 70 + i * 240 + range(-20, 20), y: scene.groundY, glow: pick(LAMPS), lit: true });
  add({ kind: 'cat', x: range(80, 540), y: scene.groundY - 6, color: pick(['#3a3a44', '#e8e3d9', '#c97b3d']), flip: rnd() < 0.5 });
}

function buildHutan(scene, add, pick, range, rnd) {
  scene.groundY = 478;
  for (let i = 0; i < 5; i++) add({ kind: 'tree', x: 55 + i * 128 + range(-26, 26), y: scene.groundY, s: range(0.85, 1.35), fronds: 5 + Math.floor(range(0, 4)), tone: pick(['#0e4d2e', '#14663c', '#0a3d24', '#1a7a4a']), flip: rnd() < 0.5 });
  for (let i = 0; i < 12; i++) add({ kind: 'firefly', x: range(30, 590), y: range(180, 450), s: range(0.7, 1.4), lit: true });
  for (let i = 0; i < 5; i++) add({ kind: 'mushroom', x: range(40, 580), y: scene.groundY - 4, s: range(0.8, 1.4), color: pick(['#e74c3c', '#e67e22', '#9b59b6', '#f39c12']) });
  add({ kind: 'owl', x: range(120, 500), y: range(210, 270), color: pick(['#8d6e63', '#a1887f', '#6d4c41']), flip: rnd() < 0.5 });
  add({ kind: 'sign', x: range(240, 380), y: 408, text: scene.sign });
  for (let i = 0; i < 3; i++) add({ kind: 'lantern', x: range(60, 560), y: range(360, 420), color: pick(['#f1c40f', '#f39c12', '#a9dfbf']), lit: true });
  add({ kind: 'cat', x: range(80, 540), y: scene.groundY - 6, color: pick(['#3a3a44', '#e8e3d9', '#c97b3d']), flip: rnd() < 0.5 });
  for (let i = 0; i < 3; i++) add({ kind: 'fish', x: range(80, 540), y: range(500, 530), flip: rnd() < 0.5, color: pick(['#aed6f1', '#f5cba7', '#a9dfbf']) });
}

function buildFajar(scene, add, pick, range, rnd) {
  scene.groundY = 452;
  add({ kind: 'crane', x: range(110, 170), y: scene.groundY, color: pick(['#ca6f1e', '#b7950b', '#922b21']), flip: false, lit: true });
  add({ kind: 'crane', x: range(450, 510), y: scene.groundY, color: pick(['#2471a3', '#1e8449', '#7d3c98']), flip: true, lit: true });
  const codes = ['SAGA-07', 'KONT-12', 'ARUN-3', 'SENJA-9', 'OMBAK-5', 'FAJAR-1'];
  for (let i = 0; i < 5; i++) add({ kind: 'container', x: 75 + i * 118 + range(-14, 14), y: scene.groundY - 26 - (i % 2) * 52, color: pick(['#c0392b', '#2471a3', '#1e8449', '#ca6f1e', '#7d3c98', '#b7950b']), text: pick(codes) });
  add({ kind: 'boat', x: range(220, 400), y: range(345, 375), s: range(1.0, 1.3), hull: pick(HULLS), name: pick(BOAT_NAMES), flip: rnd() < 0.5, sail: false, flag: pick(HULLS) });
  for (let i = 0; i < 4; i++) add({ kind: 'lamp', x: 60 + i * 165 + range(-18, 18), y: scene.groundY, glow: pick(LAMPS), lit: true });
  for (let i = 0; i < 3; i++) add({ kind: 'crate', x: range(35, 585), y: scene.groundY - 14, s: range(0.8, 1.2), tone: pick(['#a9743f', '#8d5a2b', '#bf8a4e']) });
  add({ kind: 'sign', x: range(240, 380), y: 330, text: scene.sign });
  add({ kind: 'cat', x: range(80, 540), y: scene.groundY - 6, color: pick(['#3a3a44', '#e8e3d9', '#c97b3d']), flip: rnd() < 0.5 });
  for (let i = 0; i < 2; i++) add({ kind: 'fish', x: range(60, 560), y: range(415, 445), flip: rnd() < 0.5, color: pick(['#aed6f1', '#f5cba7', '#a9dfbf']) });
}

const MUTATORS = {
  cloud: ['vanish', 'move'], bird: ['vanish', 'flip', 'move'], star: ['vanish'],
  lighthouse: ['recolour', 'dark'], boat: ['recolour', 'flip', 'retext', 'sail'],
  lamp: ['dark', 'recolour'], crate: ['vanish', 'recolour'], bucket: ['recolour', 'recount'],
  cat: ['flip', 'vanish', 'recolour'], rod: ['flip', 'recolour'], sign: ['retext'],
  awning: ['recolour'], stool: ['vanish', 'recolour'], lantern: ['dark', 'recolour', 'vanish'],
  palm: ['flip', 'recount'], bunting: ['recolour'], fish: ['vanish', 'flip'], moon: ['phase'], sun: ['move'],
  ferris: ['recount', 'dark', 'recolour'], tent: ['recolour', 'flip'], balloon: ['vanish', 'recolour', 'move'],
  tree: ['recount', 'flip', 'recolour'], firefly: ['vanish', 'dark'], mushroom: ['vanish', 'recolour'],
  owl: ['flip', 'vanish', 'recolour'], crane: ['flip', 'dark', 'recolour'], container: ['recolour', 'retext', 'vanish'],
};

export const MUTATION_LABEL = {
  vanish: 'Hilang 👻', move: 'Geser ↔️', flip: 'Balik arah 🔄', recolour: 'Ganti warna 🎨',
  dark: 'Padam 🌑', retext: 'Ganti teks 🔤', recount: 'Jumlah berubah 🔢', sail: 'Layar berubah ⛵', phase: 'Fase bulan 🌙',
};

// Choose `count` well-separated differences for a level.
export function chooseDifferences(scene, count, seed) {
  const rnd = mulberry32(seed * 7919 + 13);
  const candidates = scene.objects.filter((o) => MUTATORS[o.kind]);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const chosen = [];
  const perKind = {};
  const kindCap = (k) => (k === 'star' || k === 'firefly' ? 2 : 2);
  for (const [spacing, capBonus] of [[88, 0], [62, 1], [46, 2]]) {
    for (const o of candidates) {
      if (chosen.length >= count) break;
      if (chosen.some((c) => c.obj === o)) continue;
      if ((perKind[o.kind] || 0) >= kindCap(o.kind) + capBonus) continue;
      if (chosen.some((c) => Math.hypot(c.x - o.x, c.y - o.y) < spacing)) continue;
      perKind[o.kind] = (perKind[o.kind] || 0) + 1;
      const kinds = MUTATORS[o.kind];
      chosen.push({ obj: o, mutation: kinds[Math.floor(rnd() * kinds.length)], x: o.x, y: o.y, r: Math.max(o.r, 26), found: false });
    }
    if (chosen.length >= count) break;
  }
  return chosen;
}

// The mutated copy of an object for the right panel (null = vanished).
export function mutatedObject(diff) {
  const o = { ...diff.obj };
  switch (diff.mutation) {
    case 'vanish': return null;
    case 'move': o.x += o.kind === 'sun' ? 64 : 46; o.y -= o.kind === 'sun' ? 26 : 14; break;
    case 'flip': o.flip = !o.flip; break;
    case 'recolour': {
      const palette = ['#c0392b', '#2471a3', '#1e8449', '#b7950b', '#7d3c98', '#ca6f1e', '#16a085'];
      const cur = o.hull || o.color || o.tone || o.stripe || o.glow || o.bobber;
      const next = palette.find((c) => c !== cur) || palette[0];
      if (o.hull) o.hull = next; else if (o.color) o.color = next;
      else if (o.tone) o.tone = next; else if (o.stripe) o.stripe = next;
      else if (o.glow) o.glow = next; else if (o.bobber) o.bobber = next;
      if (o.kind === 'bunting') o.colors = o.colors.map((c, i) => (i % 2 ? next : c));
      break;
    }
    case 'dark': o.lit = false; break;
    case 'retext': { const t = o.text || ''; o.text = /\d+$/.test(t) ? t.replace(/\d+$/, (m) => String(Number(m) + 3)) : t.split(' ').reverse().join(' '); if (o.name) o.name = o.name === 'SAGA' ? 'SENJA' : 'SAGA'; break; }
    case 'recount': if (o.fish !== undefined) o.fish = (o.fish + 2) % 5; if (o.fronds) o.fronds += 3; if (o.cabins) o.cabins -= 3; break;
    case 'sail': o.sail = !o.sail; break;
    case 'phase': o.phase = o.phase > 0.55 ? 0.2 : 0.95; break;
  }
  return o;
}

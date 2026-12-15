// Canvas painter for the four procedural themes (dermaga senja, pasar
// malam, hutan kunang-kunang, pelabuhan fajar). Draws one panel (620x560
// scene space) either pristine or with mutated objects swapped in. All
// vector shapes, gradients and glows — no image assets, instant load.

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPanel(ctx, scene, mutated /* Map obj->obj|null */, t, contrast) {
  const W = 620, H = 560, horizon = 318, theme = scene.theme || 'dermaga';
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 80);
  sky.addColorStop(0, contrast ? '#141033' : scene.skyTop);
  sky.addColorStop(0.55, contrast ? '#7a2d5e' : scene.skyMid);
  sky.addColorStop(1, contrast ? '#ffb347' : scene.skyLow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  if (theme === 'dermaga' || theme === 'fajar') {
    const sea = ctx.createLinearGradient(0, horizon, 0, H);
    sea.addColorStop(0, contrast ? '#0b3550' : scene.sea);
    sea.addColorStop(1, theme === 'fajar' ? '#1a4a63' : '#0a2e44');
    ctx.fillStyle = sea; ctx.fillRect(0, horizon, W, H - horizon);
    const sunObj = scene.objects.find((o) => o.kind === 'sun');
    const sun = sunObj ? (mutated.get(sunObj) ?? sunObj) : null;
    if (sun) {
      for (let i = 0; i < 26; i++) {
        const y = horizon + 6 + i * 5.2;
        const w = 14 + i * 3.4 + Math.sin(t * 1.7 + i * 1.3) * 7;
        ctx.fillStyle = `rgba(255, ${190 - i * 2}, 90, ${0.5 - i * 0.016})`;
        ctx.fillRect(sun.x - w / 2 + Math.sin(t + i) * 4, y, w, 2.4);
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 22; i++) {
      const y = horizon + 14 + (i * 37) % 120;
      const x = (i * 173 + Math.sin(t * 0.8 + i) * 9) % W;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y - 3, x + 28, y); ctx.stroke();
    }
    ctx.fillStyle = theme === 'fajar' ? 'rgba(70,80,110,0.55)' : 'rgba(38,32,72,0.85)';
    ctx.beginPath(); ctx.moveTo(430, horizon);
    ctx.quadraticCurveTo(520, horizon - 74, 620, horizon - 34);
    ctx.lineTo(620, horizon); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, horizon);
    ctx.quadraticCurveTo(70, horizon - 40, 150, horizon); ctx.closePath(); ctx.fill();
  } else if (theme === 'pasar') {
    ctx.fillStyle = 'rgba(20,12,44,0.9)';
    for (let i = 0; i < 7; i++) { const bw = 70 + (i * 53) % 60; ctx.fillRect(i * 92 - 10, horizon - 60 - (i * 37) % 70, bw, 240); }
    ctx.fillStyle = 'rgba(255,220,140,0.75)';
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 149) % W, horizon - 110 + (i * 61) % 120, 5, 7);
    const g = ctx.createLinearGradient(0, 440, 0, H);
    g.addColorStop(0, '#2c1e44'); g.addColorStop(1, '#170f2c');
    ctx.fillStyle = g; ctx.fillRect(0, 440, W, H - 440);
    ctx.fillStyle = 'rgba(255,200,120,0.10)';
    for (let i = 0; i < 12; i++) ctx.beginPath(), ctx.ellipse((i * 173 + 40) % W, 486 + (i * 29) % 56, 42, 6, 0, 0, 7), ctx.fill();
  } else { // hutan
    ctx.fillStyle = 'rgba(3,26,17,0.92)';
    for (let i = 0; i < 9; i++) { const x = i * 78 - 20; ctx.beginPath(); ctx.moveTo(x, 470); ctx.lineTo(x + 34, 190 + (i * 47) % 90); ctx.lineTo(x + 68, 470); ctx.closePath(); ctx.fill(); }
    const g = ctx.createLinearGradient(0, 440, 0, H);
    g.addColorStop(0, '#0a3524'); g.addColorStop(1, '#041a12');
    ctx.fillStyle = g; ctx.fillRect(0, 440, W, H - 440);
    ctx.fillStyle = 'rgba(120,220,190,0.20)';
    ctx.beginPath(); ctx.ellipse(310, 522, 240, 30, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(180,255,220,0.35)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.ellipse(140 + i * 52, 518 + (i % 3) * 9, 22 + Math.sin(t + i) * 4, 3.4, 0, 0, 7); ctx.stroke(); }
  }
  const draw = (o) => { if (o) painters[o.kind]?.(ctx, o, scene, t, contrast); };
  const order = ['star', 'moon', 'sun', 'cloud', 'bird', 'lighthouse', 'boat', 'fish'];
  for (const kind of order) for (const o of scene.objects) if (o.kind === kind) draw(mutated.has(o) ? mutated.get(o) : o);

  const drawKinds = (kinds) => { for (const kind of kinds) for (const o of scene.objects) if (o.kind === kind) draw(mutated.has(o) ? mutated.get(o) : o); };
  if (theme === 'dermaga') {
    const py = scene.pierY;
    ctx.fillStyle = '#6b4632'; ctx.fillRect(0, py, W, 16);
    ctx.fillStyle = '#7d543c';
    for (let x = 4; x < W; x += 42) ctx.fillRect(x, py + 2, 36, 3);
    ctx.fillStyle = '#4e3222';
    for (let x = 26; x < W; x += 92) ctx.fillRect(x, py + 14, 11, 74);
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    for (let x = 10; x < W; x += 64) ctx.fillRect(x + Math.sin(t * 1.4 + x) * 3, py + 86, 30, 2.5);
    const wx = scene.warungX;
    ctx.fillStyle = '#5d4037'; ctx.fillRect(wx, 366, 124, py - 366);
    ctx.fillStyle = '#795548'; ctx.fillRect(wx + 6, 398, 112, 10);
    ctx.fillStyle = '#3e2723'; ctx.fillRect(wx + 14, 374, 34, 24); ctx.fillRect(wx + 78, 374, 34, 24);
    ctx.fillStyle = 'rgba(255,214,120,0.9)'; ctx.fillRect(wx + 17, 377, 28, 18); ctx.fillRect(wx + 81, 377, 28, 18);
    ['#e74c3c', '#f39c12', '#27ae60', '#2980b9', '#e67e22'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(wx + 16 + i * 13, 386, 6, 12); });
    drawKinds(['palm', 'bunting', 'awning', 'sign', 'lantern', 'lamp', 'crate', 'bucket', 'stool', 'cat', 'rod']);
  } else if (theme === 'pasar') {
    drawKinds(['ferris', 'bunting', 'tent', 'sign', 'lantern', 'balloon', 'lamp', 'crate', 'stool', 'cat']);
  } else if (theme === 'hutan') {
    drawKinds(['tree', 'sign', 'lantern', 'owl', 'mushroom', 'cat', 'firefly']);
  } else {
    const gy = scene.groundY;
    ctx.fillStyle = '#5a5148'; ctx.fillRect(0, gy, W, 18);
    ctx.fillStyle = '#6e6459'; for (let x = 4; x < W; x += 46) ctx.fillRect(x, gy + 3, 38, 3);
    ctx.fillStyle = '#3d3830'; for (let x = 26; x < W; x += 92) ctx.fillRect(x, gy + 16, 11, 70);
    drawKinds(['crane', 'container', 'sign', 'lamp', 'crate', 'cat']);
  }
  // Vignette for depth
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,6,30,0.28)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

const painters = {
  star(ctx, o, s, t) {
    const tw = 0.55 + 0.45 * Math.sin(t * 2.2 + o.x);
    ctx.fillStyle = `rgba(255,246,200,${0.75 * tw})`;
    ctx.beginPath(); ctx.arc(o.x, o.y, 2.1 * o.s, 0, 7); ctx.fill();
  },
  moon(ctx, o) {
    ctx.fillStyle = '#fdf6d8';
    ctx.beginPath(); ctx.arc(o.x, o.y, 19, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(46,42,114,0.92)';
    ctx.beginPath(); ctx.arc(o.x + 19 * (1 - o.phase) * 1.15, o.y - 4, 16.5, 0, 7); ctx.fill();
  },
  sun(ctx, o) {
    const g = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, o.r * 2.5);
    g.addColorStop(0, 'rgba(255,236,170,0.95)');
    g.addColorStop(0.35, 'rgba(255,183,94,0.55)');
    g.addColorStop(1, 'rgba(255,140,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 2.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd76e'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.82, 0, 7); ctx.fill();
  },
  cloud(ctx, o, s, t) {
    const x = o.x + Math.sin(t * 0.12 + o.y) * 6;
    ctx.fillStyle = s.theme === 'hutan' ? 'rgba(190,220,205,0.55)' : s.theme === 'pasar' ? 'rgba(200,190,230,0.65)' : o.tone > 0.5 ? 'rgba(255,205,190,0.85)' : 'rgba(240,190,210,0.75)';
    for (const [dx, dy, r] of [[-30, 6, 20], [0, -4, 27], [30, 6, 21], [8, 10, 22]]) {
      ctx.beginPath(); ctx.ellipse(x + dx * o.s, o.y + dy * o.s, r * o.s, r * 0.55 * o.s, 0, 0, 7); ctx.fill();
    }
  },
  bird(ctx, o, s, t) {
    const flap = Math.sin(t * 6 + o.x * 0.1) * 4;
    ctx.strokeStyle = 'rgba(30,24,60,0.9)'; ctx.lineWidth = 2.4 * o.s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(o.x - 11 * o.s, o.y + flap);
    ctx.quadraticCurveTo(o.x - 4 * o.s, o.y - 5 * o.s, o.x, o.y);
    ctx.quadraticCurveTo(o.x + 4 * o.s, o.y - 5 * o.s, o.x + 11 * o.s, o.y + flap);
    ctx.stroke();
  },
  lighthouse(ctx, o, s, t) {
    const x = o.x, base = o.y;
    ctx.fillStyle = '#ece5d8';
    ctx.beginPath(); ctx.moveTo(x - 13, base); ctx.lineTo(x - 9, base - 74); ctx.lineTo(x + 9, base - 74); ctx.lineTo(x + 13, base); ctx.closePath(); ctx.fill();
    ctx.fillStyle = o.stripe;
    ctx.fillRect(x - 11.4, base - 56, 22.8, 13); ctx.fillRect(x - 10.2, base - 32, 20.4, 13);
    ctx.fillStyle = '#333'; ctx.fillRect(x - 10, base - 88, 20, 15);
    ctx.beginPath(); ctx.moveTo(x - 13, base - 88); ctx.lineTo(x, base - 102); ctx.lineTo(x + 13, base - 88); ctx.closePath(); ctx.fill();
    if (o.lit) {
      ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(x, base - 80, 5.5, 0, 7); ctx.fill();
      const sweep = Math.sin(t * 0.7) * 0.5;
      ctx.fillStyle = 'rgba(255,233,138,0.20)';
      ctx.beginPath(); ctx.moveTo(x, base - 80);
      ctx.lineTo(x - 150, base - 80 + sweep * 90 - 26); ctx.lineTo(x - 150, base - 80 + sweep * 90 + 26);
      ctx.closePath(); ctx.fill();
    }
  },
  boat(ctx, o, s, t) {
    const bob = Math.sin(t * 1.3 + o.x * 0.05) * 2.4;
    ctx.save(); ctx.translate(o.x, o.y + bob); ctx.scale((o.flip ? -1 : 1) * o.s, o.s);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 24, 58, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = o.hull;
    ctx.beginPath(); ctx.moveTo(-56, 0); ctx.lineTo(56, 0); ctx.lineTo(40, 22); ctx.lineTo(-38, 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-56, -4, 112, 5);
    ctx.fillStyle = '#5d4037'; ctx.fillRect(-3, -58, 5, 58);
    if (o.sail) {
      ctx.fillStyle = '#fdf3e0';
      ctx.beginPath(); ctx.moveTo(4, -56); ctx.quadraticCurveTo(38, -30, 6, -4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f3d9b0';
      ctx.beginPath(); ctx.moveTo(-6, -52); ctx.quadraticCurveTo(-30, -28, -6, -4); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = o.flag;
    ctx.beginPath(); ctx.moveTo(2, -58); ctx.lineTo(24, -52 + Math.sin(t * 5 + o.x) * 2); ctx.lineTo(2, -46); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.scale(o.flip ? -1 : 1, 1);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(o.name, 0, 15); ctx.restore();
    ctx.restore();
  },
  fish(ctx, o, s, t) {
    const leap = Math.abs(Math.sin(t * 1.6 + o.x)) * 12;
    ctx.save(); ctx.translate(o.x, o.y - leap); ctx.scale(o.flip ? -1 : 1, 1);
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 6, -0.35, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-13, 2); ctx.lineTo(-22, -5); ctx.lineTo(-21, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#223'; ctx.beginPath(); ctx.arc(8, -2, 1.8, 0, 7); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(o.x, o.y + 8, 16, 3.4, 0, 0, 7); ctx.stroke();
  },
  palm(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip ? -1 : 1, 1);
    ctx.strokeStyle = '#4a3428'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -58, 24, -104); ctx.stroke();
    ctx.strokeStyle = '#1e6b4a'; ctx.lineWidth = 4.4;
    for (let i = 0; i < o.fronds; i++) {
      const a = -2.7 + i * (2.5 / Math.max(1, o.fronds - 1));
      ctx.beginPath(); ctx.moveTo(24, -104);
      ctx.quadraticCurveTo(24 + Math.cos(a) * 38, -104 + Math.sin(a) * 30 - 8, 24 + Math.cos(a) * 58, -104 + Math.sin(a) * 44 + 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#6d4c2f';
    ctx.beginPath(); ctx.arc(19, -99, 5.5, 0, 7); ctx.arc(29, -97, 5, 0, 7); ctx.fill();
    ctx.restore();
  },
  bunting(ctx, o, s, t) {
    ctx.strokeStyle = 'rgba(40,30,50,0.8)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(18, o.y - 26); ctx.quadraticCurveTo(310, o.y + 34, 602, o.y - 26); ctx.stroke();
    o.colors.forEach((c, i) => {
      const u = (i + 0.5) / o.colors.length;
      const x = 18 + u * 584;
      const y = (1 - u) * (1 - u) * (o.y - 26) + 2 * (1 - u) * u * (o.y + 34) + u * u * (o.y - 26);
      const sway = Math.sin(t * 2.4 + i * 1.2) * 2;
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.lineTo(x + sway, y + 19); ctx.closePath(); ctx.fill();
    });
  },
  awning(ctx, o) {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#fdf3e0' : o.color;
      ctx.beginPath();
      ctx.moveTo(o.x - 72 + i * 24, o.y); ctx.lineTo(o.x - 48 + i * 24, o.y);
      ctx.lineTo(o.x - 42 + i * 24, o.y + 20); ctx.lineTo(o.x - 78 + i * 24, o.y + 20);
      ctx.closePath(); ctx.fill();
    }
  },
  sign(ctx, o) {
    ctx.fillStyle = '#3e2723'; rr(ctx, o.x - 66, o.y - 17, 132, 34, 6); ctx.fill();
    ctx.strokeStyle = '#ffd76e'; ctx.lineWidth = 2; rr(ctx, o.x - 62, o.y - 13, 124, 26, 4); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(o.text, o.x, o.y + 1); ctx.textBaseline = 'alphabetic';
  },
  lantern(ctx, o, s, t) {
    ctx.strokeStyle = 'rgba(40,30,50,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(o.x, o.y - 16); ctx.lineTo(o.x, o.y - 7); ctx.stroke();
    if (o.lit) {
      const g = ctx.createRadialGradient(o.x, o.y + 4, 2, o.x, o.y + 4, 30);
      g.addColorStop(0, 'rgba(255,205,110,0.75)'); g.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y + 4, 30, 0, 7); ctx.fill();
    }
    ctx.fillStyle = o.lit ? o.color : '#6e6259';
    ctx.beginPath(); ctx.ellipse(o.x, o.y + 4, 11, 13, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,20,0.55)'; ctx.lineWidth = 1.2;
    for (const dx of [-6, 0, 6]) { ctx.beginPath(); ctx.ellipse(o.x + dx * 0.6, o.y + 4, 4.5, 13, 0, 0, 7); ctx.stroke(); }
    ctx.fillStyle = '#8d6e00'; ctx.fillRect(o.x - 5, o.y - 10, 10, 4); ctx.fillRect(o.x - 5, o.y + 15, 10, 4);
  },
  lamp(ctx, o, s, t) {
    ctx.fillStyle = '#2f2a3a'; ctx.fillRect(o.x - 2.5, o.y - 78, 5, 78);
    ctx.fillRect(o.x - 9, o.y - 84, 18, 5);
    if (o.lit) {
      const flicker = 0.9 + Math.sin(t * 7 + o.x) * 0.08;
      const g = ctx.createRadialGradient(o.x, o.y - 72, 2, o.x, o.y - 72, 52 * flicker);
      g.addColorStop(0, 'rgba(255,220,140,0.85)'); g.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y - 72, 52 * flicker, 0, 7); ctx.fill();
      ctx.fillStyle = o.glow;
    } else ctx.fillStyle = '#8a8f98';
    ctx.beginPath(); ctx.arc(o.x, o.y - 72, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2f2a3a'; ctx.lineWidth = 2; ctx.stroke();
  },
  crate(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.s, o.s);
    ctx.fillStyle = o.tone; ctx.fillRect(-17, -26, 34, 28);
    ctx.strokeStyle = 'rgba(60,38,18,0.8)'; ctx.lineWidth = 2.4;
    ctx.strokeRect(-17, -26, 34, 28);
    ctx.beginPath(); ctx.moveTo(-17, -26); ctx.lineTo(17, 2); ctx.moveTo(17, -26); ctx.lineTo(-17, 2); ctx.stroke();
    ctx.restore();
  },
  bucket(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.moveTo(o.x - 13, o.y - 16); ctx.lineTo(o.x + 13, o.y - 16); ctx.lineTo(o.x + 10, o.y + 4); ctx.lineTo(o.x - 10, o.y + 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(o.x, o.y - 16, 13, Math.PI, 0); ctx.stroke();
    for (let i = 0; i < o.fish; i++) {
      ctx.fillStyle = '#b8d4e8';
      ctx.save(); ctx.translate(o.x - 7 + i * 7, o.y - 19); ctx.rotate(-0.5 + i * 0.3);
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 3.2, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  },
  stool(ctx, o) {
    ctx.fillStyle = o.color; rr(ctx, o.x - 13, o.y - 20, 26, 7, 3); ctx.fill();
    ctx.fillStyle = '#4e342e'; ctx.fillRect(o.x - 10, o.y - 13, 4, 15); ctx.fillRect(o.x + 6, o.y - 13, 4, 15);
  },
  cat(ctx, o, s, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale((o.flip ? -1 : 1) * 0.82, 0.82);
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, -8, 17, 10, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(15, -17, 9, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, -24); ctx.lineTo(11, -32); ctx.lineTo(15, -25); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(17, -25); ctx.lineTo(21, -32); ctx.lineTo(23, -23); ctx.closePath(); ctx.fill();
    const wag = Math.sin(t * 2.6 + o.x) * 5;
    ctx.strokeStyle = o.color; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-15, -10); ctx.quadraticCurveTo(-27, -16, -24, -30 + wag); ctx.stroke();
    ctx.fillStyle = '#ffd76e'; ctx.beginPath(); ctx.arc(18, -18, 1.7, 0, 7); ctx.fill();
    ctx.restore();
  },
  rod(ctx, o, s, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip ? -1 : 1, 1);
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(38, -52, 78, -74); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(78, -74); ctx.lineTo(78, 34 + Math.sin(t * 1.8 + o.x) * 2); ctx.stroke();
    ctx.fillStyle = o.bobber; ctx.beginPath(); ctx.arc(78, 30 + Math.sin(t * 1.8 + o.x) * 2, 4.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(78, 27.5 + Math.sin(t * 1.8 + o.x) * 2, 2.4, 0, 7); ctx.fill();
    ctx.restore();
  },

  ferris(ctx, o, s, t) {
    const R = 96, rot = t * 0.14;
    ctx.strokeStyle = '#3a3358'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x - 62, 470); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + 62, 470); ctx.stroke();
    ctx.strokeStyle = o.lit ? o.color : '#5a5470'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(o.x, o.y, R, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(o.x, o.y, R * 0.62, 0, 7); ctx.stroke();
    for (let i = 0; i < o.cabins; i++) {
      const a = rot + (i / o.cabins) * Math.PI * 2;
      const cx = o.x + Math.cos(a) * R, cy = o.y + Math.sin(a) * R;
      ctx.strokeStyle = 'rgba(220,210,255,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(cx, cy); ctx.stroke();
      ctx.fillStyle = o.lit ? ['#e74c3c', '#f39c12', '#1abc9c', '#3498db'][i % 4] : '#6e687e';
      rr(ctx, cx - 13, cy - 2, 26, 20, 6); ctx.fill();
      if (o.lit) { ctx.fillStyle = 'rgba(255,230,160,0.95)'; ctx.beginPath(); ctx.arc(cx, cy + 7, 3.4, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = '#ffd76e'; ctx.beginPath(); ctx.arc(o.x, o.y, 9, 0, 7); ctx.fill();
  },
  tent(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.s, o.s);
    ctx.fillStyle = '#4a3628'; ctx.fillRect(-58, -86, 116, 86);
    ctx.fillStyle = 'rgba(255,214,120,0.92)'; ctx.fillRect(-46, -72, 92, 44);
    ['#e74c3c', '#f39c12', '#27ae60', '#2980b9', '#e67e22', '#9b59b6'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-40 + i * 15, -48, 9, 18); });
    ctx.fillStyle = '#6d4c2f'; ctx.fillRect(-52, -30, 104, 8);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fdf3e0' : o.color;
      ctx.beginPath(); ctx.moveTo(-72 + i * 24, -86); ctx.lineTo(-48 + i * 24, -86); ctx.lineTo(-38, -122); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = o.color; ctx.beginPath(); ctx.moveTo(-4, -122); ctx.lineTo(22, -116); ctx.lineTo(-4, -108); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  balloon(ctx, o, s, t) {
    const bob = Math.sin(t * 1.6 + o.x * 0.07) * 5;
    ctx.strokeStyle = 'rgba(240,235,255,0.7)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(o.x, o.y + bob + 20); ctx.quadraticCurveTo(o.x + (o.flip ? -12 : 12), o.y + bob + 48, o.x, o.y + bob + 76); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(o.x, o.y + bob, 17, 21, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(o.x - 6, o.y + bob - 8, 5, 8, -0.4, 0, 7); ctx.fill();
    ctx.fillStyle = o.color; ctx.beginPath(); ctx.moveTo(o.x - 4, o.y + bob + 20); ctx.lineTo(o.x + 4, o.y + bob + 20); ctx.lineTo(o.x, o.y + bob + 27); ctx.closePath(); ctx.fill();
  },
  tree(ctx, o, s, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale((o.flip ? -1 : 1) * o.s, o.s);
    ctx.fillStyle = '#3d2b1f'; ctx.fillRect(-7, -92, 14, 92);
    ctx.strokeStyle = '#3d2b1f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < o.fronds; i++) { const a = -2.6 + i * (2.2 / Math.max(1, o.fronds - 1));
      ctx.beginPath(); ctx.moveTo(0, -84); ctx.quadraticCurveTo(Math.cos(a) * 42, -84 + Math.sin(a) * 40, Math.cos(a) * 66, -84 + Math.sin(a) * 58); ctx.stroke(); }
    ctx.fillStyle = o.tone;
    for (const [dx, dy, r] of [[0, -150, 58], [-44, -116, 42], [44, -116, 42], [0, -104, 48]]) {
      ctx.beginPath(); ctx.arc(dx + Math.sin(t * 0.7 + o.x + dx) * 1.6, dy, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(140,255,200,0.20)';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-46 + (i * 31) % 92, -168 + (i * 37) % 76, 4.5, 0, 7); ctx.fill(); }
    ctx.restore();
  },
  firefly(ctx, o, s, t) {
    const x = o.x + Math.sin(t * 0.9 + o.y * 0.11) * 12, y = o.y + Math.cos(t * 1.2 + o.x * 0.09) * 8;
    if (!o.lit) { ctx.fillStyle = 'rgba(160,170,160,0.55)'; ctx.beginPath(); ctx.arc(x, y, 2.6 * o.s, 0, 7); ctx.fill(); return; }
    const pulse = 0.55 + 0.45 * Math.sin(t * 3 + o.x);
    const g = ctx.createRadialGradient(x, y, 1, x, y, 17 * o.s);
    g.addColorStop(0, `rgba(255,244,170,${0.95 * pulse})`); g.addColorStop(1, 'rgba(190,255,140,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 17 * o.s, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff7c0'; ctx.beginPath(); ctx.arc(x, y, 2.8 * o.s, 0, 7); ctx.fill();
  },
  mushroom(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.s, o.s);
    ctx.fillStyle = '#f3e5cf'; ctx.fillRect(-6, -20, 12, 20);
    ctx.fillStyle = o.color; ctx.beginPath(); ctx.arc(0, -18, 22, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [dx, dy, r] of [[-11, -27, 3.4], [2, -34, 4.2], [12, -25, 3]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); }
    ctx.restore();
  },
  owl(ctx, o, s, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip ? -1 : 1, 1);
    ctx.strokeStyle = '#3d2b1f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-52, 26); ctx.quadraticCurveTo(0, 16, 52, 26); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 19, 25, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-15, -18); ctx.lineTo(-18, -32); ctx.lineTo(-6, -23); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(15, -18); ctx.lineTo(18, -32); ctx.lineTo(6, -23); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f3e5cf'; ctx.beginPath(); ctx.ellipse(0, 9, 12, 15, 0, 0, 7); ctx.fill();
    const blink = Math.sin(t * 0.8 + o.x) > 0.96 ? 0.15 : 1;
    for (const dx of [-8, 8]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(dx, -10, 7, 0, 7); ctx.fill();
      ctx.fillStyle = '#221a12'; ctx.beginPath(); ctx.ellipse(dx, -10, 3.4, 3.4 * blink, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#f39c12'; ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(4, -2); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  crane(ctx, o, s, t) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.flip ? -1 : 1, 1);
    ctx.strokeStyle = o.color; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(0, -196); ctx.lineTo(26, 0); ctx.stroke();
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-64, -196); ctx.lineTo(150, -196); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -226); ctx.lineTo(150, -196); ctx.moveTo(0, -226); ctx.lineTo(-64, -196); ctx.moveTo(0, -196); ctx.lineTo(0, -226); ctx.stroke();
    const sway = Math.sin(t * 0.8 + o.x) * 7, drop = 74 + Math.sin(t * 0.45 + o.x) * 12;
    ctx.strokeStyle = 'rgba(40,40,50,0.85)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(112, -196); ctx.lineTo(112 + sway, -196 + drop); ctx.stroke();
    ctx.fillStyle = '#7d3c98'; ctx.fillRect(112 + sway - 30, -196 + drop, 60, 30);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.strokeRect(112 + sway - 30, -196 + drop, 60, 30);
    ctx.fillStyle = '#2f2a3a'; ctx.fillRect(-16, -196, 32, 26);
    ctx.fillStyle = o.lit ? '#ffe98a' : '#8a8f98'; ctx.beginPath(); ctx.arc(0, -232, 6, 0, 7); ctx.fill();
    ctx.restore();
  },
  container(ctx, o) {
    ctx.fillStyle = o.color; rr(ctx, o.x - 56, o.y - 26, 112, 52, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.38)'; ctx.lineWidth = 2.4; rr(ctx, o.x - 56, o.y - 26, 112, 52, 4); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(o.x - 44 + i * 15, o.y - 22); ctx.lineTo(o.x - 44 + i * 15, o.y + 22); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(o.text, o.x, o.y + 1); ctx.textBaseline = 'alphabetic';
  },
};

// Lantern Tide — canvas renderer. Art direction: "dusk-lantern woodblock":
// deep teal water, amber lantern light, cream paper, ink outlines. The scene
// is a side cutaway — sky, pier and angler above, the living water below —
// so the line, the bait depth and the fish on the end all read in one frame.

import { phaseOf, FIGHT_STYLE_TEXT } from './engine.js';
import { RARITY_COLOURS } from './data.js';

export const W = 960, H = 640;
const SURFACE = 248;
export const DEPTH_Y = [322, 442, 562];
export const DEPTH_NAMES = ['Surface', 'Mid-water', 'Deep'];

function lerp(a, b, t) { return a + (b - a) * t; }
function mixHex(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}

// One fish, drawn as its species: body, belly, fin, pattern, eye, tail wag.
// Species anatomy: body proportions and signature features per fish, so a
// pike, a grouper, a ray and a turtle never share one silhouette.
const ANATOMY = {
  pike:    { ratio: 0.26, snout: 0.24, dorsalBack: true },
  eel:     { ratio: 0.2,  snout: 0.1 },
  grouper: { ratio: 0.56, jaw: true, spinyDorsal: true, mottle: true },
  catfish: { ratio: 0.4,  whiskers: true },
  turtle:  { ratio: 0.52, shell: true },
  ray:     { ratio: 0.3,  wings: true },
  angler:  { ratio: 0.5,  lure: true, jaw: true },
  sword:   { ratio: 0.3,  bill: true },
  koi:     { ratio: 0.4,  flowing: true },
  oldkoi:  { ratio: 0.4,  flowing: true, glow: true },
  frogfish:{ ratio: 0.58, jaw: true },
  lionfish:{ ratio: 0.44, spines: true },
  clown:   { ratio: 0.46 },
  tuna:    { ratio: 0.38, forked: true },
  trevally:{ ratio: 0.48, forked: true },
  mackerel2:{ ratio: 0.3, forked: true },
  mackerel:{ ratio: 0.3 },
  salmon:  { ratio: 0.34 },
};

export function drawFish(ctx, x, y, len, dir, sp, wag = 0, alpha = 1) {
  const anatomy = ANATOMY[sp.id] || {};
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const h = len * (anatomy.ratio || 0.42);
  const tailSwing = Math.sin(wag) * len * 0.16;
  // tail (deeply forked crescent for the fast runners)
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  if (anatomy.forked) {
    ctx.moveTo(-len * 0.42, 0);
    ctx.quadraticCurveTo(-len * 0.62, -h * 0.3 + tailSwing, -len * 0.8, -h * 0.85 + tailSwing);
    ctx.quadraticCurveTo(-len * 0.6, tailSwing * 0.5, -len * 0.8, h * 0.85 + tailSwing);
    ctx.quadraticCurveTo(-len * 0.62, h * 0.3 + tailSwing, -len * 0.42, 0);
  } else {
    ctx.moveTo(-len * 0.42, 0);
    ctx.lineTo(-len * 0.72, -h * 0.62 + tailSwing);
    ctx.lineTo(-len * 0.66, tailSwing * 0.6);
    ctx.lineTo(-len * 0.72, h * 0.62 + tailSwing);
  }
  ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, sp.body); grad.addColorStop(0.72, sp.body); grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  const snout = anatomy.snout || 0;
  const jawDrop = anatomy.jaw ? h * (sp.id === 'grouper' ? 0.46 : 0.3) : 0;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * (0.34 + snout * 0.5), -h * 0.34);
  ctx.quadraticCurveTo(len * (0.56 + snout), -h * 0.08, len * (0.52 + snout), h * 0.12 + jawDrop * 0.4);
  ctx.quadraticCurveTo(len * 0.3, h * 0.5 + jawDrop, -len * 0.08, h * 0.52);
  ctx.quadraticCurveTo(-len * 0.38, h * 0.4, -len * 0.46, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,32,44,0.55)'; ctx.lineWidth = Math.max(1.4, len * 0.022); ctx.stroke();
  // pattern, clipped to the body
  ctx.save(); ctx.clip();
  ctx.fillStyle = sp.fin; ctx.globalAlpha = alpha * 0.75;
  if (sp.pattern === 'bars') for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.3 + i * len * 0.19, -h * 0.6, len * 0.085, h * 1.2);
  if (sp.pattern === 'stripe') ctx.fillRect(-len * 0.5, -h * 0.1, len, h * 0.2);
  if (sp.pattern === 'spots') for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    const irregular = anatomy.mottle ? ((i * 37) % 5) * len * 0.012 : 0;
    ctx.ellipse(-len * 0.34 + (i % 5) * len * 0.18 + irregular,
      -h * 0.28 + Math.floor(i / 5) * h * 0.42 + irregular * 0.6,
      len * (0.04 + ((i * 29) % 4) * 0.014), len * 0.04, i * 0.7, 0, 7);
    ctx.fill();
  }
  if (sp.pattern === 'patch') {
    ctx.beginPath(); ctx.ellipse(-len * 0.08, -h * 0.12, len * 0.2, h * 0.3, 0.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(len * 0.3, h * 0.14, len * 0.13, h * 0.22, -0.3, 0, 7); ctx.fill();
  }
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = sp.fin; ctx.globalAlpha = alpha;
  const dorsalX = anatomy.dorsalBack ? -len * 0.34 : -len * 0.12;
  ctx.beginPath();
  ctx.moveTo(dorsalX, -h * 0.44); ctx.quadraticCurveTo(dorsalX + len * 0.2, -h * 0.86, dorsalX + len * 0.36, -h * 0.36);
  ctx.quadraticCurveTo(dorsalX + len * 0.14, -h * 0.3, dorsalX, -h * 0.44); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(len * 0.16, h * 0.22, len * 0.13, h * 0.16, 0.7 + Math.sin(wag * 1.4) * 0.25, 0, 7); ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(16,32,44,0.5)'; ctx.lineWidth = Math.max(1.2, len * 0.018);
  ctx.beginPath(); ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#10202c';
  ctx.beginPath(); ctx.arc(len * 0.4, -h * 0.12, Math.max(2, len * 0.035), 0, 7); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.415, -h * 0.16, Math.max(0.9, len * 0.014), 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(16,32,44,0.65)';
  ctx.beginPath(); ctx.arc(len * 0.5, h * 0.1, len * 0.045, 0.4, 2.4); ctx.stroke();
  // signature features
  ctx.strokeStyle = sp.fin; ctx.fillStyle = sp.fin; ctx.lineCap = 'round';
  if (anatomy.whiskers) {
    ctx.lineWidth = Math.max(1.6, len * 0.02);
    for (const dy of [-0.04, 0.1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.5, h * dy);
      ctx.quadraticCurveTo(len * 0.72, h * (dy + 0.16), len * 0.86, h * (dy + 0.3)); ctx.stroke();
    }
  }
  if (anatomy.bill) {
    ctx.lineWidth = Math.max(2.4, len * 0.03);
    ctx.beginPath(); ctx.moveTo(len * 0.52, -h * 0.04); ctx.lineTo(len * 0.98, -h * 0.1); ctx.stroke();
  }
  if (anatomy.lure) {
    ctx.lineWidth = Math.max(1.8, len * 0.022);
    ctx.beginPath(); ctx.moveTo(len * 0.3, -h * 0.42);
    ctx.quadraticCurveTo(len * 0.52, -h * 0.95, len * 0.72, -h * 0.62); ctx.stroke();
    const glow = ctx.createRadialGradient(len * 0.72, -h * 0.62, 1, len * 0.72, -h * 0.62, len * 0.2);
    glow.addColorStop(0, 'rgba(255,230,150,0.95)'); glow.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(len * 0.72, -h * 0.62, len * 0.2, 0, 7); ctx.fill();
  }
  if (anatomy.shell) {
    ctx.fillStyle = sp.body;
    ctx.beginPath(); ctx.ellipse(-len * 0.04, -h * 0.14, len * 0.36, h * 0.52, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(16,32,44,0.55)'; ctx.lineWidth = Math.max(1.6, len * 0.02); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-len * 0.04, -h * 0.2, len * 0.2, h * 0.3, 0, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = sp.fin; // flippers
    ctx.beginPath(); ctx.ellipse(len * 0.3, h * 0.42, len * 0.16, h * 0.14, 0.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-len * 0.36, h * 0.4, len * 0.14, h * 0.13, -0.6, 0, 7); ctx.fill();
  }
  if (anatomy.wings) {
    ctx.globalAlpha = alpha * 0.92;
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(0, -h * 1.5, len * 0.52, -h * 0.1);
    ctx.quadraticCurveTo(0, h * 0.7, -len * 0.5, 0);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(1.8, len * 0.02);
    ctx.beginPath(); ctx.moveTo(-len * 0.46, 0);
    ctx.quadraticCurveTo(-len * 0.8, h * 0.24, -len * 1.05, h * 0.5); ctx.stroke();
  }
  if (anatomy.spinyDorsal) {
    ctx.lineWidth = Math.max(2.2, len * 0.028);
    for (let i = 0; i < 9; i++) {
      const x = -len * 0.36 + i * len * 0.085;
      ctx.beginPath(); ctx.moveTo(x, -h * 0.4);
      ctx.lineTo(x - len * 0.03, -h * 0.78); ctx.stroke();
    }
    // heavy gill plate
    ctx.strokeStyle = 'rgba(16,32,44,0.6)'; ctx.lineWidth = Math.max(2.6, len * 0.034);
    ctx.beginPath(); ctx.arc(len * 0.26, h * 0.02, h * 0.46, -1.15, 1.25); ctx.stroke();
  }
  if (anatomy.spines) {
    ctx.lineWidth = Math.max(2, len * 0.026);
    for (let i = 0; i < 7; i++) {
      const x = -len * 0.3 + i * len * 0.11;
      ctx.beginPath(); ctx.moveTo(x, -h * 0.34);
      ctx.lineTo(x - len * 0.07, -h * 0.92); ctx.stroke();
    }
  }
  if (anatomy.flowing) {
    ctx.globalAlpha = alpha * 0.8;
    ctx.beginPath();
    ctx.moveTo(-len * 0.4, h * 0.1);
    ctx.quadraticCurveTo(-len * 0.85, h * 0.55, -len * 0.62, h * 0.95);
    ctx.quadraticCurveTo(-len * 0.4, h * 0.55, -len * 0.24, h * 0.34);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = alpha;
  }
  if (anatomy.glow) {
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    halo.addColorStop(0, 'rgba(255,214,120,0.4)'); halo.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.85, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawSky(ctx, view) {
  const phase = phaseOf(view.state);
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE);
  g.addColorStop(0, phase.sky[0]); g.addColorStop(1, phase.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, SURFACE);
  // stars at night / dusk
  if (phase.id === 'night' || phase.id === 'dusk') {
    ctx.fillStyle = 'rgba(255,250,230,0.85)';
    for (let i = 0; i < 70; i++) {
      const x = (i * 137.5) % W, y = (i * 61.3) % 170;
      ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(view.t * 0.7 + i));
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // sun / moon
  const sx = 120 + phase.sun * 720, sy = phase.id === 'night' ? 74 : 196 - Math.sin(phase.sun * Math.PI) * 128;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
  halo.addColorStop(0, phase.glow); halo.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.globalAlpha = phase.id === 'night' ? 0.35 : 0.75;
  ctx.fillStyle = halo; ctx.fillRect(sx - 140, sy - 140, 280, 280);
  ctx.globalAlpha = 1;
  ctx.fillStyle = phase.id === 'night' ? '#eef2ff' : '#ffe9b8';
  ctx.beginPath(); ctx.arc(sx, sy, phase.id === 'night' ? 24 : 30, 0, 7); ctx.fill();
  if (phase.id === 'night') { ctx.fillStyle = phase.sky[0]; ctx.beginPath(); ctx.arc(sx + 11, sy - 6, 20, 0, 7); ctx.fill(); }
  // far hills + lighthouse silhouette
  ctx.fillStyle = mixHex(phase.sky[0], '#10202c', 0.45);
  ctx.beginPath(); ctx.moveTo(0, SURFACE);
  for (let x = 0; x <= W; x += 60) ctx.lineTo(x, SURFACE - 26 - 34 * Math.abs(Math.sin(x * 0.008 + 1.2)));
  ctx.lineTo(W, SURFACE); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mixHex(phase.sky[0], '#0a1826', 0.65);
  ctx.fillRect(858, 128, 20, 104);
  ctx.beginPath(); ctx.moveTo(852, 128); ctx.lineTo(884, 128); ctx.lineTo(868, 106); ctx.closePath(); ctx.fill();
  const lamp = 0.55 + 0.45 * Math.sin(view.t * 1.4);
  ctx.fillStyle = `rgba(255,214,140,${0.75 * lamp + 0.25})`;
  ctx.beginPath(); ctx.arc(868, 138, 7, 0, 7); ctx.fill();
  // drifting clouds
  ctx.fillStyle = 'rgba(255,246,230,0.5)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + view.t * (6 + i * 2)) % (W + 240)) - 120, cy = 36 + i * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58, 13, 0, 0, 7); ctx.ellipse(cx + 34, cy + 5, 42, 10, 0, 0, 7);
    ctx.fill();
  }
}

function drawWater(ctx, view) {
  const phase = phaseOf(view.state);
  const deep = view.state.spot === 'deep';
  const g = ctx.createLinearGradient(0, SURFACE, 0, H);
  g.addColorStop(0, phase.id === 'night' || deep ? '#17455e' : '#2b7d8c');
  g.addColorStop(0.55, deep ? '#0d2c44' : '#1b5a70');
  g.addColorStop(1, deep ? '#06182c' : '#123d52');
  ctx.fillStyle = g; ctx.fillRect(0, SURFACE, W, H - SURFACE);
  // light rays
  ctx.save();
  ctx.globalAlpha = phase.id === 'night' ? 0.05 : 0.13;
  ctx.fillStyle = '#ffe9b8';
  for (let i = 0; i < 5; i++) {
    const x = 300 + i * 150 + Math.sin(view.t * 0.4 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE); ctx.lineTo(x + 44, SURFACE); ctx.lineTo(x + 130, H); ctx.lineTo(x + 40, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // depth zone guides (the cast decision, made visible)
  ctx.font = '600 13px Georgia, serif';
  DEPTH_Y.forEach((y, i) => {
    const active = view.aimDepth === i && (view.mode === 'aim' || view.mode === 'charging');
    ctx.strokeStyle = active ? 'rgba(255,207,92,0.85)' : 'rgba(220,240,240,0.16)';
    ctx.setLineDash([7, 8]); ctx.lineWidth = active ? 2.4 : 1.2;
    ctx.beginPath(); ctx.moveTo(330, y); ctx.lineTo(W - 14, y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = active ? '#ffcf5c' : 'rgba(220,240,240,0.55)';
    ctx.fillText(DEPTH_NAMES[i].toUpperCase(), W - 118, y - 8);
  });
  // spot dressing
  if (view.state.spot === 'marsh') {
    ctx.strokeStyle = '#3f6b3a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = 350 + i * 24, sway = Math.sin(view.t * 1.1 + i * 1.7) * 9;
      ctx.beginPath(); ctx.moveTo(x, H);
      ctx.quadraticCurveTo(x + sway * 0.4, H - 90, x + sway, H - 150 - (i % 4) * 26); ctx.stroke();
    }
  }
  if (view.state.spot === 'reef') {
    ctx.fillStyle = 'rgba(46,84,104,0.96)';
    ctx.beginPath(); // the sunken bell, rim-lit so the reef reads at a glance
    ctx.moveTo(728, H); ctx.lineTo(740, H - 126); ctx.quadraticCurveTo(800, H - 178, 860, H - 126);
    ctx.lineTo(872, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,207,92,0.75)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,214,140,0.95)';
    ctx.beginPath(); ctx.arc(800, H - 132, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,140,0.55)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(756, H - 62); ctx.lineTo(844, H - 62); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(748, H - 26); ctx.lineTo(852, H - 26); ctx.stroke();
    for (let i = 0; i < 14; i++) { // coral fans
      const x = 360 + i * 44;
      ctx.strokeStyle = i % 2 ? '#e2703a' : '#d95f7a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, H);
      ctx.quadraticCurveTo(x + 12, H - 42, x + 26, H - 66 - (i % 3) * 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 10, H);
      ctx.quadraticCurveTo(x - 4, H - 34, x - 18, H - 52 - (i % 4) * 10); ctx.stroke();
    }
  }
  if (deep) { // plankton sparks
    for (let i = 0; i < 60; i++) {
      const x = (i * 173.3 + Math.sin(view.t + i) * 14) % W, y = SURFACE + 30 + ((i * 97.7) % (H - SURFACE - 50));
      ctx.fillStyle = `rgba(160,230,255,${0.25 + 0.5 * Math.abs(Math.sin(view.t * 1.6 + i * 2.1))})`;
      ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill();
    }
  }
  // kelp silhouettes + floor
  ctx.fillStyle = 'rgba(8,30,42,0.85)';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 48) ctx.lineTo(x, H - 14 - 16 * Math.abs(Math.sin(x * 0.02)));
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(16,64,58,0.9)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const x = 60 + i * 96, sway = Math.sin(view.t * 0.9 + i * 2.3) * 13;
    ctx.beginPath(); ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x - sway * 0.5, H - 80, x + sway, H - 138 - (i % 3) * 30); ctx.stroke();
  }
  // surface waves
  ctx.strokeStyle = 'rgba(240,252,248,0.75)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) {
    const y = SURFACE + Math.sin(x * 0.045 + view.t * 2.6) * 3 + Math.sin(x * 0.013 - view.t * 1.4) * 2.4;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,252,248,0.28)';
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) {
    const y = SURFACE + 12 + Math.sin(x * 0.038 - view.t * 2.1) * 3;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawPierAndAngler(ctx, view) {
  const bob = Math.sin(view.t * 1.8) * 1.6;
  // pier planks + posts
  ctx.fillStyle = '#5d4030';
  ctx.fillRect(0, SURFACE - 16 + bob * 0.3, 330, 14);
  ctx.fillStyle = '#4a3226';
  for (let x = 8; x < 330; x += 34) ctx.fillRect(x, SURFACE - 16 + bob * 0.3, 3, 14);
  for (const x of [36, 150, 262, 318]) ctx.fillRect(x, SURFACE - 4, 13, 128);
  // lantern posts with warm glow
  for (const x of [44, 316]) {
    ctx.fillStyle = '#3d2a1e'; ctx.fillRect(x, SURFACE - 118, 7, 104);
    const flick = 0.85 + 0.15 * Math.sin(view.t * 7 + x);
    const halo = ctx.createRadialGradient(x + 4, SURFACE - 128, 2, x + 4, SURFACE - 128, 74 * flick);
    halo.addColorStop(0, 'rgba(255,190,100,0.85)'); halo.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = halo; ctx.fillRect(x - 76, SURFACE - 206, 160, 160);
    ctx.fillStyle = '#ffd98c';
    ctx.beginPath(); ctx.ellipse(x + 4, SURFACE - 128, 13, 17, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a4b1f'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 9, SURFACE - 128); ctx.lineTo(x + 17, SURFACE - 128); ctx.stroke();
  }
  // crate + basket of the day's catch
  ctx.fillStyle = '#7a5a38'; ctx.fillRect(66, SURFACE - 46, 52, 30);
  ctx.strokeStyle = '#4a3226'; ctx.lineWidth = 2.4; ctx.strokeRect(66, SURFACE - 46, 52, 30);
  ctx.beginPath(); ctx.moveTo(66, SURFACE - 31); ctx.lineTo(118, SURFACE - 31); ctx.stroke();
  const inBasket = Math.min(4, view.state.basket.length);
  for (let i = 0; i < inBasket; i++) {
    ctx.fillStyle = ['#c8d6d2', '#d9903f', '#9fb8b5', '#d95f4b'][i];
    ctx.beginPath(); ctx.ellipse(80 + i * 11, SURFACE - 48, 9, 4.5, -0.5 + i * 0.3, 0, 7); ctx.fill();
  }
  // the angler
  const ax = 196, ay = SURFACE - 16 + bob * 0.3;
  const lean = view.mode === 'fight' ? Math.min(0.36, 0.08 + view.fight.tension / 260) : view.mode === 'charging' ? -0.1 : 0.04;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(-lean);
  ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  const brace = view.mode === 'fight' ? 13 : 0; // feet planted wide against the pull
  ctx.beginPath();
  ctx.moveTo(0, -52); ctx.lineTo(-11 - brace, 0);
  ctx.moveTo(0, -52); ctx.lineTo(15 + brace * 0.7, 0);
  ctx.stroke(); // legs
  ctx.fillStyle = '#b8502e'; // coat
  ctx.beginPath();
  ctx.moveTo(-17, -52); ctx.quadraticCurveTo(-19, -98, -6, -106);
  ctx.lineTo(13, -104); ctx.quadraticCurveTo(20, -78, 16, -52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c894'; ctx.beginPath(); ctx.arc(4, -118, 13, 0, 7); ctx.fill(); // head
  ctx.fillStyle = '#e8a13a'; // festival hat
  ctx.beginPath(); ctx.ellipse(4, -128, 23, 6, -0.08, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-9, -128); ctx.quadraticCurveTo(4, -150, 17, -128); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f7e3b8'; ctx.lineWidth = 6; // scarf
  ctx.beginPath(); ctx.moveTo(-4, -106); ctx.quadraticCurveTo(-26 - Math.sin(view.t * 3) * 4, -96, -34, -82); ctx.stroke();
  ctx.strokeStyle = '#8a4b1f'; ctx.lineWidth = 8; // arms to the rod grip
  ctx.beginPath(); ctx.moveTo(8, -96); ctx.lineTo(38, -84); ctx.stroke();
  ctx.restore();
  // rod, bent by tension / cast charge
  const grip = { x: ax + 38, y: ay - 84 };
  const bend = view.mode === 'fight' ? view.fight.tension / 100 : view.mode === 'charging' ? view.castPower : 0.12;
  const tip = { x: grip.x + 162 - bend * 112, y: grip.y - 100 + bend * 118 };
  ctx.strokeStyle = '#6d4a2a'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 22, grip.y + 13);
  ctx.quadraticCurveTo(grip.x + 108, grip.y - 102 + bend * 66, tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#d9c9a8'; ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 8, 8, 0, 7); ctx.fill(); // reel
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.stroke();
  view.rodTip = tip;
  return tip;
}

function drawLineAndBobber(ctx, view, tip) {
  if (!view.bobber) return;
  const b = view.bobber;
  const sag = view.mode === 'fight' ? Math.max(0, 20 - view.fight.tension * 0.24) : 34;
  ctx.strokeStyle = view.mode === 'fight' && view.fight.tension > 82 ? '#ff7a5c' : 'rgba(250,246,230,0.95)';
  ctx.lineWidth = view.mode === 'fight' ? 2 + view.fight.tension / 38 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  if (view.mode === 'fight') {
    // a loaded line is nearly straight: one taut segment, vibration at high tension
    const vib = view.fight.tension > 80 ? Math.sin(view.t * 46) * 2.2 : 0;
    ctx.quadraticCurveTo((tip.x + b.x) / 2 + vib, (tip.y + b.y) / 2 + sag * 0.4, b.x, b.y);
  } else {
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag, b.x, b.y);
  }
  ctx.stroke();
  if (view.mode !== 'fight') {
    // bobber + sinking bait line to the chosen depth
    const dip = view.nibbleDip || 0;
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff8ea';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(16,32,44,0.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(250,246,230,0.55)'; ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(b.x, b.y + dip + 6); ctx.lineTo(view.baitPos.x, view.baitPos.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffcf5c';
    ctx.beginPath(); ctx.arc(view.baitPos.x, view.baitPos.y, 4.5, 0, 7); ctx.fill();
    // ripples around the bobber
    for (let i = 0; i < 3; i++) {
      const r = ((view.t * 26 + i * 17) % 52) + 8;
      ctx.strokeStyle = `rgba(240,252,248,${0.5 - r / 130})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(b.x, SURFACE + 3, r, r * 0.24, 0, 0, 7); ctx.stroke();
    }
  }
}

function drawFightHud(ctx, view) {
  const f = view.fight;
  const sp = f.bite.species;
  // the fish on the end of the line, thrashing toward the pier
  const fx = lerp(310, 880, Math.min(1, f.distance / 118));
  // reeling hauls the fish up toward the surface as the distance closes
  const hauled = Math.max(0, Math.min(1, (118 - f.distance) / 118));
  const fy = lerp(DEPTH_Y[sp.depth], 326, hauled * 0.82)
    + Math.sin(view.t * (f.mode === 'surge' ? 9 : 3.4)) * (f.mode === 'surge' ? 20 : 8);
  view.hookedPos = { x: fx, y: fy };
  const len = 88 + f.bite.kg * 5.2;
  if (f.mode === 'surge') { // directional wake: chevrons + tail streaks, it is running away
    ctx.strokeStyle = 'rgba(190,235,240,0.75)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const wx = fx + len * 0.55 + i * 30, wy = fy + Math.sin(view.t * 9 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(wx, wy - 15); ctx.lineTo(wx + 17, wy); ctx.lineTo(wx, wy + 15);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(220,245,250,0.55)'; ctx.lineWidth = 2.6;
    for (let i = 0; i < 4; i++) {
      const wy = fy - 18 + i * 12 + Math.sin(view.t * 13 + i * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(fx + len * 0.42, wy);
      ctx.lineTo(fx + len * 0.42 + 44 + i * 16, wy + (i - 1.5) * 5);
      ctx.stroke();
    }
  }
  if (sp.rarity >= 4) { // epic aura
    const halo = ctx.createRadialGradient(fx, fy, 4, fx, fy, len);
    halo.addColorStop(0, RARITY_COLOURS[sp.rarity] + '55'); halo.addColorStop(1, 'rgba(255,207,92,0)');
    ctx.fillStyle = halo; ctx.fillRect(fx - len, fy - len, len * 2, len * 2);
  }
  // body angled against the pull, bubbles streaming off the struggle
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(f.mode === 'surge' ? 0.3 : f.mode === 'thrash' ? Math.sin(view.t * 16) * 0.22 : -0.08);
  drawFish(ctx, 0, 0, len, -1, sp, view.t * (f.mode === 'surge' ? 17 : 7));
  ctx.restore();
  ctx.strokeStyle = 'rgba(220,245,250,0.8)'; ctx.lineWidth = 1.8;
  for (let i = 0; i < 12; i++) {
    const bx2 = fx - len * 0.3 + ((i * 47 + view.t * (f.mode === 'surge' ? 130 : 55)) % (len * 1.15));
    const by2 = fy - 14 - ((i * 31 + view.t * 46) % 64);
    ctx.beginPath(); ctx.arc(bx2, by2, 2.4 + (i % 3) * 1.7, 0, 7); ctx.stroke();
  }
  // the hook itself, ringed at the mouth where the line lands
  ctx.strokeStyle = '#ffcf5c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(fx - len * 0.52, fy + len * 0.05, 9, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffcf5c';
  ctx.beginPath(); ctx.arc(fx - len * 0.52, fy + len * 0.05, 3.4, 0, 7); ctx.fill();
  view.hookedMouth = { x: fx - len * 0.52, y: fy + len * 0.05 };
  // splash where the line meets the water
  ctx.strokeStyle = 'rgba(240,252,248,0.8)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const a = -0.4 - i * 0.35, r = 16 + Math.sin(view.t * 12 + i) * 7;
    ctx.beginPath();
    ctx.moveTo(fx - 30, SURFACE + 2);
    ctx.lineTo(fx - 30 + Math.cos(a) * r, SURFACE + 2 + Math.sin(a) * r);
    ctx.stroke();
  }
  // tension + stamina bars, big enough to read at thumbnail size
  const bx = 262, bw = 500, by = H - 62;
  ctx.fillStyle = 'rgba(10,26,38,0.86)';
  ctx.beginPath(); ctx.roundRect(bx - 18, by - 54, bw + 36, 108, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,92,0.55)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.font = '700 19px Georgia, serif'; ctx.fillStyle = '#f7ead0';
  ctx.fillText(`${sp.name} · ${f.bite.kg.toFixed(1)} kg`, bx, by - 27);
  ctx.font = 'italic 600 13.5px Georgia, serif'; ctx.fillStyle = '#bcd3d8';
  ctx.fillText(FIGHT_STYLE_TEXT[f.style] || '', bx, by - 44);
  const modeText = { rest: 'RESTING — REEL!  (hold SPACE)', telegraph: 'IT GATHERS ITSELF…', surge: 'IT RUNS — EASE OFF!', thrash: 'THRASHING — feather the line' }[f.mode];
  ctx.fillStyle = f.mode === 'surge' ? '#ff9a7a' : f.mode === 'rest' ? '#9fe8a8' : '#ffcf5c';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText(modeText, bx + bw - ctx.measureText(modeText).width, by - 27);
  // tension track with green/amber/red zones
  const zones = [[0, 0.34, '#3f7a4a'], [0.34, 0.82, '#7fae4c'], [0.82, 1, '#c23b2a']];
  for (const [a, b, c] of zones) { ctx.fillStyle = c; ctx.fillRect(bx + a * bw, by - 14, (b - a) * bw, 21); }
  ctx.fillStyle = '#fff8ea';
  ctx.fillRect(bx + (f.tension / 100) * bw - 3.5, by - 20, 7, 33);
  ctx.font = '600 14px Georgia, serif'; ctx.fillStyle = '#cfe0da';
  ctx.fillText('LINE TENSION', bx, by + 21);
  // stamina
  ctx.fillStyle = '#274b63'; ctx.fillRect(bx + 150, by + 9, bw - 150, 11);
  ctx.fillStyle = '#6db3e8';
  ctx.fillRect(bx + 150, by + 9, (bw - 150) * Math.max(0, f.stamina / f.staminaMax), 11);
  ctx.fillStyle = '#cfe0da'; ctx.fillText('FISH STAMINA', bx + 150, by + 37);
  ctx.fillText(`DISTANCE ${Math.max(0, Math.round(f.distance))}m`, bx, by + 37);
}

function drawWeatherFx(ctx, view) {
  const w = view.state.weather.id;
  if (w === 'rain') {
    ctx.strokeStyle = 'rgba(200,230,245,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = (i * 113.7 + view.t * 260) % W, y = (i * 71.3 + view.t * 520) % SURFACE;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240,252,248,0.4)';
    for (let i = 0; i < 16; i++) {
      const x = (i * 173.9) % W, r = ((view.t * 30 + i * 13) % 26) + 4;
      ctx.beginPath(); ctx.ellipse(x, SURFACE + 6 + (i % 4) * 9, r, r * 0.22, 0, 0, 7); ctx.stroke();
    }
  }
  if (w === 'fog') {
    for (let i = 0; i < 4; i++) {
      const y = 120 + i * 52 + Math.sin(view.t * 0.5 + i) * 8;
      const g = ctx.createLinearGradient(0, y - 26, 0, y + 26);
      g.addColorStop(0, 'rgba(225,238,240,0)'); g.addColorStop(0.5, 'rgba(225,238,240,0.34)'); g.addColorStop(1, 'rgba(225,238,240,0)');
      ctx.fillStyle = g; ctx.fillRect(0, y - 26, W, 52);
    }
  }
  if (w === 'golden') {
    ctx.fillStyle = 'rgba(255,170,70,0.14)'; ctx.fillRect(0, 0, W, H);
  }
}

export function drawScene(ctx, view) {
  drawSky(ctx, view);
  drawWater(ctx, view);
  // ambient fish shadows drifting at their depths (hotspot ripples)
  for (const s of view.shadows) {
    drawFish(ctx, s.x, s.y, s.len, s.dir, s.species, view.t * 5 + s.phase, 0.5);
    if (s.hotspot) {
      ctx.strokeStyle = `rgba(255,207,92,${0.45 + 0.35 * Math.sin(view.t * 4)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(s.x, SURFACE + 4, 46, 10, 0, 0, 7); ctx.stroke();
      ctx.font = '700 12px Georgia, serif'; ctx.fillStyle = '#ffcf5c';
      ctx.fillText('FEEDING RIPPLE', s.x - 44, SURFACE - 12);
    }
  }
  const tip = drawPierAndAngler(ctx, view);
  if (view.mode === 'fight' && view.fight) {
    drawFightHud(ctx, view);
    view.bobber = view.hookedMouth || { x: view.hookedPos.x - 34, y: view.hookedPos.y - 6 };
    drawLineAndBobber(ctx, view, tip);
  } else {
    drawLineAndBobber(ctx, view, tip);
  }
  // approaching fish during the wait
  if (view.approach) {
    const a = view.approach;
    drawFish(ctx, a.x, a.y, 62 + a.bite.kg * 3.6, a.dir, a.bite.species, view.t * 6, 0.92);
  }
  // particles (splashes, sparkles)
  for (const p of view.particles) {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawWeatherFx(ctx, view);
  // the bite, impossible to miss
  if (view.mode === 'bite' && view.bobber) {
    const pulse = 1 + Math.sin(view.t * 18) * 0.14;
    ctx.save();
    ctx.translate(view.bobber.x, SURFACE - 64);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff8ea'; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.fillStyle = '#fff8ea'; ctx.font = '900 38px Georgia, serif';
    ctx.textAlign = 'center'; ctx.fillText('!', 0, 14); ctx.textAlign = 'left';
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,248,234,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(view.bobber.x, SURFACE + 4, 54 + Math.sin(view.t * 14) * 8, 13, 0, 0, 7); ctx.stroke();
  }
  // cast power sweep
  if (view.mode === 'charging') {
    const bx = 330, bw = 400, by = 96;
    ctx.fillStyle = 'rgba(10,26,38,0.82)';
    ctx.beginPath(); ctx.roundRect(bx - 16, by - 36, bw + 32, 76, 14); ctx.fill();
    ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = '#f7ead0';
    ctx.fillText(`CAST POWER — release into the ${DEPTH_NAMES[view.aimDepth]}`, bx, by - 14);
    ctx.fillStyle = '#274b63'; ctx.fillRect(bx, by, bw, 17);
    const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, '#7fae4c'); grad.addColorStop(0.72, '#ffcf5c'); grad.addColorStop(1, '#e2703a');
    ctx.fillStyle = grad; ctx.fillRect(bx, by, bw * view.castPower, 17);
    ctx.fillStyle = '#fff8ea'; ctx.fillRect(bx + bw * 0.72 - 2, by - 5, 4, 27);
    ctx.font = '600 12px Georgia, serif'; ctx.fillStyle = '#cfe0da';
    ctx.fillText('gold tick = feeding-ripple range', bx, by + 34);
    // projected landing point against the ripples, live while charging
    const landX = 430 + view.castPower * 470;
    ctx.strokeStyle = '#ffcf5c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(landX, SURFACE + 4, 34, 9, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([4, 6]); ctx.strokeStyle = 'rgba(255,207,92,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(landX, SURFACE + 8); ctx.lineTo(landX, DEPTH_Y[view.aimDepth]); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '700 13px Georgia, serif'; ctx.fillStyle = '#ffcf5c';
    ctx.fillText('LANDS HERE', landX - 36, SURFACE - 16);
  }
  // banner message
  if (view.banner && view.bannerT > 0) {
    ctx.globalAlpha = Math.min(1, view.bannerT);
    ctx.font = '700 30px Georgia, serif';
    const w = ctx.measureText(view.banner).width;
    ctx.fillStyle = 'rgba(10,26,38,0.78)';
    ctx.beginPath(); ctx.roundRect(W / 2 - w / 2 - 22, 34, w + 44, 52, 14); ctx.fill();
    ctx.fillStyle = '#ffdf9e';
    ctx.fillText(view.banner, W / 2 - w / 2, 70);
    ctx.globalAlpha = 1;
  }
}

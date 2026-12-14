// Lantern Tide — game controller: modes (aim, charge, cast, wait, bite,
// fight, caught, ledger), keyboard + mouse input, HUD and ledger panels,
// and the ?shot= staging that poses real game states for screenshots.

import {
  createFestival, phaseOf, rodOf, spotOf, rollBite, biteTiming, hookGrade,
  startFight, fightStep, landCatch, spendCast, endDay, sellBasket,
  buyRod, buyBait, unlockSpot, questProgress, autopilotCast, autopilotShop, pushLog,
} from './engine.js';
import { SPECIES, SPOTS, RODS, BAITS, QUESTS, DAY_QUOTAS, CASTS_PER_DAY, RARITY_NAMES, RARITY_COLOURS } from './data.js';
import { drawScene, drawFish, W, H, DEPTH_Y, DEPTH_NAMES } from './render.js';
import { initAudio, toggleMute, isMuted, sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261214);
const shot = params.get('shot');

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const panel = document.getElementById('panel');

let state = createFestival(seed);
let tab = 'log';

const view = {
  state, t: 0, mode: 'title', aimDepth: 1, castPower: 0,
  bobber: null, baitPos: { x: 700, y: DEPTH_Y[1] }, nibbleDip: 0,
  fight: null, approach: null, shadows: [], particles: [],
  banner: '', bannerT: 0, rodTip: { x: 390, y: 150 }, hookedPos: { x: 700, y: 442 },
};
let castAnim = null;      // {t, fromX, fromY, toX, hotspot}
let waitPlan = null;      // {bite, nibbleAt[], biteAt, t, hotspot}
let biteAt = 0;           // view.t when the true bite struck
let powerDir = 1;
let holding = false;
let reelClickT = 0;

function banner(text, seconds = 2.2) { view.banner = text; view.bannerT = seconds; }

function splash(x, y, n = 16, colour = '#eaf6f2') {
  for (let i = 0; i < n; i++) {
    view.particles.push({
      x, y, vx: (Math.random() - 0.5) * 150, vy: -60 - Math.random() * 130,
      r: 1.6 + Math.random() * 2.6, life: 0.9, colour,
    });
  }
}
function sparkle(x, y, n = 22) {
  for (let i = 0; i < n; i++) {
    view.particles.push({
      x: x + (Math.random() - 0.5) * 130, y: y + (Math.random() - 0.5) * 80,
      vx: (Math.random() - 0.5) * 40, vy: -24 - Math.random() * 40,
      r: 1.8 + Math.random() * 2.4, life: 1.2, colour: '#ffcf5c',
    });
  }
}

// Ambient fish shadows at this spot, one of them under a feeding ripple.
function refreshShadows() {
  const here = SPECIES.filter((s) => s.spot === state.spot);
  view.shadows = [];
  for (let i = 0; i < 6; i++) {
    const sp = here[Math.floor(state.rng() * here.length)];
    view.shadows.push({
      species: sp, x: 420 + state.rng() * 470, y: DEPTH_Y[sp.depth] + (state.rng() - 0.5) * 46,
      len: 52 + state.rng() * 46, dir: state.rng() < 0.5 ? 1 : -1,
      speed: 14 + state.rng() * 22, phase: state.rng() * 7, hotspot: false,
    });
  }
  const lucky = view.shadows[Math.floor(state.rng() * view.shadows.length)];
  lucky.hotspot = true;
}
refreshShadows();

// ---- HUD + panels ----------------------------------------------------------
function basketValue() { return state.basket.reduce((s, f) => s + f.value, 0); }

function renderHud() {
  const phase = phaseOf(state);
  document.getElementById('hud-day').innerHTML =
    `Day <b>${state.day}</b>/3 · ${phase.name}<br><span class="hud-label">${state.weather.name} · market ×${state.marketMul}</span>`;
  const quota = DAY_QUOTAS[state.day - 1];
  document.getElementById('quota-label').textContent =
    `Day ${state.day} quota — ${state.dayValue} / ${quota}c of catch`;
  document.getElementById('quota-fill').style.width = `${Math.min(100, (state.dayValue / quota) * 100)}%`;
  document.getElementById('hud-coins').innerHTML = `<b>${state.coins}c</b><br><span class="hud-label">coins</span>`;
  document.getElementById('hud-basket').innerHTML =
    `<b>${state.basket.length} fish</b> · ${basketValue()}c<br><span class="hud-label">in the basket</span>`;
  document.getElementById('hud-casts').textContent =
    '●'.repeat(state.castsLeft) + '○'.repeat(CASTS_PER_DAY - state.castsLeft);
  renderPickers();
  renderPanel();
}

function renderPickers() {
  document.getElementById('spot-picker').innerHTML = SPOTS.map((s, i) => {
    const unlocked = state.unlockedSpots.includes(s.id);
    return `<button type="button" class="spot-btn ${state.spot === s.id ? 'active' : ''} ${unlocked ? '' : 'locked'}"
      data-spot="${s.id}" title="${s.blurb}">
      <b>${i + 1}. ${s.name}</b><small>${unlocked ? s.depth : `locked · unlock ${s.unlock}c`}</small></button>`;
  }).join('');
  document.getElementById('bait-picker').innerHTML = BAITS.map((b) => `
    <button type="button" class="bait-btn ${state.bait === b.id ? 'active' : ''}" data-bait="${b.id}" title="${b.note}">
      <b>${b.name}</b> <small>×${state.baitStock[b.id] || 0}</small></button>`).join('');
  const rod = rodOf(state);
  document.getElementById('rod-chip').innerHTML =
    `Rod in hand: <b>${rod.name}</b> <small>power ×${rod.power} · line ×${rod.line} · drag ×${rod.drag} — ${state.weather.name}: ${state.weather.note}</small>`;
  for (const el of document.querySelectorAll('[data-spot]')) el.onclick = () => chooseSpot(el.dataset.spot);
  for (const el of document.querySelectorAll('[data-bait]')) el.onclick = () => { state.bait = el.dataset.bait; renderHud(); };
}

function renderPanel() {
  for (const el of document.querySelectorAll('#tabs button')) el.classList.toggle('active', el.dataset.tab === tab);
  if (tab === 'log') {
    panel.innerHTML = `<h4>Day log — what the day was worth</h4>` + state.log.map((l) =>
      `<p class="log-line ${l.kind}"><span class="when">Day ${l.day} · ${l.phase}</span>${l.line}</p>`).join('');
  } else if (tab === 'journal') {
    const found = Object.keys(state.journal).length;
    panel.innerHTML = `<h4>Species journal — ${found} of 24 recorded</h4><div class="journal-grid">` +
      SPECIES.map((sp) => {
        const rec = state.journal[sp.id];
        const spot = SPOTS.find((s) => s.id === sp.spot).name;
        return rec
          ? `<div class="journal-cell"><b><span class="rarity-dot" style="background:${RARITY_COLOURS[sp.rarity]}"></span>${sp.name}</b>
             <small>${RARITY_NAMES[sp.rarity]} · caught ×${rec.count} · best ${rec.heaviest.toFixed(1)} kg<br>${spot} · ${DEPTH_NAMES[sp.depth]}</small></div>`
          : `<div class="journal-cell unknown"><b><span class="rarity-dot" style="background:${RARITY_COLOURS[sp.rarity]}"></span>???</b>
             <small>${RARITY_NAMES[sp.rarity]} · ${spot}<br>${sp.phases.join('/')} · ${DEPTH_NAMES[sp.depth]}</small></div>`;
      }).join('') + `</div><p class="panel-note">Hints name the spot, hours and depth. Bait matters too.</p>`;
  } else if (tab === 'market') {
    const rodRows = RODS.map((r) => {
      const owned = state.ownedRods.includes(r.id);
      return `<div class="shop-row"><div class="grow"><b>${r.name}</b>
        <small>power ×${r.power} · line ×${r.line} · drag ×${r.drag} — ${r.note}</small></div>
        ${owned ? `<span class="owned">${state.rod === r.id ? 'in hand' : 'owned'}</span>`
                : `<button type="button" data-buy-rod="${r.id}" ${state.coins < r.price ? 'disabled' : ''}>${r.price}c</button>`}</div>`;
    }).join('');
    const baitRows = BAITS.map((b) => `
      <div class="shop-row"><div class="grow"><b>${b.name} ×5</b><small>stock ${state.baitStock[b.id] || 0} — ${b.note}</small></div>
      <button type="button" data-buy-bait="${b.id}" ${state.coins < b.price * 5 ? 'disabled' : ''}>${b.price * 5}c</button></div>`).join('');
    panel.innerHTML = `<h4>Lantern market — sell, then upgrade</h4>
      <div class="shop-row"><div class="grow"><b>Sell the basket</b>
      <small>${state.basket.length} fish worth ${basketValue()}c at market ×${state.marketMul}</small></div>
      <button type="button" id="btn-sell" ${state.basket.length ? '' : 'disabled'}>Sell ${basketValue()}c</button></div>
      <h4>Rods — gear changes the cast and the fight</h4>${rodRows}
      <h4>Bait — match it to the fish you want</h4>${baitRows}`;
    const sell = document.getElementById('btn-sell');
    if (sell) sell.onclick = () => { const got = sellBasket(state); if (got) sfx.coin(); renderHud(); };
    for (const el of panel.querySelectorAll('[data-buy-rod]')) el.onclick = () => {
      if (buyRod(state, el.dataset.buyRod)) { sfx.coin(); banner(`The ${rodOf(state).name} is yours`); } renderHud();
    };
    for (const el of panel.querySelectorAll('[data-buy-bait]')) el.onclick = () => {
      if (buyBait(state, el.dataset.buyBait, 5)) sfx.coin(); renderHud();
    };
  } else {
    panel.innerHTML = `<h4>Festival ledger — ${state.questsDone.length} of 12 quests</h4>` + QUESTS.map((q) => {
      const done = state.questsDone.includes(q.id);
      const prog = Math.min(q.goal, questProgress(state, q));
      return `<div class="quest-row ${done ? 'done' : ''}"><span class="reward">+${q.reward}c</span>
        <b>${done ? '✓ ' : ''}${q.name}</b><br><small>${q.text} — ${prog}/${q.goal}</small>
        <div class="quest-track"><div class="quest-fill" style="width:${(prog / q.goal) * 100}%"></div></div></div>`;
    }).join('');
  }
}

function chooseSpot(spotId) {
  if (view.mode === 'fight' || view.mode === 'waiting' || view.mode === 'bite') return;
  if (state.unlockedSpots.includes(spotId)) {
    state.spot = spotId;
    refreshShadows();
    banner(spotOf(state).name);
  } else if (unlockSpot(state, spotId)) {
    sfx.quest(); refreshShadows(); banner(`${spotOf(state).name} unlocked`);
  } else {
    sfx.denied();
    const spot = SPOTS.find((s) => s.id === spotId);
    banner(`${spot.name} needs ${spot.unlock}c — sell fish first`);
  }
  renderHud();
}

// ---- overlays --------------------------------------------------------------
function showOverlay(html) { overlay.innerHTML = `<div class="overlay-card">${html}</div>`; overlay.classList.add('show'); }
function hideOverlay() { overlay.classList.remove('show'); overlay.innerHTML = ''; }

function showTitle() {
  view.mode = 'title';
  showOverlay(`
    <h2>LANTERN TIDE</h2>
    <p class="spec">Read-the-bite tension reeling across 24 species, 4 spots, 4 weathers and a 12-quest ledger.</p>
    <ul>
      <li><b>Three festival days.</b> Each day: 14 casts of light and a coin quota of catch. Meet the last day and one more to win.</li>
      <li><b>Spots and times matter.</b> Dawn, noon, dusk and night each feed different fish; fog and golden hour wake the rare ones. Aim your depth with W/S.</li>
      <li><b>Read the bite.</b> Nibbles are lies — strike only on the red <b>!</b>, fast for a perfect hook.</li>
      <li><b>Fight with tension.</b> Reel while it rests, ease off when it runs, or the line snaps. Sell, upgrade your rod and bait, fill the journal.</li>
    </ul>
    <button class="big-btn" id="btn-start" type="button">Light the lanterns</button>`);
  document.getElementById('btn-start').onclick = () => {
    initAudio(); hideOverlay(); view.mode = 'aim';
    banner('Day 1 — quota 190c. Cast into a feeding ripple!');
    renderHud();
  };
}

function showHelp() {
  const prev = view.mode;
  showOverlay(`
    <h3>How to fish the Lantern Tide</h3>
    <ul>
      <li><b>Aim:</b> W/S (or mouse) picks Surface / Mid-water / Deep. The gold FEEDING RIPPLE marks a hotspot — land the bobber there for rarer fish.</li>
      <li><b>Cast:</b> hold SPACE to charge, release to throw. The gold tick is ripple range.</li>
      <li><b>Hook:</b> small dips are nibbles — striking scares the fish. On the red <b>!</b> press SPACE within half a second for a PERFECT hook (tired fish, low tension).</li>
      <li><b>Fight:</b> hold SPACE to reel in the green tension zone. When it telegraphs and RUNS, let go or the line snaps; slack too long and it shakes free.</li>
      <li><b>Ledger:</b> sell the basket, buy rods and bait, unlock spots, chase the 12 quests and all 24 journal species — including The Old Lantern Koi on the last night.</li>
    </ul>
    <button class="big-btn" id="btn-close-help" type="button">Back to the water</button>`);
  document.getElementById('btn-close-help').onclick = () => { hideOverlay(); view.mode = prev === 'title' ? 'title' : 'aim'; };
}

function showCaught(bite, grade, questsDone) {
  view.mode = 'caught';
  const sp = bite.species;
  const rec = state.journal[sp.id];
  showOverlay(`
    <span class="rarity-tag" style="background:${RARITY_COLOURS[sp.rarity]};color:#16303e">${RARITY_NAMES[sp.rarity]}${grade === 'perfect' ? ' · Perfect hook' : ''}</span>
    <canvas class="caught-fish" id="caught-canvas" width="360" height="150"></canvas>
    <h3>${sp.name}</h3>
    <p class="payoff">+${bite.value}c · ${state.basket.length} FISH${state.dayValue >= DAY_QUOTAS[state.day - 1] ? ' · QUOTA MET' : ''}</p>
    <p class="spec">${bite.kg.toFixed(1)} kg · worth ${bite.value}c · journal ×${rec.count}${rec.count === 1 ? ' · NEW SPECIES!' : ''}</p>
    ${questsDone.map((q) => `<p class="spec">Quest complete: <b>${q.name}</b> (+${q.reward}c)</p>`).join('')}
    <p>Day ${state.day} quota: <b>${state.dayValue} / ${DAY_QUOTAS[state.day - 1]}c</b>${state.dayValue >= DAY_QUOTAS[state.day - 1] ? ' — QUOTA CROSSED!' : ''} · basket now <b>${state.basket.length} fish</b> · ${state.castsLeft} casts of light left</p>
    <button class="big-btn" id="btn-continue" type="button">${state.castsLeft > 0 ? 'Cast again' : 'Close the day ledger'}</button>`);
  const c = document.getElementById('caught-canvas').getContext('2d');
  drawFish(c, 180, 78, 240, 1, sp, 1.2);
  document.getElementById('btn-continue').onclick = () => { hideOverlay(); afterCast(); };
}

function showDayLedger(result) {
  const quota = DAY_QUOTAS[state.day - 1];
  showOverlay(`
    <h3>Day ${state.day} ledger — ${result.met ? 'quota met!' : 'quota missed'}</h3>
    <table class="ledger-table">
      <tr><td>Fish landed today</td><td>${state.dayCatch}</td></tr>
      <tr><td>Catch value vs quota</td><td>${state.dayValue}c / ${quota}c</td></tr>
      <tr><td>Basket sold at the market</td><td>+${result.sold}c</td></tr>
      <tr><td>Coins in purse</td><td>${state.coins}c</td></tr>
      <tr><td>Journal</td><td>${Object.keys(state.journal).length} / 24 species</td></tr>
      <tr><td>Quests</td><td>${state.questsDone.length} / 12</td></tr>
    </table>
    <p class="spec">${state.day < 3
      ? `Tomorrow the quota rises to ${DAY_QUOTAS[state.day]}c. Upgrade before you sleep — the market tab is open.`
      : 'The last lantern burns low. The festival judges the whole ledger now.'}</p>
    <button class="big-btn" id="btn-sleep" type="button">${state.day < 3 ? `Sleep — begin day ${state.day + 1}` : 'See the festival verdict'}</button>`);
  document.getElementById('btn-sleep').onclick = () => {
    hideOverlay();
    endDay(state);
    refreshShadows();
    if (state.finished) { showFestivalEnd(); renderHud(); return; }
    view.mode = 'aim';
    banner(`Day ${state.day} — ${state.weather.name}, quota ${DAY_QUOTAS[state.day - 1]}c`);
    renderHud();
  };
}

function showFestivalEnd() {
  view.mode = 'ended';
  const met = state.quotasMet.filter(Boolean).length;
  showOverlay(`
    <h3>${state.won ? 'The festival is yours' : 'The tide keeps its secrets'}</h3>
    <div class="grade-letter">${state.grade.split(' ')[0]}</div>
    <p class="spec">${state.grade} · quotas met ${met}/3</p>
    <table class="ledger-table">
      <tr><td>Fish landed</td><td>${state.stats.landed} (perfect hooks ${state.stats.perfect})</td></tr>
      <tr><td>Heaviest fish</td><td>${state.stats.heaviest.toFixed(1)} kg</td></tr>
      <tr><td>Journal</td><td>${Object.keys(state.journal).length} / 24 species</td></tr>
      <tr><td>Quests complete</td><td>${state.questsDone.length} / 12</td></tr>
      <tr><td>Coins earned</td><td>${state.earned}c</td></tr>
      <tr><td>Lines snapped / fish escaped</td><td>${state.stats.snapped} / ${state.stats.escaped}</td></tr>
    </table>
    <button class="big-btn" id="btn-again" type="button">Fish another festival</button>`);
  document.getElementById('btn-again').onclick = () => location.search = `?seed=${Math.floor(Math.random() * 1e9)}`;
}

// ---- cast flow -------------------------------------------------------------
function beginCharge() {
  if (view.mode !== 'aim') return;
  if ((state.baitStock[state.bait] || 0) <= 0) {
    const any = BAITS.find((b) => (state.baitStock[b.id] || 0) > 0);
    if (!any) { banner('Out of bait — the market sells more'); sfx.denied(); tab = 'market'; renderHud(); return; }
    state.bait = any.id;
    banner(`Switched to ${any.name}`);
    renderHud();
  }
  view.mode = 'charging';
  view.castPower = 0;
  powerDir = 1;
}

function releaseCast() {
  if (view.mode !== 'charging') return;
  state.baitStock[state.bait] -= 1;
  const landX = 430 + view.castPower * 470;
  const hot = view.shadows.find((s) => s.hotspot && Math.abs(s.x - landX) < 62 && s.species.depth === view.aimDepth);
  castAnim = { t: 0, fromX: view.rodTip.x, fromY: view.rodTip.y, toX: landX, hotspot: Boolean(hot) };
  view.mode = 'flying';
  sfx.cast();
  renderHud();
}

function bobberLands() {
  const landX = castAnim.toX;
  view.bobber = { x: landX, y: 248 };
  view.baitPos = { x: landX, y: DEPTH_Y[view.aimDepth] };
  splash(landX, 250, 18);
  sfx.splash();
  const bite = rollBite(state, view.aimDepth, castAnim.hotspot);
  const timing = biteTiming(state);
  const nibbleAt = [];
  for (let i = 0; i < timing.nibbles; i++) nibbleAt.push(timing.wait * (0.3 + 0.55 * (i + state.rng()) / Math.max(1, timing.nibbles)));
  waitPlan = { bite, nibbleAt, biteAt: timing.wait, t: 0, hotspot: castAnim.hotspot, nibbleIdx: 0 };
  view.approach = { bite, x: Math.min(W - 70, landX + 330), y: DEPTH_Y[bite.species.depth], dir: -1 };
  view.mode = 'waiting';
  if (castAnim.hotspot) banner('Into the feeding ripple…', 1.4);
}

function pressAction() {
  initAudio();
  if (view.mode === 'aim') beginCharge();
  else if (view.mode === 'waiting') {
    if (view.nibbleDip > 2) { // struck at a nibble: the fish bolts, cast spent
      state.stats.stolen += 1;
      pushLog(state, 'Struck at a nibble — the fish bolted.', 'bad');
      banner('That was only a nibble!');
      sfx.escape();
      finishCast();
    } else { // reel in early, bait kept
      state.baitStock[state.bait] += 1;
      view.bobber = null; view.approach = null; waitPlan = null;
      view.mode = 'aim';
      banner('Reeled in — cast again', 1.2);
      renderHud();
    }
  } else if (view.mode === 'bite') {
    const grade = hookGrade(view.t - biteAt, false);
    if (grade === 'stolen') { stealBait(); return; }
    view.fight = startFight(state, waitPlan.bite, grade);
    view.approach = null;
    view.mode = 'fight';
    splash(view.bobber.x, 250, 26);
    sfx.hook();
    banner(grade === 'perfect' ? 'PERFECT HOOK!' : 'Hooked!', 1.5);
    if (grade === 'perfect') sparkle(view.bobber.x, 300);
  }
}

function stealBait() {
  state.stats.stolen += 1;
  pushLog(state, 'Too slow — the bait was stolen.', 'bad');
  banner('Too slow: bait stolen');
  sfx.escape();
  finishCast();
}

function finishCast() {
  view.bobber = null; view.approach = null; view.fight = null; waitPlan = null; view.nibbleDip = 0;
  spendCast(state);
  refreshShadows();
  afterCast();
}

function afterCast() {
  renderHud();
  if (state.castsLeft > 0) { view.mode = 'aim'; return; }
  // day over: sell, show the ledger, sleep into the next day
  const quota = DAY_QUOTAS[state.day - 1];
  const met = state.dayValue >= quota;
  const sold = sellBasket(state);
  sfx.dayEnd();
  view.mode = 'ledger';
  showDayLedger({ met, sold });
  renderHud();
}

function resolveFight(result) {
  const fight = view.fight;
  const bite = fight.bite;
  if (result === 'landed') {
    const questsDone = landCatch(state, bite, fight.grade);
    sfx.caught(bite.species.rarity);
    if (questsDone.length) setTimeout(() => sfx.quest(), 450);
    sparkle(300, 220, 30);
    view.bobber = null; view.fight = null; waitPlan = null;
    spendCast(state);
    refreshShadows();
    renderHud();
    showCaught(bite, fight.grade, questsDone);
  } else if (result === 'snapped') {
    state.stats.snapped += 1;
    pushLog(state, `Line snapped on a ${bite.species.name} (${bite.kg.toFixed(1)} kg)!`, 'bad');
    banner('LINE SNAPPED!');
    sfx.snap();
    splash(view.hookedPos.x - 30, 250, 24);
    finishCast();
  } else {
    state.stats.escaped += 1;
    pushLog(state, `A ${bite.species.name} shook free at ${Math.round(fight.distance)}m.`, 'bad');
    banner('It shook free…');
    sfx.escape();
    finishCast();
  }
}

// ---- per-frame update ------------------------------------------------------
function update(dt) {
  view.t += dt;
  if (view.bannerT > 0) view.bannerT -= dt;
  for (const s of view.shadows) {
    s.x += s.dir * s.speed * dt;
    if (s.x > W - 60) s.dir = -1;
    if (s.x < 370) s.dir = 1;
  }
  view.particles = view.particles.filter((p) => {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt * 1.1;
    return p.life > 0;
  });

  if (view.mode === 'charging') {
    // rods cast differently: stronger rods charge faster and reach the far ripples sooner
    view.castPower += powerDir * dt * (0.82 + rodOf(state).power * 0.24);
    if (view.castPower >= 1) { view.castPower = 1; powerDir = -1; }
    if (view.castPower <= 0) { view.castPower = 0; powerDir = 1; }
  } else if (view.mode === 'flying' && castAnim) {
    castAnim.t += dt / 0.72;
    const k = Math.min(1, castAnim.t);
    view.bobber = {
      x: castAnim.fromX + (castAnim.toX - castAnim.fromX) * k,
      y: castAnim.fromY + (248 - castAnim.fromY) * k - Math.sin(k * Math.PI) * 130,
    };
    view.baitPos = { x: view.bobber.x, y: view.bobber.y + 26 };
    if (k >= 1) bobberLands();
  } else if (view.mode === 'waiting' && waitPlan) {
    waitPlan.t += dt;
    view.nibbleDip = Math.max(0, view.nibbleDip - dt * 26);
    if (waitPlan.nibbleIdx < waitPlan.nibbleAt.length && waitPlan.t >= waitPlan.nibbleAt[waitPlan.nibbleIdx]) {
      waitPlan.nibbleIdx += 1;
      view.nibbleDip = 7;
      sfx.nibble();
      splash(view.bobber.x, 250, 5);
    }
    if (view.approach) { // the fish circles in toward the bait
      const a = view.approach;
      const tx = view.baitPos.x + 74, ty = view.baitPos.y;
      a.x += (tx - a.x) * Math.min(1, dt * 0.85);
      a.y += (ty - a.y) * Math.min(1, dt * 1.4) + Math.sin(view.t * 3.2) * 0.35;
    }
    if (waitPlan.t >= waitPlan.biteAt) {
      view.mode = 'bite';
      biteAt = view.t;
      view.nibbleDip = 13;
      splash(view.bobber.x, 250, 30);
      sfx.bite();
    }
  } else if (view.mode === 'bite') {
    view.nibbleDip = 13 + Math.sin(view.t * 20) * 3;
    if (view.approach) view.approach.x += (view.baitPos.x + 46 - view.approach.x) * dt * 3;
    if (view.t - biteAt > 1.05) stealBait();
  } else if (view.mode === 'fight' && view.fight) {
    const before = view.fight.mode;
    const result = fightStep(state, view.fight, holding, dt);
    if (view.fight.mode !== before && view.fight.mode === 'surge') sfx.surge();
    if (holding) {
      reelClickT -= dt;
      if (reelClickT <= 0) { sfx.reelClick(); reelClickT = 0.09; }
      if (Math.random() < dt * 7) splash(view.hookedPos.x - 30, 250, 3);
    }
    if (result !== 'fighting') resolveFight(result);
  }
}

let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  if (!shot) update(dt);
  document.body.classList.toggle('fighting', view.mode === 'fight');
  drawScene(ctx, view);
  requestAnimationFrame(frame);
}

// ---- input -----------------------------------------------------------------
function pressDown() {
  if (view.mode === 'aim' || view.mode === 'waiting' || view.mode === 'bite') pressAction();
  holding = true;
}
function pressUp() {
  holding = false;
  if (view.mode === 'charging') releaseCast();
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  if (e.code === 'Space') { e.preventDefault(); pressDown(); }
  else if (key === 'w' || e.key === 'ArrowUp') view.aimDepth = Math.max(0, view.aimDepth - 1);
  else if (key === 's' || e.key === 'ArrowDown') view.aimDepth = Math.min(2, view.aimDepth + 1);
  else if (['1', '2', '3', '4'].includes(key)) chooseSpot(SPOTS[Number(key) - 1].id);
  else if (key === 'q' || key === 'e') {
    const i = BAITS.findIndex((b) => b.id === state.bait);
    state.bait = BAITS[(i + (key === 'e' ? 1 : BAITS.length - 1)) % BAITS.length].id;
    renderHud();
  } else if (key === 'h') showHelp();
  else if (key === 'm') toggleSound();
  else if (key === 'enter') {
    const btn = overlay.querySelector('.big-btn');
    if (btn) btn.click();
  }
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') pressUp(); });
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); pressDown(); });
window.addEventListener('pointerup', pressUp);
canvas.addEventListener('pointermove', (e) => {
  if (view.mode !== 'aim' && view.mode !== 'charging') return;
  const rect = canvas.getBoundingClientRect();
  const y = ((e.clientY - rect.top) / rect.height) * H;
  view.aimDepth = y < 382 ? 0 : y < 502 ? 1 : 2;
});
document.querySelectorAll('#tabs button').forEach((el) => {
  el.onclick = () => { tab = el.dataset.tab; renderPanel(); };
});
function toggleSound() {
  initAudio();
  document.getElementById('btn-mute').textContent = toggleMute() ? '✕' : '♪';
}
document.getElementById('btn-mute').onclick = toggleSound;
document.getElementById('btn-help').onclick = showHelp;

// ---- screenshot staging: real states, posed -------------------------------
// Each shot plays real casts through the engine first (journal, log, basket
// and coins are genuinely earned), then poses the decisive moment.
// Shared cover/landing sequence: the same earned festival, the same trophy
// fish — frame 1 fights it, frame 4 lands it (basket +1, quota crossed).
function trophySequence() {
  for (let d = 0; d < 2; d++) {
    autopilotShop(state);
    while (state.castsLeft > 0) autopilotCast(state, 'patient');
    endDay(state);
  }
  autopilotShop(state);
  for (let i = 0; i < 11; i++) autopilotCast(state, 'patient');
  state.spot = state.unlockedSpots.includes('deep') ? 'deep' : state.spot;
  state.bait = 'dough';
  view.aimDepth = 1;
  let bite = rollBite(state, 1, true);
  const trophy = (b) => b.species.rarity >= 3 && b.kg >= 3 && !['turtle', 'frogfish'].includes(b.species.id);
  for (let i = 0; i < 200 && !trophy(bite); i++) bite = rollBite(state, 1, true);
  return bite;
}

function stageShot(name) {
  hideOverlay();
  if (name === 'cover') {
    const bite = trophySequence();
    view.fight = startFight(state, bite, 'perfect');
    for (let i = 0; i < 150; i++) fightStep(state, view.fight, view.fight.mode === 'rest', 1 / 30);
    view.fight.mode = 'surge'; view.fight.tension = 88; view.fight.distance = 44;
    view.mode = 'fight';
    view.t = 12.4;
    tab = 'log';
  } else if (name === 'bite') {
    for (let i = 0; i < 6; i++) autopilotCast(state, 'patient');
    view.aimDepth = 1;
    const bite = rollBite(state, 1, true);
    waitPlan = { bite, nibbleAt: [], biteAt: 0, t: 0, hotspot: true, nibbleIdx: 0 };
    view.bobber = { x: 742, y: 248 };
    view.baitPos = { x: 742, y: DEPTH_Y[1] };
    view.approach = { bite, x: 806, y: DEPTH_Y[1] + 6, dir: -1 };
    view.mode = 'bite';
    view.nibbleDip = 13;
    view.t = 7.8;
    splash(742, 250, 26);
    tab = 'log';
  } else if (name === 'journal') {
    autopilotShop(state);
    for (let i = 0; i < 14; i++) autopilotCast(state, 'patient');
    endDay(state);
    autopilotShop(state);
    for (let i = 0; i < 11; i++) autopilotCast(state, 'patient');
    view.aimDepth = 1;
    const bite = rollBite(state, 1, false);
    view.bobber = { x: 700, y: 248 };
    view.baitPos = { x: 700, y: DEPTH_Y[1] };
    view.approach = { bite, x: 792, y: DEPTH_Y[1], dir: -1 };
    view.mode = 'waiting';
    view.t = 21.6;
    tab = 'journal';
  } else if (name === 'landing') {
    // The cover's trophy, landed: same specimen, basket +1, quota crossed,
    // landing card over the market tab.
    const bite = trophySequence();
    view.t = 5.2;
    tab = 'market';
    const questsDone = landCatch(state, bite, 'perfect');
    spendCast(state);
    splash(360, 250, 30);
    sparkle(360, 210, 26);
    showCaught(bite, 'perfect', questsDone);
  }
  refreshShadows();
  renderHud();
  drawScene(ctx, view);
  window.__shotReady = true;
}

// ---- boot ------------------------------------------------------------------
if (shot) stageShot(shot);
else { renderHud(); showTitle(); }
requestAnimationFrame(frame);

// Lantern Tide — pure game engine: seeded RNG, bite table, hook timing,
// the tension fight, market, quests and the festival win/lose ledger.
// No DOM in here, so the same code drives the browser game, the screenshot
// staging and the headless autopilot self-test.

import { SPECIES, SPOTS, RODS, BAITS, QUESTS, WEATHERS, PHASES, DAY_QUOTAS, CASTS_PER_DAY } from './data.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createFestival(seed = 7) {
  const rng = mulberry32(seed);
  const state = {
    seed, rng,
    day: 1, castsLeft: CASTS_PER_DAY, castsUsed: 0,
    coins: 60, earned: 0, basket: [], dayValue: 0, dayCatch: 0,
    spot: 'pier', rod: 'bamboo', ownedRods: ['bamboo'],
    bait: 'worm', baitStock: { crumb: 6, worm: 10, dough: 3, minnow: 0, shrimp: 0 },
    unlockedSpots: ['pier'],
    journal: {},            // speciesId -> {count, heaviest}
    log: [],                // newest first, human lines for the day log
    stats: { perfect: 0, landed: 0, snapped: 0, escaped: 0, stolen: 0, heaviest: 0,
             marshCatch: 0, reefCatch: 0, nightCatch: 0, rare4: 0, oldkoi: 0, perch: 0 },
    questsDone: [],
    weather: WEATHERS[0], weatherNext: null, marketMul: 1,
    quotasMet: [], finished: false, won: false, grade: '',
  };
  rollDayWeather(state);
  pushLog(state, `Day 1 of the Lantern Festival. Quota: ${DAY_QUOTAS[0]} coins of catch.`);
  return state;
}

export function phaseOf(state) {
  const idx = Math.min(3, Math.floor((state.castsUsed / CASTS_PER_DAY) * 4));
  return PHASES[idx];
}

export function rodOf(state) { return RODS.find((r) => r.id === state.rod); }
export function spotOf(state) { return SPOTS.find((s) => s.id === state.spot); }

function rollDayWeather(state) {
  const r = state.rng();
  state.weather = r < 0.42 ? WEATHERS[0] : r < 0.66 ? WEATHERS[1] : r < 0.84 ? WEATHERS[2] : WEATHERS[3];
  state.weatherNext = WEATHERS[Math.floor(state.rng() * WEATHERS.length)];
  state.marketMul = Math.round((0.85 + state.rng() * 0.5) * 100) / 100;
}

export function pushLog(state, line, kind = 'info') {
  state.log.unshift({ line, kind, day: state.day, phase: phaseOf(state).name });
  if (state.log.length > 40) state.log.pop();
}

// ---- the bite table -------------------------------------------------------
// Weight = spot match, phase match, depth match, bait affinity, weather
// rarity lift. A cast into a hotspot ripple multiplies the rare end.
export function biteWeights(state, depthZone, hotspot = false) {
  const phase = phaseOf(state).id;
  const out = [];
  for (const sp of SPECIES) {
    if (sp.spot !== state.spot) continue;
    let w = Math.pow(0.33, sp.rarity - 1) * 100;
    w *= sp.phases.includes(phase) ? 1.6 : 0.12;
    w *= sp.depth === depthZone ? 1.9 : Math.abs(sp.depth - depthZone) === 1 ? 0.55 : 0.18;
    w *= sp.bait === state.bait ? 2.3 : 0.75;
    if (sp.rarity >= 3) w *= state.weather.rare * (hotspot ? 1.9 : 1);
    if (sp.id === 'oldkoi') w *= state.day === 3 ? 1.15 : 0.08; // legend stirs on the last night
    out.push({ sp, w });
  }
  return out;
}

export function rollBite(state, depthZone, hotspot = false) {
  const table = biteWeights(state, depthZone, hotspot);
  const total = table.reduce((s, e) => s + e.w, 0);
  let roll = state.rng() * total;
  let picked = table[table.length - 1].sp;
  for (const e of table) { roll -= e.w; if (roll <= 0) { picked = e.sp; break; } }
  const kg = Math.round((picked.kg[0] + Math.pow(state.rng(), 1.4) * (picked.kg[1] - picked.kg[0])) * 10) / 10;
  const sizeFrac = (kg - picked.kg[0]) / Math.max(0.01, picked.kg[1] - picked.kg[0]);
  const value = Math.max(2, Math.round(picked.price * (0.55 + sizeFrac * 1.15) * state.marketMul));
  return { species: picked, kg, value, sizeFrac };
}

// Seconds until the real bite, and how many fake nibbles tease first.
export function biteTiming(state) {
  const speed = state.weather.bite;
  return {
    nibbles: Math.floor(state.rng() * 3.4),
    wait: (1.6 + state.rng() * 3.4) / speed,
  };
}

// Hook press delay after the true bite -> grade. Reading, not mashing:
// pressing during a nibble scares the fish off entirely.
export function hookGrade(delaySec, duringNibble) {
  if (duringNibble) return 'scared';
  if (delaySec <= 0.5) return 'perfect';
  if (delaySec <= 1.05) return 'good';
  return 'stolen';
}

// ---- the tension fight ----------------------------------------------------
// distance 100 (far) -> 0 (landed). tension 0..100; the line snaps when
// tension pins at the top, the fish escapes if it runs the spool dry.
// Fish behaviour cycles rest -> telegraph -> surge -> thrash, so the player
// reels in the rests and eases off through the runs.
// Fight signatures: each family fights its own way, so gear and reading
// adapt per fish — divers haul for cover, runners explode sideways,
// heavies lean on the line without pause, thrashers shake the hook.
export function fightStyleOf(species) {
  if (['grouper', 'catfish', 'turtle', 'frogfish'].includes(species.id)) return 'diver';
  if (['sword', 'tuna', 'trevally', 'mackerel'].includes(species.id)) return 'runner';
  if (['ray', 'oldkoi', 'koi'].includes(species.id)) return 'heavy';
  if (['pike', 'eel', 'bass', 'salmon'].includes(species.id)) return 'thrasher';
  return 'steady';
}
export const FIGHT_STYLE_TEXT = {
  diver: 'dives for cover — keep it off the bottom',
  runner: 'explosive runs — drag earns its keep',
  heavy: 'dead weight — steady pressure tires it',
  thrasher: 'shakes the hook — feather, never force',
  steady: 'honest fight — reel the rests',
};

export function startFight(state, bite, grade) {
  const rod = rodOf(state);
  return {
    bite, grade, style: fightStyleOf(bite.species),
    distance: 86 + bite.species.fight * 0.16,
    tension: grade === 'perfect' ? 22 : 38,
    stamina: bite.species.fight * (grade === 'perfect' ? 0.78 : 1),
    staminaMax: bite.species.fight,
    mode: 'rest', modeT: 1.1 + state.rng() * 0.8,
    snapT: 0, t: 0, rod,
    events: [],
  };
}

export function fightStep(state, fight, reeling, dt) {
  const sp = fight.bite.species;
  const rod = fight.rod;
  fight.t += dt;
  fight.modeT -= dt;
  if (fight.modeT <= 0) {
    if (fight.mode === 'rest') { fight.mode = 'telegraph'; fight.modeT = 0.65; fight.events.push('telegraph'); }
    else if (fight.mode === 'telegraph') { fight.mode = 'surge'; fight.modeT = (0.9 + state.rng() * 0.9) * (fight.style === 'runner' ? 0.7 : fight.style === 'diver' ? 1.18 : 1); fight.events.push('surge'); }
    else if (fight.mode === 'surge') { fight.mode = 'thrash'; fight.modeT = 0.7; fight.events.push('thrash'); }
    else { fight.mode = 'rest'; fight.modeT = (1.2 + state.rng() * 1.1) * (fight.stamina < fight.staminaMax * 0.35 ? 1.7 : 1); fight.events.push('rest'); }
  }
  const tired = fight.stamina <= 0;
  const styleMul = { diver: 1.04, runner: 1.16, heavy: 0.94, thrasher: 1.0, steady: 1.0 }[fight.style];
  const surgeForce = fight.mode === 'surge' ? sp.surge * styleMul * (tired ? 0.35 : 1) : 0;
  const thrashForce = fight.mode === 'thrash'
    ? sp.surge * (fight.style === 'thrasher' ? 0.68 : 0.45) * Math.sin(fight.t * 22) : 0;
  const heavyLean = fight.style === 'heavy' && !tired ? 3.5 : 0; // constant dead-weight pressure

  if (reeling) {
    const gain = (7.4 * rod.power) * (tired ? 1.55 : 1) * (fight.mode === 'rest' ? 1.15 : 0.55);
    fight.distance -= gain * dt;
    fight.tension += (33 + surgeForce * 40 + thrashForce * 10 + heavyLean) * dt / rod.drag;
    if (fight.tension > 34 && fight.tension < 86) fight.stamina -= 9.5 * dt; // green-zone pressure tires it
  } else {
    fight.tension -= 46 * rod.drag * dt;
    fight.distance += surgeForce * 10.5 * dt;             // a run takes line
    fight.stamina = Math.min(fight.staminaMax, fight.stamina + 2.2 * dt);
  }
  fight.tension = Math.max(0, Math.min(100, fight.tension));
  fight.distance = Math.max(0, fight.distance);

  if (fight.tension >= 99.5) fight.snapT += dt; else fight.snapT = Math.max(0, fight.snapT - dt * 2);
  if (fight.snapT > 0.38 / rod.line) return 'snapped';
  if (fight.distance >= 128) return 'escaped';
  if (fight.distance <= 0) return 'landed';
  if (fight.t > 75) return 'escaped';
  return 'fighting';
}

// ---- landing, market, quests, days ---------------------------------------
export function landCatch(state, bite, grade) {
  const sp = bite.species;
  state.basket.push({ speciesId: sp.id, name: sp.name, kg: bite.kg, value: bite.value, rarity: sp.rarity });
  state.dayValue += bite.value;
  state.dayCatch += 1;
  state.stats.landed += 1;
  if (grade === 'perfect') state.stats.perfect += 1;
  state.stats.heaviest = Math.max(state.stats.heaviest, bite.kg);
  if (state.spot === 'marsh') state.stats.marshCatch += 1;
  if (state.spot === 'reef') state.stats.reefCatch += 1;
  if (phaseOf(state).id === 'night') state.stats.nightCatch += 1;
  if (sp.rarity >= 4) state.stats.rare4 += 1;
  if (sp.id === 'oldkoi') state.stats.oldkoi += 1;
  if (sp.id === 'perch') state.stats.perch += 1;
  const rec = state.journal[sp.id] || { count: 0, heaviest: 0 };
  const isNew = rec.count === 0;
  rec.count += 1; rec.heaviest = Math.max(rec.heaviest, bite.kg);
  state.journal[sp.id] = rec;
  pushLog(state, `${grade === 'perfect' ? 'Perfect hook! ' : ''}${sp.name} — ${bite.kg.toFixed(1)} kg, worth ${bite.value}c${isNew ? ' · NEW in journal' : ''}`, 'catch');
  return checkQuests(state);
}

export function questProgress(state, quest) {
  const s = state.stats;
  switch (quest.metric) {
    case 'dayCatch': return state.dayCatch;
    case 'species': return Object.keys(state.journal).length;
    case 'earned': return state.earned;
    default: return s[quest.metric] ?? 0;
  }
}

export function checkQuests(state) {
  const done = [];
  for (const q of QUESTS) {
    if (state.questsDone.includes(q.id)) continue;
    if (questProgress(state, q) >= q.goal) {
      state.questsDone.push(q.id);
      state.coins += q.reward;
      pushLog(state, `Quest complete: ${q.name} (+${q.reward}c)`, 'quest');
      done.push(q);
    }
  }
  return done;
}

export function sellBasket(state) {
  const total = state.basket.reduce((s, f) => s + f.value, 0);
  state.coins += total;
  state.earned += total;
  state.basket = [];
  if (total > 0) pushLog(state, `Sold the basket at the lantern market: +${total}c`, 'market');
  checkQuests(state);
  return total;
}

export function buyRod(state, rodId) {
  const rod = RODS.find((r) => r.id === rodId);
  if (!rod || state.ownedRods.includes(rodId) || state.coins < rod.price) return false;
  state.coins -= rod.price;
  state.ownedRods.push(rodId);
  state.rod = rodId;
  pushLog(state, `Bought the ${rod.name}.`, 'market');
  return true;
}

export function buyBait(state, baitId, packs = 5) {
  const bait = BAITS.find((b) => b.id === baitId);
  const cost = bait.price * packs;
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.baitStock[baitId] = (state.baitStock[baitId] || 0) + packs;
  return true;
}

export function unlockSpot(state, spotId) {
  const spot = SPOTS.find((s) => s.id === spotId);
  if (!spot || state.unlockedSpots.includes(spotId) || state.coins < spot.unlock) return false;
  state.coins -= spot.unlock;
  state.unlockedSpots.push(spotId);
  state.spot = spotId;
  pushLog(state, `Unlocked ${spot.name}.`, 'quest');
  return true;
}

// One cast spent (whether it landed, snapped or was stolen).
export function spendCast(state) {
  state.castsLeft -= 1;
  state.castsUsed += 1;
  if (state.castsUsed === Math.floor(CASTS_PER_DAY / 2) && state.weatherNext) {
    state.weather = state.weatherNext;
    pushLog(state, `The weather turns: ${state.weather.name}. ${state.weather.note}`, 'info');
  }
  return state.castsLeft <= 0;
}

export function endDay(state) {
  const quota = DAY_QUOTAS[state.day - 1];
  const met = state.dayValue >= quota;
  state.quotasMet.push(met);
  const sold = sellBasket(state);
  pushLog(state, `Day ${state.day} ledger: ${state.dayCatch} fish, ${state.dayValue}c of catch vs ${quota}c quota — ${met ? 'MET' : 'MISSED'}.`, met ? 'quest' : 'bad');
  if (state.day >= 3) {
    state.finished = true;
    const metCount = state.quotasMet.filter(Boolean).length;
    state.won = metCount >= 2 && state.quotasMet[2];
    state.grade = state.stats.oldkoi > 0 && metCount === 3 ? 'S — Legend of the Lanterns'
      : metCount === 3 ? 'A — Festival Champion'
      : state.won ? 'B — Lantern Keeper'
      : metCount === 1 ? 'C — Honest Fisher' : 'D — The fish send their regards';
  } else {
    state.day += 1;
    state.castsLeft = CASTS_PER_DAY;
    state.castsUsed = 0;
    state.dayValue = 0;
    state.dayCatch = 0;
    rollDayWeather(state);
    pushLog(state, `Day ${state.day}: ${state.weather.name}, market ×${state.marketMul}. Quota ${DAY_QUOTAS[state.day - 1]}c.`, 'info');
  }
  return { met, quota, sold };
}

// ---- autopilot (self-test + screenshot staging) ---------------------------
// A patient reader: picks depth/bait for the spot, hooks on the true bite,
// reels in rests and eases through surges. The reckless twin mashes.
export function autopilotCast(state, style = 'patient') {
  const depth = style === 'patient' ? bestDepthFor(state) : Math.floor(state.rng() * 3);
  if ((state.baitStock[state.bait] || 0) <= 0) {
    const any = BAITS.find((b) => (state.baitStock[b.id] || 0) > 0);
    if (!any) { spendCast(state); return 'no-bait'; }
    state.bait = any.id;
  }
  state.baitStock[state.bait] -= 1;
  const bite = rollBite(state, depth, style === 'patient' && state.rng() < 0.45);
  const grade = style === 'patient'
    ? hookGrade(0.18 + state.rng() * 0.55, false)
    : hookGrade(state.rng() * 1.5, state.rng() < 0.3);
  if (grade === 'scared' || grade === 'stolen') {
    state.stats.stolen += 1;
    pushLog(state, grade === 'scared' ? 'Struck at a nibble — the fish bolted.' : 'Too slow: bait stolen.', 'bad');
    spendCast(state);
    return grade;
  }
  const fight = startFight(state, bite, grade);
  let result = 'fighting';
  let guard = 0;
  while (result === 'fighting' && guard++ < 4000) {
    const reeling = style === 'patient'
      ? fight.mode === 'rest' || fight.mode === 'telegraph' || (fight.mode === 'thrash' && fight.tension < 55)
      : true; // reckless: never eases off
    result = fightStep(state, fight, reeling && fight.tension < (style === 'patient' ? 88 : 200), 1 / 30);
  }
  if (result === 'landed') landCatch(state, bite, grade);
  else if (result === 'snapped') { state.stats.snapped += 1; pushLog(state, `Line snapped on a ${bite.species.name}!`, 'bad'); }
  else { state.stats.escaped += 1; pushLog(state, `A ${bite.species.name} shook free.`, 'bad'); }
  spendCast(state);
  return result;
}

export function bestDepthFor(state) {
  let best = 1, bestScore = -1;
  for (let d = 0; d < 3; d++) {
    const score = biteWeights(state, d).reduce((s, e) => s + e.w * e.sp.price, 0);
    if (score > bestScore) { bestScore = score; best = d; }
  }
  return best;
}

// Patient shopper between days: unlock spots, upgrade rod, restock bait.
export function autopilotShop(state) {
  sellBasket(state);
  for (const spot of SPOTS) if (!state.unlockedSpots.includes(spot.id) && state.coins > spot.unlock + 80) unlockSpot(state, spot.id);
  const nextRod = RODS.find((r) => !state.ownedRods.includes(r.id));
  if (nextRod && state.coins > nextRod.price + 60) buyRod(state, nextRod.id);
  for (const bait of BAITS) if ((state.baitStock[bait.id] || 0) < 6) buyBait(state, bait.id, 6);
  // Fish where the money is, with the bait that spot loves.
  const best = [...state.unlockedSpots].pop();
  state.spot = best;
  const fav = { pier: 'dough', marsh: 'minnow', reef: 'shrimp', deep: 'minnow' }[state.spot];
  if ((state.baitStock[fav] || 0) > 0) state.bait = fav;
}

export function autopilotFestival(seed, style = 'patient') {
  const state = createFestival(seed);
  while (!state.finished) {
    autopilotShop(state);
    while (state.castsLeft > 0) autopilotCast(state, style);
    endDay(state);
  }
  return state;
}

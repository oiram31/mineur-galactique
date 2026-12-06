// Simulation de l'économie : rejoue le joueur actif et le joueur occasionnel avec config.js.
// Usage : node tools/simulation.mjs
import { CONFIG as C } from '../js/config.js';
import * as E from '../js/economy.js';
import * as G from '../js/game.js';
import { newState } from '../js/state.js';
import { checkAchievements } from '../js/achievements.js';
import { formatDuration } from '../js/format.js';

// ---------- Le joueur « achète toujours l'achat le plus rentable » ----------
function candidates(s, tapsPerSec) {
  const list = [];
  const base = G.pps(s);
  const income = base + tapsPerSec * G.tapValue(s);
  // applique l'achat, mesure le gain de revenu, puis annule
  const tryGain = (cost, apply, undo, buy) => {
    apply();
    const gain = G.pps(s) + tapsPerSec * G.tapValue(s) - income;
    undo();
    if (gain > 0) list.push({ cost, gain, buy });
  };
  for (let i = 0; i < s.gens.length; i++) {
    if (!s.seen[i]) continue;
    tryGain(G.genCost(s, i), () => s.gens[i]++, () => s.gens[i]--, () => G.buyGen(s, i, 1));
    for (let j = 0; j < 3; j++) if (G.techAvailable(s, i, j)) {
      tryGain(E.techCost(i, j), () => { s.techs[i][j] = true; }, () => { s.techs[i][j] = false; }, () => G.buyTech(s, i, j));
    }
  }
  tryGain(E.drillCost(s.drill), () => s.drill++, () => s.drill--, () => G.buyDrill(s, 1));
  C.tapUpgrades.forEach((u, k) => {
    if (!s.tapUps[k]) tryGain(u.cost, () => { s.tapUps[k] = true; }, () => { s.tapUps[k] = false; }, () => G.buyTapUp(s, k));
  });
  return { list, income };
}

// Achète tant que le meilleur achat (temps d'attente + retour sur investissement) est abordable
function buyBest(s, tapsPerSec, log) {
  let bought = 0;
  for (let guard = 0; guard < 5000; guard++) {
    const { list, income } = candidates(s, tapsPerSec);
    if (!list.length) break;
    let best = null, bestScore = Infinity;
    for (const c of list) {
      const score = Math.max(0, c.cost - s.ore) / Math.max(income, 1e-9) + c.cost / c.gain;
      if (score < bestScore) { bestScore = score; best = c; }
    }
    if (best.cost > s.ore) break;
    best.buy();
    bought++;
  }
  if (bought && log) log();
  return bought;
}

function buyAtelier(s) {
  // achète l'amélioration la moins chère tant que possible
  for (;;) {
    let best = null;
    for (const a of C.atelier) {
      const c = G.atelierNextCost(s, a.id);
      if (c !== null && c <= s.dust && (!best || c < best.c)) best = { id: a.id, c };
    }
    if (!best) return;
    G.buyAtelier(s, best.id);
  }
}

// ---------- Joueur actif : 3 taps/s sans s'arrêter, première partie ----------
function simulateActive() {
  const s = newState(0);
  const taps = 3, out = { layers: {}, reveals: {}, firstDrone: null, maxGap: 0 };
  let t = 0, lastBuy = 0;
  G.on('layer', l => { if (sim === 'active') out.layers[l] ??= t; });
  G.on('reveal', i => { if (sim === 'active') out.reveals[i] ??= t; });
  while (t < 4 * 3600 && s.maxLayerRun < 4) {
    G.addOre(s, taps * G.tapValue(s));
    G.tick(s, 1);
    t++;
    if (t % 5 === 0) checkAchievements(s);
    buyBest(s, taps, () => {
      if (out.firstDrone === null && s.gens[0] > 0) out.firstDrone = t;
      if (t < 90 * 60 && t - lastBuy > out.maxGap) { out.maxGap = t - lastBuy; out.maxGapAt = t; } lastBuy = t;
    });
  }
  return out;
}

// ---------- Joueur occasionnel : 4 sessions de 9 min par jour ----------
const SESSIONS = [8, 12.5, 18, 22]; // heures de début
const SESSION_LEN = 9 * 60;
function simulateCasual(maxGalaxy = 5, maxDays = 150) {
  const s = newState(0);
  const taps = 2;
  const out = { firstJump: null, firstJumpCrystals: 0, layers: {}, galaxies: {}, catchUp: [] };
  let clock = SESSIONS[0] * 3600;
  s.lastSeen = clock * 1000;
  let runStart = 0, prevRunLayerTimes = null, runLayerTimes = {};
  G.on('layer', l => {
    if (sim !== 'casual') return;
    const key = `${s.galaxy}-${l}`;
    out.layers[key] ??= clock / 86400;
    runLayerTimes[l] ??= clock - runStart;
  });
  for (let day = 0; day < maxDays && s.galaxy <= maxGalaxy; day++) {
    for (const h of SESSIONS) {
      const start = day * 86400 + h * 3600;
      // gains hors ligne
      const { gain } = G.computeOffline(s, start * 1000);
      G.addOre(s, gain);
      clock = start;
      for (let k = 0; k < SESSION_LEN; k++) {
        G.addOre(s, taps * G.tapValue(s));
        G.tick(s, 1);
        clock++;
        if (k % 10 === 0) { checkAchievements(s); buyBest(s, taps); }
        if (G.wormholeOpen(s) && s.galaxy <= maxGalaxy) {
          out.galaxies[s.galaxy] = clock / 86400;
          G.wormhole(s);
          buyAtelier(s);
          runStart = clock; runLayerTimes = {}; prevRunLayerTimes = null;
          if (s.galaxy > maxGalaxy) break;
        } else if (G.jumpUnlocked(s) && G.jumpIsGood(s)) {
          if (out.firstJump === null) { out.firstJump = clock / 86400; out.firstJumpCrystals = G.jumpGain(s); }
          // rattrapage : temps pour retrouver la couche max de la partie précédente
          if (prevRunLayerTimes) {
            const target = Math.max(...Object.keys(prevRunLayerTimes).map(Number));
            if (runLayerTimes[target] !== undefined) out.catchUp.push(runLayerTimes[target] / prevRunLayerTimes[target]);
          }
          prevRunLayerTimes = runLayerTimes;
          G.jump(s);
          buyAtelier(s);
          buyBest(s, taps);
          runStart = clock; runLayerTimes = {};
        }
      }
      s.lastSeen = clock * 1000;
      if (s.galaxy > maxGalaxy) break;
    }
  }
  return { out, s };
}

let sim = 'active';
const active = simulateActive();
sim = 'casual';
const { out: casual } = simulateCasual();

// ---------- Rapport ----------
const rows = [];
// « jour N » = le N-ième jour de jeu : 1,3 jour écoulé tombe le jour 2
const dayNum = v => (v === undefined || v === null ? v : Math.floor(v) + 1);
const check = (label, value, target, unit) => {
  const ok = value !== null && value !== undefined && Math.abs(value - target) <= 0.25 * target;
  rows.push({ label, value, target, unit, ok });
};
check('Premier drone (min)', active.firstDrone / 60, 1, 'min');
check('Couche 2 (min)', active.layers[1] / 60, 3, 'min');
check('Couche 3 (min)', active.layers[2] / 60, 20, 'min');
check('Couche 4 (min)', active.layers[3] / 60, 60, 'min');
check('Couche 5 (min)', active.layers[4] / 60, 120, 'min');
check('Premier saut (jour)', dayNum(casual.firstJump), 2, 'j');
check('Couche 6 (jour)', dayNum(casual.layers['1-5']), 4, 'j');
check('Couche 7 (jour)', dayNum(casual.layers['1-6']), 7, 'j');
check('Couche 8 (jour)', dayNum(casual.layers['1-7']), 9, 'j');
check('Couche 9 (jour)', dayNum(casual.layers['1-8']), 12, 'j');
check('Couche 10 / galaxie 1 (jour)', dayNum(casual.galaxies[1]), 16, 'j');

const fmt = v => (v === undefined || v === null ? '—' : v.toFixed(1));
console.log('\n| Moment | Obtenu | Cible | OK |\n| --- | --- | --- | --- |');
for (const r of rows) console.log(`| ${r.label} | ${fmt(r.value)} | ${r.target} | ${r.ok ? '✅' : '❌'} |`);
// « Premier drone : moins de 1 min » : une valeur plus basse est acceptée
console.log('\nGénérateurs dévoilés (joueur actif) :', Object.entries(active.reveals).map(([i, t]) => `${+i + 1}e ${formatDuration(t)}`).join(', '));
console.log('Plus long écart entre deux achats avant 1 h 30 (actif, cible ≤ 3 min) :', formatDuration(active.maxGap), 'à', formatDuration(active.maxGapAt));
console.log('Premier saut : cristaux gagnés =', casual.firstJumpCrystals);
const g = casual.galaxies;
console.log('Galaxies terminées (jour) :', Object.entries(g).map(([k, v]) => `G${k} j${v.toFixed(1)}`).join(', '));
for (let k = 2; k <= 5; k++) if (g[k] && g[k - 1]) console.log(`  durée galaxie ${k} : ${(g[k] - g[k - 1]).toFixed(1)} j (cible 10 à 20)`);
const cu = casual.catchUp;
if (cu.length) { const sorted = [...cu].sort((a, b) => a - b); console.log(`Rattrapage après saut (${cu.length} sauts) : partie suivante ${(100 * (1 - sorted[Math.floor(cu.length / 2)])).toFixed(0)} % plus rapide en médiane, ${(100 * (1 - sorted.at(-1))).toFixed(0)} % au pire (cible ≥ 30 %)`); console.log('  détail :', cu.map(x => (100 * (1 - x)).toFixed(0) + ' %').join(' ')); }
const failed = rows.filter(r => !r.ok && !(r.label.startsWith('Premier drone') && r.value < 1));
console.log(failed.length ? `\n${failed.length} cible(s) hors des 25 %.` : '\nToutes les cibles sont à 25 % près.');

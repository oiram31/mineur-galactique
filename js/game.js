// Logique de jeu : boucle, achats, saut, trou de ver. Sans affichage (tourne aussi dans Node).
import { CONFIG as C } from './config.js';
import * as E from './economy.js';

// ---------- Petit bus d'événements (l'interface, les missions et les succès s'y abonnent) ----------
const listeners = {};
export function on(name, fn) { (listeners[name] ??= []).push(fn); }
export function emit(name, data) { for (const fn of listeners[name] ?? []) fn(data); }

// ---------- Lecture de l'Atelier et des pouvoirs ----------
export function atelierLevel(s, id) { return s.atelier[id] || 0; }
export function atelierDef(id) { return C.atelier.find(a => a.id === id); }
export function hasPower(s, p) { return s.powers.includes(p); }

export function discount(s) { return atelierLevel(s, 'negociateur') * atelierDef('negociateur').discount; }
export function mods(s) { return E.galaxyMods(s.galaxy); }

export function achievementCount(s) { return Object.keys(s.achievements).length; }
export function achBonus(s) { return atelierLevel(s, 'resonance') ? atelierDef('resonance').achBonus : C.achievementBonus; }

export function effectMult(s) {
  return (s.effects.rush > 0 ? C.meteor.effects[0].mult : 1) * (s.effects.turbo > 0 ? C.shop.turbo.mult : 1);
}

export function depth(s) { return E.depthFromOre(s.oreRun); }
export function layer(s) { return E.layerIndex(depth(s), mods(s).depthMult); }

export function globalMult(s, withEffects = true) {
  return E.globalMult({
    layer: layer(s), crystals: s.crystals, achievements: achievementCount(s), achBonus: achBonus(s),
    darkMatter: s.darkMatter, effects: withEffects ? effectMult(s) : 1,
  }) * mods(s).yield;
}

export function techCount(s, i) { return s.techs[i].filter(Boolean).length; }
export function genPps(s, i, mult = globalMult(s)) { return E.genProduction(i, s.gens[i], techCount(s, i)) * mult; }

// Production par seconde (avec ou sans les bonus en cours)
export function pps(s, withEffects = true) {
  const mult = globalMult(s, withEffects);
  let total = 0;
  for (let i = 0; i < s.gens.length; i++) total += genPps(s, i, mult);
  return total;
}

export function tapPct(s) { return C.tapUpgrades.reduce((a, u, i) => a + (s.tapUps[i] ? u.pct : 0), 0); }

export function tapValue(s) {
  const gloves = atelierLevel(s, 'gants') ? atelierDef('gants').mult : 1;
  const frenzy = s.effects.frenzy > 0 ? C.meteor.effects[2].mult : 1;
  return ((1 + s.drill) * globalMult(s) + tapPct(s) * pps(s)) * gloves * frenzy;
}

export function genCost(s, i, n = 1) { return E.genCost(i, s.gens[i], n, discount(s), mods(s).costMult); }
export function genMax(s, i) { return E.maxAffordable(i, s.gens[i], s.ore, discount(s), mods(s).costMult); }

export function offlineRate(s) {
  if (hasPower(s, 'offlineMax')) return 1 * mods(s).offlineMult;
  const lvl = atelierLevel(s, 'rendement');
  return (lvl ? atelierDef('rendement').rates[lvl - 1] : C.offline.rate) * mods(s).offlineMult;
}
export function offlineCapSeconds(s) {
  if (hasPower(s, 'offlineMax')) return 24 * 3600;
  const lvl = atelierLevel(s, 'batteries');
  return (lvl ? atelierDef('batteries').hours[lvl - 1] : C.offline.capHours) * 3600;
}

export function canAutoBuy(s) { return atelierLevel(s, 'automate') > 0 || hasPower(s, 'autobuy'); }

// ---------- Gain de minerai ----------
export function addOre(s, amount) {
  if (!(amount > 0)) return;
  const before = layer(s), d0 = depth(s);
  s.ore += amount; s.oreRun += amount; s.oreGalaxy += amount; s.oreLife += amount;
  s.today.ore += amount;
  const d = depth(s);
  s.today.depthGain += d - d0;
  if (d > s.stats.maxDepth) s.stats.maxDepth = d;
  const after = layer(s);
  if (after > before) {
    s.maxLayerRun = Math.max(s.maxLayerRun, after);
    if (after > s.stats.maxLayer) s.stats.maxLayer = after;
    emit('layer', after);
  }
}

// Gain immédiat de N secondes de production (au moins `minTaps` taps)
export function grantSeconds(s, seconds, minTaps = 0) {
  const amount = Math.max(pps(s, false) * seconds, minTaps * tapValue(s));
  addOre(s, amount);
  return amount;
}

// Avancée dans la galaxie en cours, de 0 (début) à 1 (Cœur stellaire atteint)
export function galaxyProgress(s) {
  const n = C.layers.length - 1;
  return Math.min(1, (layer(s) + E.layerProgress(depth(s), mods(s).depthMult)) / n);
}

// Avancée dans tout le jeu (les 5 galaxies), de 0 à 1
export function gameProgress(s) {
  const total = C.galaxies.length;
  if (s.galaxy > total) return 1;
  return (s.galaxy - 1 + s.galaxyBest) / total;
}

// ---------- Boucle logique ----------
let autoBuyTimer = 0;
export function tick(s, dt) {
  if (!(dt > 0)) return;
  addOre(s, pps(s) * dt);
  s.galaxyBest = Math.max(s.galaxyBest, galaxyProgress(s));
  for (const k of Object.keys(s.effects)) s.effects[k] = Math.max(0, s.effects[k] - dt);
  s.stats.playTime += dt;
  s.today.playTime += dt;
  // un générateur se dévoile dès qu'on a eu la moitié de son prix
  for (let i = 0; i < s.gens.length; i++) if (!s.seen[i] && s.ore >= genCost(s, i) / 2) { s.seen[i] = true; emit('reveal', i); }
  if (s.autoBuy && canAutoBuy(s) && (autoBuyTimer += dt) >= 0.5) { autoBuyTimer = 0; autoBuyStep(s); }
}

// ---------- Taps ----------
const recentTaps = [];
export function tap(s, now = Date.now()) {
  while (recentTaps.length && now - recentTaps[0] > 1000) recentTaps.shift();
  if (recentTaps.length >= C.tapCapPerSecond) return 0;
  recentTaps.push(now);
  const value = tapValue(s);
  addOre(s, value);
  s.stats.taps++;
  emit('tap', { value, burst: recentTaps.length });
  return value;
}

// ---------- Achats ----------
function spend(s, cost) {
  if (cost > s.ore * (1 + 1e-12)) return false;
  s.ore = Math.max(0, s.ore - cost);
  return true;
}

// mode : 1, 10, 100 ou 'max'
export function buyGen(s, i, mode = 1) {
  const n = mode === 'max' ? genMax(s, i) : mode;
  if (n < 1 || !spend(s, genCost(s, i, n))) return 0;
  const tiersBefore = E.tiersReached(s.gens[i]);
  s.gens[i] += n;
  s.seen[i] = true;
  emit('buyGen', { i, n });
  if (E.tiersReached(s.gens[i]) > tiersBefore) emit('tier', i);
  return n;
}

export function techAvailable(s, i, j) { return !s.techs[i][j] && s.gens[i] >= C.techRules[j].unlock; }

export function buyTech(s, i, j) {
  if (!techAvailable(s, i, j) || !spend(s, E.techCost(i, j))) return false;
  s.techs[i][j] = true;
  s.stats.techs++;
  emit('tech', { i, j });
  return true;
}

export function drillCount(s, mode) {
  return mode === 'max' ? E.drillMaxAffordable(s.drill, s.ore) : mode;
}

export function buyDrill(s, mode = 1) {
  const n = drillCount(s, mode);
  if (n < 1 || !spend(s, E.drillCost(s.drill, n))) return 0;
  s.drill += n;
  emit('drill', n);
  return n;
}

export function buyTapUp(s, k) {
  if (s.tapUps[k] || !spend(s, C.tapUpgrades[k].cost)) return false;
  s.tapUps[k] = true;
  emit('tapUp', k);
  return true;
}

// Le générateur le plus rentable : coût le plus bas par minerai/s ajouté
export function bestGen(s) {
  const mult = globalMult(s, false);
  let best = -1, bestRatio = Infinity;
  for (let i = 0; i < s.gens.length; i++) {
    if (!s.seen[i]) continue;
    const cost = genCost(s, i);
    const now = E.genProduction(i, s.gens[i], techCount(s, i));
    const next = E.genProduction(i, s.gens[i] + 1, techCount(s, i));
    const ratio = cost / ((next - now) * mult);
    if (ratio < bestRatio) { bestRatio = ratio; best = i; }
  }
  return best;
}

export function autoBuyStep(s) {
  const i = bestGen(s);
  if (i >= 0 && genCost(s, i) <= s.ore) buyGen(s, i, 1);
}

// ---------- Atelier stellaire ----------
export function atelierNextCost(s, id) {
  const def = atelierDef(id), lvl = atelierLevel(s, id);
  return lvl < def.costs.length ? def.costs[lvl] : null;
}

export function buyAtelier(s, id) {
  const cost = atelierNextCost(s, id);
  if (cost === null || s.dust < cost) return false;
  s.dust -= cost;
  s.atelier[id] = atelierLevel(s, id) + 1;
  emit('atelier', id);
  return true;
}

// ---------- Saut hyperespace ----------
export function jumpUnlocked(s) { return s.maxLayerRun >= C.jumpMinLayer - 1; }
export function jumpGain(s) { return E.crystalsGain(s.oreGalaxy, s.crystals); }
// Le bon moment : le saut doublerait au moins les cristaux possédés
export function jumpIsGood(s) { const g = jumpGain(s); return g > 0 && g >= s.crystals; }

// Remet à zéro la partie en cours en appliquant l'Atelier et les pouvoirs
export function resetRun(s) {
  const keepLab = atelierLevel(s, 'labo') > 0 || hasPower(s, 'labo');
  s.ore = atelierLevel(s, 'capital') ? atelierDef('capital').ore : 0;
  s.oreRun = 0;
  s.maxLayerRun = 0;
  s.gens = s.gens.map(() => 0);
  s.techs = s.techs.map(() => [keepLab, false, false]);
  s.drill = 0;
  s.tapUps = s.tapUps.map(() => false);
  s.effects.rush = 0; s.effects.frenzy = 0;
  if (atelierLevel(s, 'memoire')) atelierDef('memoire').start.forEach((n, i) => { s.gens[i] = n; s.seen[i] = true; });
  if (!canAutoBuy(s)) s.autoBuy = false;
}

export function jump(s) {
  if (!jumpUnlocked(s)) return 0;
  const gain = jumpGain(s);
  s.crystals += gain;
  s.dust += gain;
  s.stats.jumps++;
  resetRun(s);
  emit('jump', gain);
  return gain;
}

// ---------- Trou de ver ----------
export function wormholeOpen(s) { return s.maxLayerRun >= C.layers.length - 1; }

export function wormhole(s) {
  if (!wormholeOpen(s)) return false;
  const finished = s.galaxy;
  const def = C.galaxies[finished - 1];
  if (def && !s.powers.includes(def.power)) s.powers.push(def.power);
  const exclusive = C.skins.exclusiveAsteroid.id;
  if (def?.power === 'end' && !s.cosmetics.owned.includes(exclusive)) { s.cosmetics.owned.push(exclusive); s.finished = true; }
  s.darkMatter += C.darkMatterPerGalaxy;
  s.stats.galaxies++;
  s.galaxy++;
  s.crystals = 0; s.dust = 0; s.atelier = {}; s.oreGalaxy = 0; s.galaxyBest = 0;
  resetRun(s);
  if (canAutoBuy(s)) s.autoBuy = true;
  emit('wormhole', finished);
  return true;
}

// ---------- Hors ligne ----------
export function computeOffline(s, now) {
  const elapsed = (now - s.lastSeen) / 1000;
  const gain = E.offlineGain(pps(s, false), elapsed, offlineRate(s), offlineCapSeconds(s));
  return { elapsed: Math.max(0, elapsed), gain };
}

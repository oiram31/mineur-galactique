// Formules pures de l'économie. Aucun accès à la page : testable et simulable dans Node.
import { CONFIG as C } from './config.js';

const G = C.genCostGrowth;

// Prix de n générateurs à partir de `owned` (somme des prix un par un, forme fermée)
export function genCost(i, owned, n = 1, discount = 0, costMult = 1) {
  const unit = C.generators[i].cost * G ** owned * (1 - discount) * costMult;
  return unit * (G ** n - 1) / (G - 1);
}

// Combien d'exemplaires on peut acheter avec `ore`
export function maxAffordable(i, owned, ore, discount = 0, costMult = 1) {
  const unit = C.generators[i].cost * G ** owned * (1 - discount) * costMult;
  let n = Math.floor(Math.log(ore * (G - 1) / unit + 1) / Math.log(G));
  n = Math.max(0, n);
  while (n > 0 && genCost(i, owned, n, discount, costMult) > ore) n--;
  return n;
}

// Nombre de paliers ×2 atteints
export function tiersReached(owned) {
  return C.tierThresholds.filter(t => owned >= t).length;
}

export function nextTier(owned) {
  return C.tierThresholds.find(t => owned < t) ?? null;
}

// Production de base d'un générateur (avant multiplicateur global)
export function genProduction(i, owned, techCount) {
  return C.generators[i].prod * owned * 2 ** (tiersReached(owned) + techCount);
}

export function techCost(i, j) {
  return C.generators[i].cost * C.techRules[j].factor;
}

export function drillCost(level, n = 1) {
  const { baseCost, growth } = C.drill;
  return baseCost * growth ** level * (growth ** n - 1) / (growth - 1);
}

export function drillMaxAffordable(level, ore) {
  const { baseCost, growth } = C.drill;
  let n = Math.max(0, Math.floor(Math.log(ore * (growth - 1) / (baseCost * growth ** level) + 1) / Math.log(growth)));
  while (n > 0 && drillCost(level, n) > ore) n--;
  return n;
}

// Profondeur en mètres à partir du minerai extrait dans la partie
export function depthFromOre(oreRun) {
  return Math.cbrt(Math.max(0, oreRun));
}

export function oreForDepth(depth) {
  return depth ** 3;
}

// Indice de couche (0 à 9) ; depthMult = couches plus profondes (galaxie 4)
export function layerIndex(depth, depthMult = 1) {
  let idx = 0;
  C.layers.forEach((l, i) => { if (depth >= l.start * depthMult) idx = i; });
  return idx;
}

// Progression (0 à 1) vers la couche suivante
export function layerProgress(depth, depthMult = 1) {
  const i = layerIndex(depth, depthMult);
  if (i >= C.layers.length - 1) return 1;
  const a = C.layers[i].start * depthMult, b = C.layers[i + 1].start * depthMult;
  return Math.min(1, (depth - a) / (b - a));
}

export function globalMult({ layer = 0, crystals = 0, achievements = 0, achBonus = C.achievementBonus, darkMatter = 0, effects = 1 }) {
  return C.layers[layer].mult
    * (1 + C.crystalBonus * crystals)
    * (1 + achBonus * achievements)
    * C.darkMatterMult ** darkMatter
    * effects;
}

// Cristaux totaux pour le minerai extrait à vie dans la galaxie
export function crystalsTotal(oreGalaxy) {
  return Math.floor(Math.cbrt(Math.max(0, oreGalaxy) / C.crystalDivisor) + 1e-9);
}

export function crystalsGain(oreGalaxy, owned) {
  return Math.max(0, crystalsTotal(oreGalaxy) - owned);
}

// Gains hors ligne : rien si l'horloge a reculé
export function offlineGain(pps, elapsedSeconds, rate, capSeconds) {
  if (!(elapsedSeconds > 0) || !(pps > 0)) return 0;
  return pps * rate * Math.min(elapsedSeconds, capSeconds);
}

// Particularités combinées d'une galaxie (1-based). Mode infini : 2 tirées au hasard, reproductibles.
export function galaxyModIds(galaxy) {
  if (galaxy <= C.galaxies.length) return C.galaxies[galaxy - 1].mods;
  const ids = Object.keys(C.galaxyMods);
  let seed = galaxy * 9301 + 49297;
  const rand = () => (seed = (seed * 233280 + 12345) % 2147483647) / 2147483647;
  const pool = [...ids], out = [];
  while (out.length < C.infiniteModCount && pool.length) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return out;
}

export function galaxyMods(galaxy) {
  const m = { costMult: 1, offlineMult: 1, depthMult: 1, meteorMult: 1 };
  for (const id of galaxyModIds(galaxy)) {
    const mod = C.galaxyMods[id];
    for (const k of Object.keys(m)) if (mod[k]) m[k] *= mod[k];
  }
  m.yield = galaxyYield(galaxy);
  return m;
}

// Rendement (difficulté propre) d'une galaxie
export function galaxyYield(galaxy) {
  const n = C.galaxies.length;
  if (galaxy <= n) return C.galaxies[galaxy - 1].yield;
  return C.galaxies[n - 1].yield * C.infiniteYieldStep ** (galaxy - n);
}

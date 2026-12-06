// Météorites dorées, essaims de comètes et effets temporaires. Sans affichage : émet des événements.
import { CONFIG as C } from './config.js';
import * as G from './game.js';
import { addGems } from './shop.js';

const M = C.meteor, K = C.comets;
const rand = (a, b) => a + Math.random() * (b - a);

export const live = {
  meteorTimer: M.maxInterval, meteor: null,   // meteor = { ttl, age }
  cometTimer: K.maxInterval, swarm: null,     // swarm = { ttl, caught, total }
};

function meteorFreq(s) {
  return (G.atelierLevel(s, 'aimant') ? G.atelierDef('aimant').freq : 1)
    * (s.effects.magnet > 0 ? C.shop.magnet.mult : 1)
    / G.mods(s).meteorMult;
}
export function meteorVisible(s) { return G.atelierLevel(s, 'tenace') ? G.atelierDef('tenace').visible : M.visible; }
function effectDurationMult(s) { return G.atelierLevel(s, 'tenace') ? G.atelierDef('tenace').effectMult : 1; }
function cometFreq(s) { return G.atelierLevel(s, 'series') ? G.atelierDef('series').freq : 1; }

export function scheduleMeteor(s, first = false) {
  live.meteorTimer = first ? M.firstAt : rand(M.minInterval, M.maxInterval) / meteorFreq(s);
}
export function scheduleComets(s) { live.cometTimer = rand(K.minInterval, K.maxInterval) / cometFreq(s); }

export function update(s, dt) {
  if (live.meteor) {
    live.meteor.ttl -= dt; live.meteor.age += dt;
    if (G.hasPower(s, 'autoMeteor') && live.meteor.age > 1) collectMeteor(s);
    else if (live.meteor.ttl <= 0) { live.meteor = null; G.emit('meteorGone'); scheduleMeteor(s); }
  } else if ((live.meteorTimer -= dt) <= 0) spawnMeteor(s);

  if (live.swarm) {
    if ((live.swarm.ttl -= dt) <= 0) { live.swarm = null; G.emit('swarmGone'); scheduleComets(s); }
  } else if ((live.cometTimer -= dt) <= 0) spawnSwarm();
}

export function spawnMeteor(s) {
  live.meteor = { ttl: meteorVisible(s), age: 0 };
  G.emit('meteorSpawn', live.meteor.ttl);
}

export function spawnSwarm() {
  live.swarm = { ttl: K.duration, caught: 0, total: K.count };
  G.emit('swarmSpawn', K);
}

// Tirage pondéré de l'effet
export function pickEffect(r = Math.random()) {
  let acc = 0;
  for (const e of M.effects) { acc += e.chance; if (r < acc) return e; }
  return M.effects[0];
}

export function collectMeteor(s, r) {
  if (!live.meteor) return null;
  live.meteor = null;
  scheduleMeteor(s);
  s.stats.meteors++;
  const e = pickEffect(r);
  let amount = 0;
  if (e.duration) s.effects[e.id] += e.duration * effectDurationMult(s); // prolongé, pas cumulé
  else if (e.seconds) amount = G.grantSeconds(s, e.seconds, e.minTaps);
  else if (e.gems) addGems(s, e.gems);
  G.emit('meteor', { effect: e, amount });
  return e;
}

export function collectComet(s) {
  if (!live.swarm || live.swarm.caught >= live.swarm.total) return 0;
  live.swarm.caught++;
  s.stats.comets++;
  const amount = G.grantSeconds(s, K.seconds);
  const full = live.swarm.caught === live.swarm.total;
  if (full) { s.stats.swarms++; addGems(s, K.fullBonusGems); G.emit('swarm'); }
  G.emit('comet', { amount, full });
  return amount;
}

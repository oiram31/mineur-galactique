// Récompense quotidienne (cycle de 7 jours, sans remise à zéro punitive) et missions du jour.
import { CONFIG as C } from './config.js';
import * as G from './game.js';
import { addGems, addTurbo, giveRandomAsteroid } from './shop.js';

const MC = C.missions;

// Clé du jour à l'heure du téléphone : « 2026-12-06 »
export function dayKey(now = Date.now()) {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ---------- Récompense quotidienne ----------
export function dailyAvailable(s, now = Date.now()) { return s.daily.lastClaim !== dayKey(now); }
export function dailyReward(s) { return C.daily[s.daily.cycle % C.daily.length]; }

export function claimDaily(s, now = Date.now()) {
  if (!dailyAvailable(s, now)) return null;
  const r = dailyReward(s);
  const result = { reward: r, skin: null };
  if (r.type === 'gems') addGems(s, r.amount);
  if (r.type === 'turbo') addTurbo(s, r.seconds);
  if (r.type === 'production') result.amount = G.grantSeconds(s, r.seconds);
  if (r.skin && !s.daily.skinGiven) { result.skin = giveRandomAsteroid(s); s.daily.skinGiven = true; }
  s.daily.cycle = (s.daily.cycle + 1) % C.daily.length;
  s.daily.lastClaim = dayKey(now);
  s.stats.dailyClaims++;
  G.emit('daily', result);
  return result;
}

// ---------- Missions ----------
function missionTier(s) {
  if (s.stats.jumps >= 5 || s.galaxy > 1) return 2;
  if (s.stats.jumps > 0 || s.stats.maxLayer >= 3) return 1;
  return 0;
}

function makeMission(s, def, k) {
  const tier = missionTier(s);
  let target = def.targets[tier];
  if (def.id === 'production') target = Math.max(100, G.pps(s, false) * target); // 30 min de production actuelle
  if (def.id === 'depth') target = Math.max(3, s.stats.maxDepth * target);
  return { id: def.id, target, progress: 0, reward: MC.rewards[k], claimed: false };
}

export function missionText(m) {
  const def = MC.list.find(d => d.id === m.id);
  return def.text.replace('{n}', m.target);
}

// Nouvelle journée : remise à zéro des compteurs du jour et tirage de 3 missions
export function ensureDay(s, now = Date.now()) {
  const key = dayKey(now);
  if (s.today.day === key) return false;
  s.today = { day: key, tapGems: 0, playTime: 0, ore: 0, depthGain: 0 };
  const pool = MC.list.filter(d => !d.needsJump || s.stats.jumps > 0 || G.jumpUnlocked(s));
  const picks = [];
  while (picks.length < 3 && pool.length) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  s.missions = { day: key, list: picks.map((d, k) => makeMission(s, d, k)), bonusClaimed: false };
  return true;
}

// Les compteurs liés au jour se lisent dans s.today
export function refreshMissions(s) {
  for (const m of s.missions.list) {
    if (m.id === 'production') m.progress = s.today.ore;
    if (m.id === 'depth') m.progress = s.today.depthGain;
    if (m.id === 'playtime') m.progress = s.today.playTime;
  }
}

export function missionDone(m) { return m.progress >= m.target; }
export function missionsClaimable(s) {
  return s.missions.list.some(m => missionDone(m) && !m.claimed) || bonusClaimable(s);
}
function bonusClaimable(s) { return !s.missions.bonusClaimed && s.missions.list.length > 0 && s.missions.list.every(m => m.claimed); }

export function claimMission(s, index) {
  const m = s.missions.list[index];
  if (!m || m.claimed || !missionDone(m)) return false;
  m.claimed = true;
  s.stats.missionsDone++;
  addGems(s, m.reward);
  if (bonusClaimable(s)) { s.missions.bonusClaimed = true; addGems(s, MC.allBonus); }
  G.emit('mission', m);
  return true;
}

// Branche les compteurs d'événements sur les missions
export function initMissions(getState) {
  const bump = (id, n = 1) => {
    for (const m of getState().missions.list) if (m.id === id && !m.claimed) m.progress = Math.min(m.target, m.progress + n);
  };
  G.on('tap', () => bump('taps'));
  G.on('buyGen', ({ n }) => bump('buyGens', n));
  G.on('meteor', () => bump('meteors'));
  G.on('swarm', () => bump('swarm'));
  G.on('tech', () => bump('tech'));
  G.on('tier', () => bump('tier'));
  G.on('turbo', () => bump('turbo'));
  G.on('jump', () => bump('jump'));
  G.on('drill', n => bump('drill', n));
}

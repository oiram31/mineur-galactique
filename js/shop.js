// Gemmes, boutique et apparences.
import { CONFIG as C } from './config.js';
import * as G from './game.js';

const S = C.shop;

export function addGems(s, n) {
  s.gems += n;
  s.stats.gemsEarned += n;
  G.emit('gems', n);
}

export function spendGems(s, n) {
  if (s.gems < n) return false;
  s.gems -= n;
  s.stats.gemsSpent += n;
  G.emit('spend', n);
  return true;
}

// Turbo : durées cumulables jusqu'au maximum
export function addTurbo(s, seconds) {
  s.effects.turbo = Math.min(S.turbo.maxDuration, s.effects.turbo + seconds);
  G.emit('turbo');
}

export function turboFull(s) { return s.effects.turbo + S.turbo.duration > S.turbo.maxDuration; }

export function buyTurbo(s) {
  if (turboFull(s) || !spendGems(s, S.turbo.cost)) return false;
  addTurbo(s, S.turbo.duration);
  return true;
}

export function buyWarp(s) {
  if (!spendGems(s, S.warp.cost)) return 0;
  return G.grantSeconds(s, S.warp.seconds);
}

export function buyMagnet(s) {
  if (!spendGems(s, S.magnet.cost)) return false;
  s.effects.magnet += S.magnet.duration;
  return true;
}

// kind : 'asteroid' | 'drones' | 'backgrounds'
export function skinList(kind) { return C.skins[kind]; }
export function findSkin(id) {
  return [...C.skins.asteroid, C.skins.exclusiveAsteroid, ...C.skins.drones, ...C.skins.backgrounds].find(x => x.id === id);
}
export function owns(s, id) { return s.cosmetics.owned.includes(id); }

export function buySkin(s, kind, id) {
  const item = C.skins[kind].find(x => x.id === id);
  if (!item || owns(s, id) || !spendGems(s, item.cost)) return false;
  s.cosmetics.owned.push(id);
  equip(s, kind, id);
  return true;
}

const SLOT = { asteroid: 'asteroid', drones: 'drones', backgrounds: 'bg' };
export function equip(s, kind, id) {
  if (id && !owns(s, id)) return false;
  s.cosmetics[SLOT[kind]] = id || '';
  G.emit('cosmetics');
  return true;
}

// Apparence d'astéroïde au hasard parmi celles qu'on n'a pas (récompense du 7e jour)
export function giveRandomAsteroid(s) {
  const left = C.skins.asteroid.filter(x => !owns(s, x.id));
  if (!left.length) return null;
  const pick = left[Math.floor(Math.random() * left.length)];
  s.cosmetics.owned.push(pick.id);
  return pick;
}

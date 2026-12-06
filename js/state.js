// État de la partie, sauvegarde, migration, export/import.
import { CONFIG as C } from './config.js';

export const SAVE_VERSION = 1;

// localStorage peut manquer ou lever une erreur (page intégrée, navigation privée) : on l'enveloppe
export const safeStorage = {
  getItem: k => { try { return globalThis.localStorage?.getItem(k) ?? null; } catch { return null; } },
  setItem: (k, v) => { try { globalThis.localStorage?.setItem(k, v); } catch { /* sauvegarde locale impossible */ } },
  removeItem: k => { try { globalThis.localStorage?.removeItem(k); } catch { /* idem */ } },
};
const N = C.generators.length;

export function newState(now = Date.now()) {
  return {
    version: SAVE_VERSION,
    // partie en cours (remise à zéro au saut)
    ore: 0, oreRun: 0,
    gens: Array(N).fill(0),
    techs: Array.from({ length: N }, () => [false, false, false]),
    drill: 0,
    tapUps: C.tapUpgrades.map(() => false),
    maxLayerRun: 0,
    // galaxie en cours (remise à zéro au trou de ver)
    oreGalaxy: 0, crystals: 0, dust: 0, atelier: {},
    galaxyBest: 0, // meilleure progression (0 à 1) atteinte dans la galaxie, ne recule pas au saut
    // permanent
    galaxy: 1, darkMatter: 0, powers: [],
    gems: 0, oreLife: 0,
    seen: Array(N).fill(false),
    effects: { rush: 0, frenzy: 0, turbo: 0, magnet: 0 },
    autoBuy: false,
    achievements: {},
    stats: {
      playTime: 0, taps: 0, jumps: 0, galaxies: 0, meteors: 0, comets: 0, swarms: 0,
      gemsEarned: 0, gemsSpent: 0, techs: 0, maxDepth: 0, maxLayer: 0, firstPlay: now,
      dailyClaims: 0, missionsDone: 0,
    },
    daily: { cycle: 0, lastClaim: '', skinGiven: false },
    missions: { day: '', list: [], bonusClaimed: false },
    today: { day: '', tapGems: 0, playTime: 0, ore: 0, depthGain: 0 },
    cosmetics: { owned: [], asteroid: '', drones: '', bg: '' },
    settings: { sound: true, volume: 0.7, music: false, musicVolume: 0.5, vibration: true, notation: 'standard', eco: false, floatingText: true, confirmJump: true },
    tutorial: { step: 0, done: false, novelty: {} },
    finished: false,
    lastSeen: now,
  };
}

// Complète un objet sauvegardé avec les champs manquants (versions futures)
function fillDefaults(target, defaults) {
  for (const [k, v] of Object.entries(defaults)) {
    if (!(k in target) || target[k] === null || typeof target[k] !== typeof v) target[k] = structuredClone(v);
    else if (v && typeof v === 'object' && !Array.isArray(v)) fillDefaults(target[k], v);
  }
  return target;
}

// Migrations successives : MIGRATIONS[n] transforme une sauvegarde v(n) en v(n+1)
const MIGRATIONS = {
  0: s => { s.version = 1; return s; },
};

export function migrate(data) {
  if (!data || typeof data !== 'object') throw new Error('sauvegarde invalide');
  let s = data;
  let v = Number(s.version) || 0;
  while (v < SAVE_VERSION) { s = MIGRATIONS[v](s); v = s.version; }
  s = fillDefaults(s, newState(s.stats?.firstPlay ?? Date.now()));
  // tableaux de taille fixe : on recolle si un générateur a été ajouté
  s.gens = Array.from({ length: N }, (_, i) => Number(s.gens[i]) || 0);
  s.seen = Array.from({ length: N }, (_, i) => !!s.seen[i]);
  s.techs = Array.from({ length: N }, (_, i) => [0, 1, 2].map(j => !!s.techs[i]?.[j]));
  s.tapUps = C.tapUpgrades.map((_, i) => !!s.tapUps[i]);
  return s;
}

// Safari (iPhone surtout) efface à la fermeture les données d'un jeu affiché dans une autre page (claude.ai)
function embeddedInSafari() {
  let embedded = false;
  try { embedded = globalThis.top !== globalThis.self; } catch { embedded = true; }
  const ua = globalThis.navigator?.userAgent || '';
  const safari = /iPhone|iPad|iPod/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|Edg|Android/.test(ua));
  return embedded && safari;
}

// Vrai si le navigateur garde vraiment les données (écriture puis relecture)
export function localSaveWorks() {
  if (embeddedInSafari()) return false;
  try {
    const k = C.saveKey + '-test';
    globalThis.localStorage.setItem(k, '1');
    const ok = globalThis.localStorage.getItem(k) === '1';
    globalThis.localStorage.removeItem(k);
    return ok;
  } catch {
    return false;
  }
}

export function serialize(s) {
  return JSON.stringify(s);
}

export function save(s, storage = safeStorage, now = Date.now()) {
  s.lastSeen = Math.max(s.lastSeen, now);
  storage.setItem(C.saveKey, serialize(s));
}

// Charge la sauvegarde ; si elle est illisible, elle est mise de côté et on repart proprement
export function load(storage = safeStorage, now = Date.now()) {
  const raw = storage.getItem(C.saveKey);
  if (!raw) return { state: newState(now), fresh: true };
  try {
    return { state: migrate(JSON.parse(raw)), fresh: false };
  } catch {
    storage.setItem(C.saveKey + '-corrompue-' + now, raw);
    storage.removeItem(C.saveKey);
    return { state: newState(now), fresh: true, corrupted: true };
  }
}

// Export : texte à copier (base64 sûr pour les accents)
export function exportSave(s) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(serialize(s))));
}

export function importSave(text) {
  const bytes = Uint8Array.from(atob(text.trim()), c => c.charCodeAt(0));
  return migrate(JSON.parse(new TextDecoder().decode(bytes)));
}

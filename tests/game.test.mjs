import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import { newState, save, load, migrate, exportSave, importSave } from '../js/state.js';
import { checkAchievements, ACHIEVEMENTS } from '../js/achievements.js';
import { CONFIG as C } from '../js/config.js';

// Faux localStorage pour Node
function memoryStorage() {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), keys: () => [...m.keys()] };
}

test('95 succès, identifiants uniques', () => {
  assert.equal(ACHIEVEMENTS.length, 95);
  assert.equal(new Set(ACHIEVEMENTS.map(a => a.id)).size, 95);
});

test('sauvegarde puis rechargement', () => {
  const st = memoryStorage();
  const s = newState(1000);
  s.ore = 1234; s.gens[2] = 7; s.gems = 9; s.achievements['taps-0'] = 1;
  save(s, st, 2000);
  const { state, fresh } = load(st, 3000);
  assert.equal(fresh, false);
  assert.equal(state.ore, 1234);
  assert.equal(state.gens[2], 7);
  assert.equal(state.lastSeen, 2000);
  assert.deepEqual(state, s);
});

test('sauvegarde illisible mise de côté sans planter', () => {
  const st = memoryStorage();
  st.setItem(C.saveKey, '{pas du json');
  const r = load(st, 42);
  assert.equal(r.corrupted, true);
  assert.equal(r.state.ore, 0);
  assert.ok(st.keys().some(k => k.includes('corrompue')));
});

test('migration d\'une ancienne sauvegarde', () => {
  const old = { ore: 50, gens: [3, 1], stats: { taps: 10, firstPlay: 5 } };
  const s = migrate(old);
  assert.equal(s.version, 1);
  assert.equal(s.ore, 50);
  assert.equal(s.gens.length, C.generators.length);
  assert.equal(s.gens[0], 3);
  assert.equal(s.stats.taps, 10);
  assert.equal(s.stats.jumps, 0);
  assert.ok(s.settings && s.daily && s.missions);
});

test('export puis import', () => {
  const s = newState(1);
  s.ore = 777; s.cosmetics.owned.push('glace');
  assert.deepEqual(importSave(exportSave(s)), s);
});

test('achats et déclenchement des succès', () => {
  const s = newState(0);
  s.ore = 100;
  assert.equal(G.buyGen(s, 0, 1), 1);
  assert.equal(s.ore, 85);
  assert.equal(G.buyGen(s, 0, 100), 0); // pas assez
  checkAchievements(s);
  assert.ok(s.achievements['gen0-0']);
  assert.equal(s.gems, C.achievements.reward);
});

test('tap plafonné à 20 par seconde', () => {
  const s = newState(0);
  let gained = 0;
  for (let k = 0; k < 30; k++) gained += G.tap(s, 10_000) > 0 ? 1 : 0;
  assert.equal(gained, 20);
});

test('saut hyperespace : remise à zéro et cristaux', () => {
  const s = newState(0);
  s.gems = 12; s.effects.turbo = 100;
  G.addOre(s, 1.728e9); // couche 5
  s.gens[3] = 40; s.drill = 9; s.techs[0][0] = true; s.tapUps[0] = true;
  assert.ok(G.jumpUnlocked(s));
  assert.equal(G.jump(s), 12);
  assert.equal(s.crystals, 12); assert.equal(s.dust, 12);
  assert.equal(s.ore, 0); assert.equal(s.oreRun, 0); assert.equal(s.gens[3], 0);
  assert.equal(s.drill, 0); assert.equal(s.techs[0][0], false); assert.equal(s.tapUps[0], false);
  assert.equal(s.gems, 12); assert.equal(s.effects.turbo, 100);
  assert.equal(G.jumpUnlocked(s), false);
});

test('Atelier appliqué au saut', () => {
  const s = newState(0);
  s.dust = 10000;
  ['memoire', 'capital', 'labo'].forEach(id => assert.ok(G.buyAtelier(s, id)));
  G.addOre(s, 1.728e9);
  G.jump(s);
  assert.equal(s.gens[0], 10); assert.equal(s.gens[1], 5);
  assert.equal(s.ore, 1e6);
  assert.ok(s.techs.every(t => t[0] && !t[1]));
});

test('trou de ver : matière noire, pouvoirs, remise à zéro', () => {
  const s = newState(0);
  s.crystals = 500; s.dust = 30; s.atelier = { gants: 1 }; s.gems = 50;
  G.addOre(s, 1e18);
  assert.ok(G.wormholeOpen(s));
  assert.ok(G.wormhole(s));
  assert.equal(s.galaxy, 2); assert.equal(s.darkMatter, 1);
  assert.equal(s.crystals, 0); assert.equal(s.dust, 0); assert.deepEqual(s.atelier, {});
  assert.equal(s.oreGalaxy, 0); assert.equal(s.gems, 50);
  assert.ok(G.hasPower(s, 'autobuy') && G.canAutoBuy(s));
  assert.equal(G.genCost(s, 0), 30); // Orion : ×2
});

test('hors ligne : plafond et horloge qui recule', () => {
  const s = newState(0);
  s.gens[1] = 10; // 10 /s
  s.lastSeen = 0;
  const pps = G.pps(s, false);
  assert.equal(G.computeOffline(s, 3600e3).gain, pps * 0.5 * 3600);
  assert.equal(G.computeOffline(s, 99 * 3600e3).gain, pps * 0.5 * 7200);
  s.lastSeen = 10_000;
  assert.equal(G.computeOffline(s, 5_000).gain, 0);
});

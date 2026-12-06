import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatNumber, formatDuration } from '../js/format.js';
import * as E from '../js/economy.js';
import { CONFIG as C } from '../js/config.js';

test('affichage des nombres', () => {
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(15), '15');
  assert.equal(formatNumber(0.1), '0,1');
  assert.equal(formatNumber(12.34), '12,3');
  assert.equal(formatNumber(1234), '1,23 K');
  assert.equal(formatNumber(12345), '12,3 K');
  assert.equal(formatNumber(123456), '123 K');
  assert.equal(formatNumber(1.24e6), '1,24 M');
  assert.equal(formatNumber(999999), '1,00 M');
  assert.equal(formatNumber(1e33), '1,00 Dc');
  assert.equal(formatNumber(1e36), '1,00 aa');
  assert.equal(formatNumber(1e39), '1,00 ab');
  assert.equal(formatNumber(1.234e15, 'scientific'), '1,23e15');
});

test('affichage des durées', () => {
  assert.equal(formatDuration(45), '45 s');
  assert.equal(formatDuration(3 * 3600 + 12 * 60), '3 h 12');
  assert.equal(formatDuration(86400 * 2 + 3600 * 5), '2 j 5 h');
});

test('prix ×1, ×10 et Max', () => {
  assert.equal(E.genCost(0, 0, 1), 15);
  const ten = Array.from({ length: 10 }, (_, k) => 15 * 1.15 ** k).reduce((a, b) => a + b);
  assert.ok(Math.abs(E.genCost(0, 0, 10) - ten) < 1e-9);
  assert.ok(Math.abs(E.genCost(0, 3, 1, 0.1, 2) - 15 * 1.15 ** 3 * 0.9 * 2) < 1e-9);
  const n = E.maxAffordable(0, 0, 1000);
  assert.ok(E.genCost(0, 0, n) <= 1000 && E.genCost(0, 0, n + 1) > 1000);
  assert.equal(E.maxAffordable(0, 0, 14), 0);
});

test('profondeur et couches', () => {
  assert.equal(E.depthFromOre(27000), 30);
  assert.equal(E.layerIndex(29.9), 0);
  assert.equal(E.layerIndex(30), 1);
  assert.equal(E.layerIndex(1200), 4);
  assert.equal(E.layerIndex(1e6), 9);
  assert.equal(E.layerIndex(1200, 2), 3); // couches 2 fois plus profondes
  assert.equal(E.layerProgress(75), 0.5);
});

test('cristaux gagnés', () => {
  assert.equal(E.crystalsTotal(1.728e9), 12);
  assert.equal(E.crystalsGain(1.728e9, 5), 7);
  assert.equal(E.crystalsGain(1e6, 5), 0);
});

test('plafond hors ligne et horloge qui recule', () => {
  assert.equal(E.offlineGain(10, 3600, 0.5, 7200), 18000);
  assert.equal(E.offlineGain(10, 99999, 0.5, 7200), 36000);
  assert.equal(E.offlineGain(10, -500, 0.5, 7200), 0);
  assert.equal(E.offlineGain(10, NaN, 0.5, 7200), 0);
});

test('paliers et galaxies', () => {
  assert.equal(E.tiersReached(24), 0);
  assert.equal(E.tiersReached(100), 3);
  assert.equal(E.genProduction(0, 25, 1), 0.1 * 25 * 4);
  assert.equal(E.galaxyMods(2).costMult, 2);
  assert.equal(E.galaxyMods(5).costMult, 1.5);
  const g7 = E.galaxyModIds(7);
  assert.equal(g7.length, C.infiniteModCount);
  assert.deepEqual(E.galaxyModIds(7), g7); // reproductible
});

// Panneau de test : s'affiche avec ?debug=1 à la fin de l'adresse.
import { CONFIG as C } from './config.js';
import * as G from './game.js';
import * as E from './economy.js';
import { spawnMeteor, spawnSwarm } from './events.js';
import { h } from './ui/dom.js';
import { addGems } from './shop.js';

export function initDebug(api) {
  const s = () => api.state();
  const btn = (label, fn) => h('button', { onclick: fn }, label);
  const layerSelect = h('select', { 'aria-label': 'Aller à une couche', onchange: e => {
    const target = C.layers[+e.target.value].start * G.mods(s()).depthMult;
    const need = E.oreForDepth(target) - s().oreRun;
    if (need > 0) G.addOre(s(), need * 1.0001);
    e.target.value = '';
  } }, h('option', { value: '' }, 'Aller à la couche…'), C.layers.map((l, i) => h('option', { value: i }, `${i + 1}. ${l.name}`)));
  const speedLabel = h('span');
  const setSpeed = v => { api.setSpeed(v); speedLabel.textContent = ` (×${v})`; };
  const panel = h('div', { id: 'debug', class: 'min' },
    h('button', { class: 'dbg-title', onclick: () => panel.classList.toggle('min') }, '🛠 Test', speedLabel),
    btn('+ minerai (×10 ou 1 M)', () => G.addOre(s(), Math.max(1e6, s().ore * 10))),
    btn('+100 gemmes', () => addGems(s(), 100)),
    btn('+1000 poussière', () => { s().dust += 1000; }),
    btn('Vitesse ×1', () => setSpeed(1)),
    btn('Vitesse ×10', () => setSpeed(10)),
    btn('Vitesse ×100', () => setSpeed(100)),
    layerSelect,
    btn('Météorite', () => spawnMeteor(s())),
    btn("Essaim de comètes", () => spawnSwarm()),
    btn('Absence de 8 h', () => api.simulateAbsence(8 * 3600)),
    btn('Nouveau jour', () => { s().today.day = ''; s().daily.lastClaim = ''; }),
  );
  document.getElementById('app').append(panel);
  setSpeed(1);
}

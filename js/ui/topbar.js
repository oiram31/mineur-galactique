// Barre du haut : minerai, production, gemmes, profondeur, couche, effets en cours.
import { CONFIG as C } from '../config.js';
import * as G from '../game.js';
import * as E from '../economy.js';
import { formatNumber, formatClock, formatDepth } from '../format.js';
import { $, h, setText, setStyle } from './dom.js';

const el = { ore: $('#ore'), pps: $('#pps'), gems: $('#gem-count'), depth: $('#depth'), layer: $('#layer-name'), fill: $('#layer-fill'), pills: $('#pills') };
const PILLS = [
  { id: 'rush', label: () => `${C.meteor.effects[0].icon} Ruée ×${C.meteor.effects[0].mult}` },
  { id: 'frenzy', label: () => `${C.meteor.effects[2].icon} Frénésie ×${C.meteor.effects[2].mult}` },
  { id: 'turbo', label: () => `${C.shop.turbo.icon} Turbo ×${C.shop.turbo.mult}` },
  { id: 'magnet', label: () => `${C.shop.magnet.icon} Aimant` },
];
const pillEls = {};

export function updateTopbar(s) {
  const fmt = n => formatNumber(n, s.settings.notation);
  const depth = G.depth(s), mods = G.mods(s), layer = E.layerIndex(depth, mods.depthMult);
  setText(el.ore, fmt(Math.floor(s.ore)));
  setText(el.pps, `${fmt(G.pps(s))} /s`);
  setText(el.gems, fmt(s.gems));
  setText(el.depth, formatDepth(depth, s.settings.notation));
  const L = C.layers[layer];
  setText(el.layer, `${layer + 1}. ${L.name} · ${L.ore}`);
  setStyle(el.fill, 'width', `${(E.layerProgress(depth, mods.depthMult) * 100).toFixed(1)}%`);
  setStyle(el.fill, 'background', L.color2 ? `linear-gradient(90deg, ${L.color}, ${L.color2})` : L.color);
  for (const p of PILLS) {
    const left = s.effects[p.id];
    if (left > 0) {
      pillEls[p.id] ??= el.pills.appendChild(h('span', { class: `pill ${p.id}` }));
      setText(pillEls[p.id], `${p.label()} · ${formatClock(left)}`);
    } else if (pillEls[p.id]) { pillEls[p.id].remove(); delete pillEls[p.id]; }
  }
}

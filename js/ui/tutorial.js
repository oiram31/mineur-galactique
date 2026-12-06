// Tutoriel du premier lancement (5 bulles) et bulles de nouveauté.
import { CONFIG as C } from '../config.js';
import * as G from '../game.js';
import { $, h } from './dom.js';

const bubble = $('#bubble');
let getState = null, queue = [], showing = null;

function show(text, label, onClose) {
  showing = text;
  bubble.replaceChildren(h('p', {}, text), h('button', { onclick: () => { hide(); onClose?.(); } }, label));
  bubble.hidden = false;
}
function hide() { bubble.hidden = true; showing = null; next(); }

function tut() { return getState().tutorial; }
function showStep() {
  const t = tut();
  if (t.done) return next();
  show(C.tutorial[t.step], 'Passer', () => { tut().done = true; });
  if (t.step === C.tutorial.length - 1) setTimeout(() => advance(C.tutorial.length - 1), 7000);
}
// Passe à l'étape suivante si on est bien à l'étape `from`
function advance(from) {
  const t = tut();
  if (t.done || t.step !== from) return;
  t.step++;
  if (t.step >= C.tutorial.length) { t.done = true; bubble.hidden = true; showing = null; next(); return; }
  showStep();
}

function next() {
  if (!bubble.hidden || (getState && !tut().done)) return;
  const text = queue.shift();
  if (text) show(text, 'OK');
}

// Une nouveauté ne s'annonce qu'une fois
export function novelty(id) {
  const s = getState();
  if (s.tutorial.novelty[id]) return;
  s.tutorial.novelty[id] = true;
  queue.push(C.novelty[id]);
  next();
}

export function checkNovelties(s) {
  if (s.gens.some(n => n >= C.techRules[0].unlock)) novelty('lab');
  if (G.jumpUnlocked(s)) novelty('jump');
  if (s.stats.jumps > 0) novelty('atelier');
  if (s.gems > 0) novelty('shop');
  if (G.wormholeOpen(s)) novelty('galaxy');
}

// Relance le tutoriel depuis le début (bouton des paramètres)
export function restartTutorial() {
  const t = tut();
  t.step = 0; t.done = false;
  showStep();
}

export function initTutorial(stateGetter) {
  getState = stateGetter;
  G.on('tap', () => advance(0));
  G.on('drill', () => advance(1));
  G.on('buyGen', () => advance(2));
  G.on('meteor', () => advance(3));
  G.on('meteorGone', () => advance(3));
  if (!tut().done) showStep();
}

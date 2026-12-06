// Fenêtres : retour hors ligne, saut, trou de ver, arrivée en galaxie, fin, effacement, crédits.
import { CONFIG as C } from '../config.js';
import * as G from '../game.js';
import { formatNumber, formatDuration } from '../format.js';
import { h, openModal } from './dom.js';
import { spendGems } from '../shop.js';

let fmt = formatNumber;
export function setFormatter(f) { fmt = f; }

export function offlineModal(s, { elapsed, gain }, onDone) {
  const capped = elapsed > G.offlineCapSeconds(s);
  const body = [
    `Pendant tes ${formatDuration(elapsed)} d'absence, tes drones ont extrait ${fmt(gain)} de minerai.`,
    h('p', { class: 'hint' }, `Gains hors ligne : ${Math.round(G.offlineRate(s) * 100)} % de la production, ${formatDuration(G.offlineCapSeconds(s))} au maximum${capped ? ' (plafond atteint)' : ''}. L'Atelier stellaire peut les améliorer.`),
  ];
  const cost = C.offline.doublerGems;
  const actions = [];
  if (s.gems >= cost) actions.push({ label: `Doubler le gain (${cost} 💎)`, class: 'good', onclick: () => { if (spendGems(s, cost)) G.addOre(s, gain); onDone?.(true); } });
  actions.push({ label: 'Super !', class: s.gems >= cost ? 'secondary' : '', onclick: () => onDone?.(false) });
  openModal({ title: 'Bon retour, mineur !', body, actions });
}

export function jumpModal(s, onConfirm) {
  const gain = G.jumpGain(s);
  openModal({
    title: '🌀 Saut hyperespace',
    body: [
      `Tu gagnes +${fmt(gain)} Cristaux d'étoile (+${Math.round(gain * C.crystalBonus * 100)} % de production pour toujours) et ${fmt(gain)} Poussière d'étoile.`,
      h('p', { class: 'hint' }, 'Remis à zéro : minerai, profondeur, générateurs, technologies, foreuse et améliorations de tap.'),
      h('p', { class: 'hint' }, 'Conservé : cristaux, poussière, Atelier, gemmes, Turbo, apparences, succès et statistiques.'),
    ],
    actions: [{ label: 'Sauter !', class: 'good', onclick: onConfirm }, { label: 'Pas encore', class: 'secondary' }],
  });
}

export function wormholeModal(s, onConfirm) {
  openModal({
    title: '🌀 Passer le trou de ver ?',
    body: [
      'Tu gagnes 1 Matière noire : toute ta production ×2, pour toujours.',
      h('p', {}, h('b', {}, 'Tu vas perdre : '), `tes ${fmt(s.crystals)} Cristaux d'étoile, ta Poussière d'étoile (${fmt(s.dust)}), toutes les améliorations de l'Atelier stellaire, et tout ce que remet à zéro un saut.`),
      h('p', { class: 'hint' }, 'Tu gardes : gemmes, succès, apparences, statistiques, matière noire et pouvoirs.'),
    ],
    actions: [{ label: 'Passer le trou de ver', class: 'good', onclick: onConfirm }, { label: 'Annuler', class: 'secondary' }],
  });
}

export function galaxyIntroModal(galaxy, finishedPower) {
  const def = C.galaxies[galaxy - 1];
  const name = def ? def.name : `Galaxie ${galaxy}`;
  const body = [def ? def.intro : C.infiniteIntro];
  if (finishedPower) body.push(h('p', { class: 'hint' }, `Pouvoir gagné : ${finishedPower}.`));
  openModal({ title: `Galaxie ${galaxy} : ${name}`, body, actions: [{ label: 'En route !' }] });
}

function creditsBlock() {
  return h('div', { class: 'credits' }, h('div', {},
    h('h3', {}, C.title), h('p', {}, 'Une idée et un jeu de'), h('h3', {}, C.creator),
    h('p', {}, 'Construit avec Claude Code'), h('p', {}, 'Sons et graphismes générés par le navigateur'),
    h('p', {}, 'Merci aux drones, foreuses et trous noirs apprivoisés'), h('h3', {}, "Merci d'avoir joué !")));
}

export function creditsModal() {
  openModal({ title: 'Crédits', body: [creditsBlock()], actions: [{ label: 'Fermer' }] });
}

export function endModal(s, onDone) {
  const st = s.stats;
  openModal({
    title: 'Tu as miné la galaxie entière !',
    dismiss: false,
    body: [
      h('div', {},
        ...[['Temps de jeu total', formatDuration(st.playTime)], ['Minerai extrait à vie', fmt(s.oreLife)], ['Sauts hyperespace', fmt(st.jumps)], ['Taps', fmt(st.taps)]]
          .map(([a, b]) => h('div', { class: 'stat-row' }, h('span', {}, a), h('span', {}, b)))),
      h('p', { class: 'hint' }, "Tu as gagné l'apparence exclusive « Trou de ver ». Les galaxies suivantes sont infinies."),
      creditsBlock(),
    ],
    actions: [{ label: 'Continuer en mode infini', class: 'good', onclick: onDone }],
  });
}

export function eraseModal(onErase) {
  const input = h('input', { type: 'text', 'aria-label': `Tape ${C.eraseWord} pour confirmer`, placeholder: C.eraseWord, autocomplete: 'off' });
  openModal({
    title: 'Tout effacer ?',
    body: [`Toute ta progression sera perdue pour toujours. Tape ${C.eraseWord} pour confirmer.`, input],
    actions: [
      { label: 'Effacer définitivement', class: 'danger', keepOpen: true, onclick: close => { if (input.value.trim().toUpperCase() === C.eraseWord) { close(); onErase(); } else input.focus(); } },
      { label: 'Annuler', class: 'secondary' },
    ],
  });
}

// Les cinq onglets : Mine, Drones, Saut, Boutique, Plus.
// Chaque onglet a une « clé de structure » : il n'est reconstruit que si elle change ;
// sinon seuls les textes qui ont changé sont mis à jour.
import { CONFIG as C } from '../config.js';
import * as G from '../game.js';
import * as E from '../economy.js';
import { formatNumber as fmtN, formatDuration, formatDepth } from '../format.js';
import { h, setText, setDisabled, setStyle, toggleClass } from './dom.js';
import { ACHIEVEMENTS } from '../achievements.js';
import * as D from '../daily.js';
import * as S from '../shop.js';

let ui = null; // { state(), mode(), actions… } fourni par main.js
export function setupPanels(api) { ui = api; }
const fmt = n => fmtN(n, ui.state().settings.notation);
const dep = m => formatDepth(m, ui.state().settings.notation);
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
// Icône d'interface : image si elle existe, sinon l'emoji de secours
const ico = (name, fallback) => (C.images?.ui?.[name] ? h('img', { src: C.images.ui[name], alt: '', draggable: 'false' }) : fallback);

// ---------- Outils de cartes ----------
function card({ icon, name, count, lines = [], button, locked, extra }) {
  return h('div', { class: 'card' + (locked ? ' locked' : '') },
    h('div', { class: 'icon', 'aria-hidden': 'true' }, icon),
    h('div', { class: 'body' },
      h('div', { class: 'name' }, h('span', {}, name), count !== undefined ? count : null),
      ...lines, extra || null),
    button || null);
}
const line = (text = '') => h('div', { class: 'line' }, text);
function buyButton(onclick, label = 'Acheter') {
  const small = h('small');
  const b = h('button', { class: 'btn', onclick }, label, small);
  b.small = small;
  return b;
}
function sw(checked, onclick, label) {
  return h('button', { class: 'switch', role: 'switch', 'aria-checked': String(checked), 'aria-label': label, onclick });
}
function toggleRow(label, checked, onchange) {
  const b = sw(checked, () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); onchange(v); }, label);
  return h('div', { class: 'toggle-row' }, h('span', {}, label), b);
}

// ---------- Mine : foreuse, améliorations de tap, laboratoire ----------
function labVisible(s) { return s.gens.some(n => n >= C.techRules[0].unlock) || s.techs.some(t => t.some(Boolean)); }

function visibleTechs(s) {
  const list = [];
  s.gens.forEach((n, i) => {
    if (!s.seen[i] || n === 0) return;
    for (let j = 0; j < 3; j++) {
      if (s.techs[i][j]) continue;
      list.push({ i, j, cost: E.techCost(i, j), locked: n < C.techRules[j].unlock });
      break; // une seule (la prochaine) par générateur
    }
  });
  return list.sort((a, b) => a.locked - b.locked || a.cost - b.cost);
}

const mine = {
  key: s => [labVisible(s), s.tapUps.join(), visibleTechs(s).map(t => `${t.i}${t.j}${t.locked}`).join()].join('|'),
  build(s, refs) {
    const drill = buyButton(() => ui.buyDrill(), 'Améliorer');
    refs.drill = { btn: drill, level: h('span', { class: 'count' }), tap: line() };
    const out = [h('h2', {}, 'Foreuse'),
      card({ icon: ico('pickaxe', '⛏️'), name: 'Foreuse', count: refs.drill.level, lines: [refs.drill.tap, line('+1 minerai de base par tap et par niveau')], button: drill })];
    out.push(h('h2', {}, 'Améliorations de tap'));
    refs.tapUps = C.tapUpgrades.map((u, k) => {
      const done = s.tapUps[k];
      const b = done ? h('div', { class: 'done-mark' }, '✓ Acquise') : buyButton(() => ui.buyTapUp(k));
      out.push(card({ icon: ico('laser', '🔦'), name: u.name, lines: [line(`Chaque tap rapporte +${Math.round(u.pct * 100)} % de la production/s`)], button: b }));
      return { btn: done ? null : b, cost: u.cost };
    });
    if (labVisible(s)) {
      refs.labCount = h('p', { class: 'hint' });
      out.push(h('h2', {}, 'Laboratoire'), refs.labCount);
      refs.techs = visibleTechs(s).map(t => {
        const g = C.generators[t.i];
        const b = t.locked ? null : buyButton(() => ui.buyTech(t.i, t.j), 'Rechercher');
        out.push(card({ icon: ico('flask', '🧪'), name: g.techs[t.j], locked: t.locked,
          lines: [line(`${g.name} : production ×2`), line(t.locked ? `Se débloque à ${C.techRules[t.j].unlock} exemplaires` : `Prix : ${fmt(t.cost)}`)], button: b }));
        return { btn: b, cost: t.cost };
      });
    }
    return out;
  },
  update(s, refs) {
    const mode = ui.mode();
    const n = Math.max(1, G.drillCount(s, mode));
    const cost = E.drillCost(s.drill, n);
    setText(refs.drill.level, `niv. ${s.drill}`);
    setText(refs.drill.tap, `Un tap rapporte ${fmt(G.tapValue(s))}`);
    setText(refs.drill.btn.small, `${mode === 'max' ? `×${n} · ` : n > 1 ? `×${n} · ` : ''}${fmt(cost)}`);
    setDisabled(refs.drill.btn, cost > s.ore);
    refs.tapUps.forEach(r => { if (r.btn) { setText(r.btn.small, fmt(r.cost)); setDisabled(r.btn, r.cost > s.ore); } });
    if (refs.labCount) setText(refs.labCount, `Chaque technologie double la production de son générateur. ${s.techs.flat().filter(Boolean).length} / 30 recherchées.`);
    refs.techs?.forEach(r => { if (r.btn) { setText(r.btn.small, fmt(r.cost)); setDisabled(r.btn, r.cost > s.ore); } });
  },
};

// ---------- Drones : les 10 générateurs ----------
const drones = {
  key: s => [s.seen.join(), G.canAutoBuy(s)].join('|'),
  build(s, refs) {
    const out = [];
    if (G.canAutoBuy(s)) out.push(toggleRow("Automate d'achat", s.autoBuy, v => { ui.state().autoBuy = v; }));
    refs.gens = C.generators.map((g, i) => {
      if (!s.seen[i]) {
        out.push(card({ icon: '❔', name: '???', locked: true, lines: [line('Pas encore découvert')] }));
        return null;
      }
      const r = { count: h('span', { class: 'count' }), prod: line(), tierText: line(), bar: h('div'), btn: buyButton(() => ui.buyGen(i)) };
      out.push(card({ icon: g.image ? h('img', { src: g.image, alt: '', draggable: 'false' }) : g.icon, name: g.name, count: r.count, lines: [line(g.desc), r.prod, r.tierText],
        extra: h('div', { class: 'tier' }, r.bar), button: r.btn }));
      return r;
    });
    return out;
  },
  update(s, refs) {
    const total = G.pps(s), mult = G.globalMult(s), mode = ui.mode();
    refs.gens.forEach((r, i) => {
      if (!r) return;
      const owned = s.gens[i];
      const prod = G.genPps(s, i, mult);
      setText(r.count, String(owned));
      setText(r.prod, `${fmt(prod)} /s · ${total > 0 ? Math.round((prod / total) * 100) : 0} % de la production`);
      const next = E.nextTier(owned), prev = [...C.tierThresholds].reverse().find(t => owned >= t) ?? 0;
      setText(r.tierText, next ? `${owned} / ${next} → ×2` : 'Tous les paliers atteints');
      setStyle(r.bar, 'width', next ? `${((owned - prev) / (next - prev)) * 100}%` : '100%');
      const n = mode === 'max' ? Math.max(1, G.genMax(s, i)) : mode;
      const cost = G.genCost(s, i, n);
      setText(r.btn.small, `${n > 1 || mode === 'max' ? `×${n} · ` : ''}${fmt(cost)}`);
      setDisabled(r.btn, cost > s.ore);
    });
  },
};

// ---------- Saut : saut hyperespace, Atelier stellaire, trou de ver ----------
function atelierVisible(s) { return s.stats.jumps > 0 || s.dust > 0 || Object.keys(s.atelier).length > 0; }
function galaxyName(n) { return n <= C.galaxies.length ? C.galaxies[n - 1].name : `Galaxie ${n}`; }

const jump = {
  key: s => [G.jumpUnlocked(s), atelierVisible(s), G.wormholeOpen(s), s.galaxy, JSON.stringify(s.atelier)].join('|'),
  build(s, refs) {
    const out = [];
    const mods = E.galaxyModIds(s.galaxy).map(id => C.galaxyMods[id].text);
    out.push(h('h2', {}, `Galaxie ${s.galaxy} : ${galaxyName(s.galaxy)}`),
      h('p', { class: 'hint' }, mods.length ? `Particularité : ${mods.join(' ; ')}.` : 'Aucune particularité.',
        s.darkMatter ? ` Matière noire : ${s.darkMatter} (production ×${fmt(C.darkMatterMult ** s.darkMatter)}).` : ''));
    if (G.wormholeOpen(s)) {
      const next = galaxyName(s.galaxy + 1);
      out.push(h('div', { class: 'jump-box good' },
        h('div', { class: 'big' }, '🌀 Un trou de ver est ouvert !'),
        h('p', {}, `Il mène à ${next}. Tu gagnes 1 Matière noire (production ×2 pour toujours) et un pouvoir.`),
        h('button', { class: 'btn good wide', onclick: () => ui.confirmWormhole() }, 'Passer le trou de ver')));
    }
    refs.box = h('div', { class: 'jump-box' });
    if (!G.jumpUnlocked(s)) {
      refs.lockText = h('p', {});
      refs.lockBar = h('div');
      refs.box.append(h('div', { class: 'big' }, '🔒 Saut hyperespace'), refs.lockText, h('div', { class: 'progress' }, refs.lockBar));
    } else {
      refs.gainText = h('div', { class: 'big' });
      refs.ownText = h('p', {});
      refs.jumpBtn = h('button', { class: 'btn wide', onclick: () => ui.confirmJump() }, 'Sauter');
      refs.box.append(refs.gainText, refs.ownText, refs.jumpBtn);
    }
    out.push(refs.box);
    if (atelierVisible(s)) {
      refs.dust = h('p', { class: 'hint' });
      out.push(h('h2', {}, 'Atelier stellaire'), refs.dust);
      refs.atelier = C.atelier.map(a => {
        const lvl = G.atelierLevel(s, a.id), cost = G.atelierNextCost(s, a.id);
        const b = cost === null ? h('div', { class: 'done-mark' }, '✓ Max') : buyButton(() => ui.buyAtelier(a.id));
        out.push(card({ icon: ico('anvil', '✨'), name: a.name, count: a.costs.length > 1 ? h('span', { class: 'count' }, `${lvl}/${a.costs.length}`) : undefined,
          lines: [line(a.desc)], button: b }));
        return { btn: cost === null ? null : b, cost };
      });
    }
    return out;
  },
  update(s, refs) {
    if (refs.lockText) {
      const target = C.layers[C.jumpMinLayer - 1].start * G.mods(s).depthMult;
      setText(refs.lockText, `Atteins la couche ${C.jumpMinLayer} (${dep(target)}) pour débloquer le saut. Profondeur : ${dep(G.depth(s))}.`);
      setStyle(refs.lockBar, 'width', `${Math.min(100, (G.depth(s) / target) * 100)}%`);
    }
    if (refs.gainText) {
      const gain = G.jumpGain(s), pct = Math.round(gain * C.crystalBonus * 100);
      setText(refs.gainText, `Sauter maintenant : +${fmt(gain)} cristaux (+${pct} %) et ${fmt(gain)} poussière`);
      setText(refs.ownText, `Cristaux possédés : ${fmt(s.crystals)} (+${fmt(Math.round(s.crystals * C.crystalBonus * 100))} % de production).${G.jumpIsGood(s) ? ' C\'est le bon moment pour sauter !' : ' Le bon moment : quand le saut doublerait tes cristaux.'}`);
      toggleClass(refs.box, 'good', G.jumpIsGood(s));
      setDisabled(refs.jumpBtn, gain <= 0);
    }
    if (refs.dust) setText(refs.dust, `Poussière d'étoile : ${fmt(s.dust)}. Les améliorations restent jusqu'au prochain trou de ver.`);
    refs.atelier?.forEach(r => { if (r.btn) { setText(r.btn.small, `${fmt(r.cost)} ✨`); setDisabled(r.btn, r.cost > s.dust); } });
  },
};

// ---------- Boutique : récompense quotidienne, missions, gemmes ----------
const shop = {
  key: s => [D.dailyAvailable(s), s.daily.cycle, s.missions.day, s.missions.list.map(m => m.claimed).join(), s.missions.bonusClaimed, s.cosmetics.owned.join()].join('|'),
  build(s, refs) {
    const out = [h('h2', {}, 'Récompense quotidienne')];
    const strip = h('div', { class: 'daily-strip' });
    C.daily.forEach((r, k) => strip.append(h('div', { class: k < s.daily.cycle ? 'past' : k === s.daily.cycle ? 'today' : '', title: r.label }, `J${k + 1}`)));
    const avail = D.dailyAvailable(s);
    out.push(strip, h('p', { class: 'hint' }, `Jour ${s.daily.cycle + 1} : ${D.dailyReward(s).label}`),
      h('button', { class: 'btn wide ' + (avail ? 'good' : ''), disabled: !avail, onclick: () => ui.claimDaily() }, avail ? 'Prendre la récompense' : 'Reviens demain !'));

    out.push(h('h2', {}, 'Missions du jour'));
    refs.missions = s.missions.list.map((m, k) => {
      const progress = line(), b = m.claimed ? h('div', { class: 'done-mark' }, '✓') : buyButton(() => ui.claimMission(k), `+${m.reward} 💎`);
      out.push(card({ icon: ico('target', '🎯'), name: D.missionText(m).replace(/\d{4,}/, x => fmt(+x)), lines: [progress], button: b }));
      return { m, progress, btn: m.claimed ? null : b };
    });
    out.push(h('p', { class: 'hint' }, s.missions.bonusClaimed ? 'Bonus des 3 missions obtenu ✓' : `Les 3 missions terminées : +${C.missions.allBonus} 💎 de bonus.`));

    out.push(h('h2', {}, 'Boutique de gemmes'));
    const items = [['turbo', () => ui.buyTurbo()], ['warp', () => ui.buyWarp()], ['magnet', () => ui.buyMagnet()]];
    refs.shop = items.map(([id, fn]) => {
      const it = C.shop[id], b = buyButton(fn);
      out.push(card({ icon: ico(id, it.icon), name: it.name, lines: [line(it.desc)], button: b }));
      return { id, btn: b, cost: it.cost };
    });

    refs.skins = [];
    const kinds = [['asteroid', "Apparences d'astéroïde"], ['drones', 'Couleur des drones'], ['backgrounds', "Fonds d'écran"]];
    for (const [kind, title] of kinds) {
      out.push(h('h2', {}, title));
      const grid = h('div', { class: 'grid2' });
      for (const sk of C.skins[kind]) {
        const owned = S.owns(s, sk.id);
        const b = owned ? h('button', { class: 'btn secondary', onclick: () => ui.equip(kind, sk.id) }, 'Choisir') : buyButton(() => ui.buySkin(kind, sk.id));
        grid.append(h('div', { class: 'tile' }, sk.image ? h('img', { class: 'thumb', src: sk.image, alt: '' }) : null, h('b', {}, sk.name), b));
        if (!owned) refs.skins.push({ btn: b, cost: sk.cost });
      }
      out.push(grid);
    }
    out.push(h('p', { class: 'hint' }, 'Les apparences sont purement décoratives. Aucune gemme ne s\'achète avec de l\'argent réel.'));
    return out;
  },
  update(s, refs) {
    refs.missions.forEach(r => {
      const m = r.m;
      const show = v => (m.id === 'playtime' ? formatDuration(v) : m.id === 'depth' ? dep(v) : fmt(Math.floor(v)));
      setText(r.progress, `${show(Math.min(m.progress, m.target))} / ${show(m.target)}`);
      if (r.btn) setDisabled(r.btn, !D.missionDone(m));
    });
    refs.shop.forEach(r => {
      setText(r.btn.small, `${r.cost} 💎`);
      setDisabled(r.btn, s.gems < r.cost || (r.id === 'turbo' && S.turboFull(s)));
    });
    refs.skins.forEach(r => { setText(r.btn.small, `${r.cost} 💎`); setDisabled(r.btn, s.gems < r.cost); });
  },
};

// ---------- Plus : succès, statistiques, apparences, réglages ----------
let moreTab = 'ach';
const more = {
  key: s => [Math.floor(G.gameProgress(s) * 1000), s.galaxy, moreTab, moreTab === 'ach' ? Object.keys(s.achievements).length : '', moreTab === 'look' ? JSON.stringify(s.cosmetics) : ''].join('|'),
  build(s, refs) {
    const tabs = [['ach', 'Succès'], ['stats', 'Stats'], ['look', 'Apparences'], ['settings', 'Réglages']];
    const out = [progressView(s), h('div', { class: 'subtabs', role: 'tablist' }, tabs.map(([id, label]) =>
      h('button', { role: 'tab', 'aria-selected': String(moreTab === id), onclick: () => { moreTab = id; if (id === 'stats') ui.openedStats(); ui.refresh(); } }, label)))];
    if (moreTab === 'ach') out.push(...achievementsView(s));
    if (moreTab === 'stats') { refs.stats = h('div'); out.push(refs.stats); }
    if (moreTab === 'look') out.push(...looksView(s));
    if (moreTab === 'settings') out.push(...settingsView(s));
    return out;
  },
  update(s, refs) {
    if (refs.stats) {
      const rows = statsRows(s);
      if (refs.stats.childElementCount !== rows.length) refs.stats.replaceChildren(...rows.map(() => h('div', { class: 'stat-row' }, h('span'), h('span'))));
      rows.forEach(([a, b], k) => { const row = refs.stats.children[k]; setText(row.children[0], a); setText(row.children[1], b); });
    }
  },
};

// Encadré « Progression du jeu » : où on en est avant la fin des 5 galaxies
function progressView(s) {
  const total = C.galaxies.length, pct = G.gameProgress(s) * 100;
  const done = Math.min(s.galaxy - 1, total);
  const lines = [];
  if (s.galaxy > total) {
    lines.push('Les 5 galaxies sont terminées : bravo !', `Mode infini : galaxie ${s.galaxy}.`);
  } else {
    const best = Math.round(s.galaxyBest * 100);
    const next = C.layers[G.layer(s) + 1];
    lines.push(`Galaxie ${s.galaxy} / ${total} : ${galaxyName(s.galaxy)} · ${best} % parcourus`);
    lines.push(next
      ? `Prochaine couche : ${next.name} à ${formatDepth(next.start * G.mods(s).depthMult, s.settings.notation)}`
      : 'Cœur stellaire atteint : le trou de ver est ouvert (onglet Saut).');
  }
  lines.push(`Galaxies terminées : ${done} / ${total} · Succès : ${Object.keys(s.achievements).length} / ${ACHIEVEMENTS.length}`);
  const shown = pct >= 100 ? '100' : pct.toFixed(1).replace('.', ',');
  return h('div', { class: 'jump-box' },
    h('div', { class: 'big' }, `Progression du jeu : ${shown} %`),
    h('div', { class: 'progress' }, h('div', { style: `width:${Math.min(100, pct)}%` })),
    ...lines.map(t => h('p', { class: 'hint', style: 'margin:4px 0' }, t)));
}

function achievementsView(s) {
  const n = Object.keys(s.achievements).length;
  const bonus = Math.round(n * G.achBonus(s) * 100);
  return [h('p', { class: 'hint' }, `${n} / ${ACHIEVEMENTS.length} succès · +${bonus} % de production`),
    ...ACHIEVEMENTS.map(a => {
      const got = !!s.achievements[a.id];
      const hidden = a.secret && !got;
      return h('div', { class: 'ach' + (got ? '' : ' off') },
        h('div', { class: 'medal', 'aria-hidden': 'true' }, got ? (a.secret ? ico('crystal', '🌟') : ico('trophy', '🏅')) : ico('lock', '🔒')),
        h('div', {}, h('div', { class: 't' }, hidden ? '???' : a.name), h('div', { class: 'd' }, hidden ? 'Succès secret' : a.desc)));
    })];
}

function statsRows(s) {
  const st = s.stats;
  return [
    ['Temps de jeu total', formatDuration(st.playTime)],
    ['Taps', fmt(st.taps)],
    ['Minerai extrait à vie', fmt(s.oreLife)],
    ['Minerai extrait dans la partie', fmt(s.oreRun)],
    ['Profondeur maximale', dep(st.maxDepth)],
    ['Sauts hyperespace', fmt(st.jumps)],
    ['Galaxies terminées', fmt(st.galaxies)],
    ['Météorites attrapées', fmt(st.meteors)],
    ['Comètes attrapées', fmt(st.comets)],
    ['Essaims complets', fmt(st.swarms)],
    ['Gemmes gagnées', fmt(st.gemsEarned)],
    ['Gemmes dépensées', fmt(st.gemsSpent)],
    ['Première partie', new Date(st.firstPlay).toLocaleDateString('fr-FR')],
  ];
}

function looksView(s) {
  const out = [];
  const groups = [
    ['asteroid', "Astéroïde", [...C.skins.asteroid, C.skins.exclusiveAsteroid], s.cosmetics.asteroid],
    ['drones', 'Drones', C.skins.drones, s.cosmetics.drones],
    ['backgrounds', 'Fond', C.skins.backgrounds, s.cosmetics.bg],
  ];
  for (const [kind, title, list, current] of groups) {
    out.push(h('h2', {}, title));
    const grid = h('div', { class: 'grid2' });
    const tile = (id, name, image) => h('div', { class: 'tile' + (current === id ? ' selected' : '') }, image ? h('img', { class: 'thumb', src: image, alt: '' }) : null, h('b', {}, name),
      h('button', { class: 'btn secondary', onclick: () => ui.equip(kind, id), disabled: current === id }, current === id ? 'Équipé' : 'Choisir'));
    grid.append(tile('', 'Par défaut'));
    list.filter(x => S.owns(s, x.id)).forEach(x => grid.append(tile(x.id, x.name, x.image)));
    out.push(grid);
  }
  out.push(h('p', { class: 'hint' }, 'Achète de nouvelles apparences dans la Boutique.'));
  return out;
}

// Paramètres complets : utilisés dans l'onglet Plus et dans la fenêtre ⚙️
function slider(label, value, oninput) {
  const out = h('span', { class: 'slider-value' }, Math.round(value * 100) + ' %');
  const input = h('input', { type: 'range', min: 0, max: 100, value: Math.round(value * 100), 'aria-label': label,
    oninput: e => { out.textContent = e.target.value + ' %'; oninput(e.target.value / 100); } });
  return h('div', { class: 'toggle-row' }, h('span', {}, label), h('div', { class: 'slider' }, input, out));
}

export function settingsView(s) {
  const st = s.settings;
  const notation = h('select', { 'aria-label': 'Notation des nombres', onchange: e => { st.notation = e.target.value; ui.refresh(); } },
    h('option', { value: 'standard', selected: st.notation === 'standard' }, 'Lettres'),
    h('option', { value: 'scientific', selected: st.notation === 'scientific' }, 'Scientifique'));
  const exportArea = h('textarea', { readonly: true, 'aria-label': 'Texte de sauvegarde', hidden: true });
  const importArea = h('textarea', { 'aria-label': 'Coller une sauvegarde', placeholder: 'Colle ici un texte de sauvegarde' });
  return [
    h('h2', {}, 'Son'),
    toggleRow('Effets sonores', st.sound, v => { st.sound = v; ui.applySettings(); }),
    slider('Volume des effets', st.volume, v => { st.volume = v; ui.applySettings(); }),
    toggleRow("Musique d'ambiance", st.music, v => { st.music = v; ui.applySettings(); }),
    slider('Volume de la musique', st.musicVolume, v => { st.musicVolume = v; ui.applySettings(); }),
    h('h2', {}, 'Affichage'),
    h('div', { class: 'toggle-row' }, h('span', {}, 'Nombres'), h('div', { style: 'width:55%' }, notation)),
    toggleRow("Nombres qui s'envolent au tap", st.floatingText, v => { st.floatingText = v; }),
    toggleRow("Économie de batterie (moins d'animations)", st.eco, v => { st.eco = v; ui.applySettings(); }),
    toggleRow('Vibration', st.vibration, v => { st.vibration = v; }),
    h('h2', {}, 'Jeu'),
    toggleRow('Confirmer avant un saut hyperespace', st.confirmJump, v => { st.confirmJump = v; }),
    h('button', { class: 'btn secondary wide', onclick: () => ui.restartTutorial() }, 'Revoir le tutoriel'),
    h('h2', {}, 'Sauvegarde'),
    h('p', { class: 'hint' }, ui.saveStatus()),
    h('button', { class: 'btn secondary wide', onclick: () => ui.saveNow() }, 'Sauvegarder maintenant'),
    h('div', { style: 'height:8px' }),
    h('button', { class: 'btn secondary wide', onclick: () => { exportArea.hidden = false; exportArea.value = ui.exportText(); exportArea.select(); navigator.clipboard?.writeText(exportArea.value).catch(() => {}); } }, 'Exporter (copier le texte)'),
    exportArea, h('div', { style: 'height:8px' }), importArea,
    h('button', { class: 'btn secondary wide', onclick: () => ui.importText(importArea.value) }, 'Importer'),
    h('h2', {}, 'Zone dangereuse'),
    h('button', { class: 'btn danger wide', onclick: () => ui.confirmErase() }, 'Tout effacer et recommencer'),
    h('h2', {}, 'À propos'),
    h('button', { class: 'btn secondary wide', onclick: () => ui.showCredits() }, 'Crédits'),
    h('p', { class: 'hint' }, `${C.title} · version ${C.version} · créé par ${C.creator}`),
  ];
}

// ---------- Pastilles rouges des onglets ----------
export function badges(s) {
  const techAffordable = s.gens.some((n, i) => [0, 1, 2].some(j => G.techAvailable(s, i, j) && E.techCost(i, j) <= s.ore));
  const tapAffordable = C.tapUpgrades.some((u, k) => !s.tapUps[k] && u.cost <= s.ore);
  const atelierAffordable = C.atelier.some(a => { const c = G.atelierNextCost(s, a.id); return c !== null && c <= s.dust; });
  return {
    mine: techAffordable || tapAffordable,
    drones: false,
    jump: G.wormholeOpen(s) || (G.jumpUnlocked(s) && G.jumpIsGood(s)) || atelierAffordable,
    shop: D.dailyAvailable(s) || D.missionsClaimable(s),
    more: Object.keys(s.achievements).length > (ui.seenAchievements?.() ?? 0),
  };
}

export const PANELS = { mine, drones, jump, shop, more };

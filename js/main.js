// Démarrage : charge la partie, branche l'interface, lance les deux boucles.
import { CONFIG as C } from './config.js';
import * as G from './game.js';
import * as E from './economy.js';
import * as Ev from './events.js';
import * as D from './daily.js';
import * as S from './shop.js';
import { load, save as saveLocal, exportSave, importSave, newState, migrate, serialize, safeStorage, localSaveWorks } from './state.js';
import { initCloud, pushCloud, deleteCloud, cloudReady } from './cloud.js';
import { checkAchievements, unlock } from './achievements.js';
import { formatNumber } from './format.js';
import { sfx, setSound, setMusic, setVolumes, unlockAudio } from './audio.js';
import { $, h, banner, vibrate, modalOpen, openModal } from './ui/dom.js';
import * as Scene from './ui/scene.js';
import { updateTopbar } from './ui/topbar.js';
import { PANELS, setupPanels, badges, settingsView } from './ui/panels.js';
import * as M from './ui/modals.js';
import { initTutorial, checkNovelties, restartTutorial } from './ui/tutorial.js';

// ---------- État ----------
const loaded = load();
let s = loaded.state;
const localSavedAt = loaded.fresh ? 0 : s.lastSeen;
const localOk = localSaveWorks(); // le navigateur garde-t-il la partie ? // date de la sauvegarde locale, avant que le jeu tourne
let speed = 1, buyMode = 1, activeTab = 'mine', seenAch = Object.keys(s.achievements).length;
let lastTick = Date.now(), hiddenAt = 0, lastPurchase = Date.now(), resetting = false;
const fmt = n => formatNumber(n, s.settings.notation);
M.setFormatter(fmt);

// Sauvegarde : locale à chaque fois ; dans le compte Claude au plus toutes les 60 s, ou tout de suite si now est vrai
let lastCloud = 0;
function save(state = s, now = true) {
  saveLocal(state);
  if (now || Date.now() - lastCloud > 60000) { lastCloud = Date.now(); pushCloud(serialize(state)); }
}

// ---------- Hauteur réelle de l'écran ----------
// En appli plein écran sur iPhone, la page croit l'écran plus petit (bande vide sous les onglets) :
// on prend alors la hauteur physique de l'écran.
function fitScreen() {
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const portrait = innerHeight >= innerWidth;
  const h = standalone && portrait ? Math.max(innerHeight, screen.height) : innerHeight;
  document.documentElement.style.setProperty('--app-h', h + 'px');
}
fitScreen();
addEventListener('resize', fitScreen);
addEventListener('orientationchange', () => setTimeout(fitScreen, 300));

// ---------- Apparence ----------
function renderAsteroid() {
  const L = C.layers[G.layer(s)];
  Scene.renderAsteroid({ skin: S.findSkin(s.cosmetics.asteroid), layerColor: L.color, layerColor2: L.color2, seed: s.stats.jumps + s.galaxy * 1000 });
}
function applyLook() {
  const g = C.galaxies[s.galaxy - 1];
  document.documentElement.style.setProperty('--hue', `${g ? g.hue : (s.galaxy * 47) % 360}deg`);
  const bg = S.findSkin(s.cosmetics.bg);
  $('#bg').style.background = bg ? (bg.image ? `url(${bg.image}) center / cover, ${bg.css}` : bg.css) : '';
  renderAsteroid();
  Scene.setDrones(s.gens, S.findSkin(s.cosmetics.drones));
}
function applySettings() {
  setSound(s.settings.sound);
  setVolumes(s.settings.volume, s.settings.musicVolume);
  setMusic(s.settings.music);
  Scene.setEco(s.settings.eco);
}

// ---------- Onglets et panneau ----------
const panel = $('#panel'), tabsEl = $('#tabs');
let panelKey = null, refs = {};
const tabButtons = {};
for (const t of C.tabs) {
  const badge = h('span', { class: 'badge', hidden: true });
  const b = h('button', { role: 'tab', 'aria-selected': String(t.id === activeTab), onclick: () => selectTab(t.id) },
    h('span', { class: 'ico', 'aria-hidden': 'true' }, t.image ? h('img', { src: t.image, alt: '', draggable: 'false' }) : t.icon), t.name, badge);
  b.badge = badge;
  tabButtons[t.id] = b;
  tabsEl.append(b);
}
tabsEl.setAttribute('role', 'tablist');
if (C.images?.ui?.gem) $('#gems').firstChild.replaceWith(h('img', { src: C.images.ui.gem, alt: '' }));
function selectTab(id) {
  activeTab = id;
  for (const [k, b] of Object.entries(tabButtons)) b.setAttribute('aria-selected', String(k === id));
  if (id === 'more') seenAch = Object.keys(s.achievements).length;
  panelKey = null;
  panel.scrollTop = 0;
  refreshPanel();
}
function refreshPanel() {
  const p = PANELS[activeTab];
  const key = p.key(s);
  if (key !== panelKey) {
    panelKey = key; refs = {};
    const top = panel.scrollTop;
    panel.replaceChildren(...p.build(s, refs));
    panel.scrollTop = top;
  }
  p.update(s, refs);
}
function refreshBadges() {
  const b = badges(s);
  for (const [k, btn] of Object.entries(tabButtons)) btn.badge.hidden = !b[k] || k === activeTab && k === 'more';
}

// Sélecteur ×1 / ×10 / ×100 / Max
const modeEl = $('#buy-mode');
for (const m of [1, 10, 100, 'max']) {
  modeEl.append(h('button', { role: 'radio', 'aria-checked': String(m === buyMode), onclick: e => {
    buyMode = m;
    modeEl.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === e.currentTarget)));
    refreshPanel();
  } }, m === 'max' ? 'Max' : `×${m}`));
}

// ---------- Actions de l'interface ----------
function bought(ok) {
  if (ok) { sfx('buy'); lastPurchase = Date.now(); refreshPanel(); } else sfx('error');
  return ok;
}
function doJump() {
  Scene.hyperspace(); sfx('jump');
  setTimeout(() => { G.jump(s); applyLook(); save(s); refreshPanel(); }, 800);
}
function doWormhole() {
  Scene.hyperspace(); sfx('jump');
  setTimeout(() => {
    const finished = s.galaxy, power = C.galaxies[finished - 1]?.powerText;
    G.wormhole(s);
    applyLook(); save(s); refreshPanel();
    const intro = () => M.galaxyIntroModal(s.galaxy, power);
    if (C.galaxies[finished - 1]?.power === 'end') M.endModal(s, intro); else intro();
  }, 800);
}
setupPanels({
  state: () => s,
  mode: () => buyMode,
  refresh: () => { panelKey = null; refreshPanel(); },
  seenAchievements: () => seenAch,
  buyGen: i => bought(G.buyGen(s, i, buyMode) > 0),
  buyDrill: () => bought(G.buyDrill(s, buyMode) > 0),
  buyTapUp: k => bought(G.buyTapUp(s, k)),
  buyTech: (i, j) => bought(G.buyTech(s, i, j)),
  buyAtelier: id => bought(G.buyAtelier(s, id)),
  confirmJump: () => (s.settings.confirmJump ? M.jumpModal(s, doJump) : doJump()),
  confirmWormhole: () => M.wormholeModal(s, doWormhole),
  claimDaily: () => {
    const r = D.claimDaily(s);
    if (!r) return;
    sfx('achievement');
    banner(`🎁 Récompense du jour : <b>${r.reward.label}</b>${r.skin ? ` · nouvelle apparence : <b>${r.skin.name}</b>` : ''}`);
    save(s); refreshPanel();
  },
  claimMission: k => { if (D.claimMission(s, k)) { sfx('achievement'); save(s); refreshPanel(); } },
  buyTurbo: () => { if (bought(S.buyTurbo(s))) save(s); },
  buyWarp: () => { const g = S.buyWarp(s); if (bought(g > 0)) { banner(`⏩ Saut temporel : <b>+${fmt(g)}</b> minerai`); save(s); } },
  buyMagnet: () => { if (bought(S.buyMagnet(s))) save(s); },
  buySkin: (kind, id) => { if (bought(S.buySkin(s, kind, id))) { applyLook(); save(s); } },
  equip: (kind, id) => { S.equip(s, kind, id); applyLook(); save(s); panelKey = null; refreshPanel(); },
  openedStats: () => unlock(s, 'secret-curieux'),
  applySettings,
  exportText: () => exportSave(s),
  importText: text => {
    try { const imported = importSave(text); resetting = true; saveLocal(imported); pushCloud(serialize(imported)).finally(() => location.reload()); }
    catch { openModal({ title: 'Import impossible', body: ['Ce texte de sauvegarde est illisible.'] }); }
  },
  confirmErase: () => M.eraseModal(() => { resetting = true; safeStorage.removeItem(C.saveKey); deleteCloud().finally(() => location.reload()); }),
  showCredits: () => M.creditsModal(),
  restartTutorial: () => { document.querySelectorAll('.modal-back').forEach(m => m.remove()); selectTab('mine'); restartTutorial(); },
  saveStatus: () => (cloudReady() ? 'Ta partie est sauvegardée dans ton compte Claude (et sur cet appareil).' : localOk ? 'Ta partie est sauvegardée sur cet appareil, dans ce navigateur.' : 'Attention : ce navigateur ne garde pas ta partie. Utilise Exporter pour la conserver.'),
  saveNow: () => { save(s); banner('💾 Partie sauvegardée'); },
});

// ---------- Bouton ⚙️ : tous les paramètres dans une fenêtre ----------
$('#gems').addEventListener('click', () => selectTab('shop'));
$('#settings-btn').addEventListener('click', () => openModal({ title: '⚙️ Paramètres', body: settingsView(s), actions: [{ label: 'Fermer' }] }));

// ---------- Taps ----------
const asteroidBtn = $('#asteroid');
function doTap(x, y) {
  unlockAudio();
  const value = G.tap(s);
  if (!value) return;
  const L = C.layers[G.layer(s)];
  Scene.bump();
  Scene.burst(x, y, L.color, 7);
  if (s.settings.floatingText) Scene.floatText(x, y - 20, `+${fmt(value)}`);
  sfx('tap');
  vibrate(s.settings.vibration);
  // gemme rare au tap, plafonnée par jour
  const radar = G.atelierLevel(s, 'radar') ? G.atelierDef('radar') : null;
  const cap = radar ? radar.cap : C.gems.tapDailyCap;
  if (s.today.tapGems < cap && Math.random() < C.gems.tapChance * (radar ? radar.chanceMult : 1)) {
    s.today.tapGems++;
    S.addGems(s, 1);
    Scene.floatText(x, y - 50, '+1 💎', '#6fe3ff');
  }
}
asteroidBtn.addEventListener('pointerdown', e => {
  e.preventDefault();
  const p = Scene.scenePoint(e.clientX, e.clientY);
  doTap(p.x, p.y);
});
asteroidBtn.addEventListener('click', e => {
  if (e.detail !== 0) return; // clavier uniquement (Entrée / Espace)
  const r = asteroidBtn.getBoundingClientRect();
  const p = Scene.scenePoint(r.left + r.width / 2, r.top + r.height / 2);
  doTap(p.x, p.y);
});
G.on('tap', ({ burst }) => { if (burst >= C.tapCapPerSecond) unlock(s, 'secret-fee'); });

// ---------- Réactions aux événements du jeu ----------
G.on('layer', l => {
  const L = C.layers[l];
  banner(`⛏️ Nouvelle couche : <b>${L.name}</b> · gains ×${String(L.mult).replace('.', ',')}`);
  sfx('layer');
  renderAsteroid();
});
G.on('achievement', a => {
  banner(`🏅 Succès : <b>${a.secret ? '🌟 ' : ''}${a.name}</b> · +1 % production, +${a.secret ? C.achievements.secretReward : C.achievements.reward} 💎`);
  sfx('achievement');
});
for (const ev of ['buyGen', 'tech', 'drill', 'tapUp', 'atelier', 'spend']) G.on(ev, () => { lastPurchase = Date.now(); });
G.on('buyGen', () => Scene.setDrones(s.gens, S.findSkin(s.cosmetics.drones)));
G.on('meteorSpawn', ttl => Scene.showMeteor(ttl, () => Ev.collectMeteor(s)));
G.on('meteorGone', () => Scene.hideMeteor());
G.on('meteor', ({ effect, amount }) => {
  const p = Scene.meteorPos();
  Scene.hideMeteor();
  Scene.burst(p.x, p.y, '#ffc94a', 14);
  Scene.floatText(p.x, p.y, amount ? `+${fmt(amount)}` : effect.gems ? `+${effect.gems} 💎` : effect.name, '#ffd966');
  banner(`${effect.icon} <b>${effect.name}</b>${effect.duration ? ` pendant ${Math.round(s.effects[effect.id])} s` : ''}`);
  sfx('meteor');
});
G.on('swarmSpawn', cfg => Scene.showSwarm(cfg, p => {
  const amount = Ev.collectComet(s);
  if (amount) { Scene.burst(p.x, p.y, '#9be7ff', 8); Scene.floatText(p.x, p.y, `+${fmt(amount)}`, '#bdf'); sfx('comet'); }
}));
G.on('swarmGone', () => Scene.hideSwarm());
G.on('swarm', () => banner(`☄️ <b>Essaim complet !</b> +${C.comets.fullBonusGems} 💎`));

// ---------- Hors ligne ----------
function handleReturn(now) {
  const result = G.computeOffline(s, now);
  s.lastSeen = Math.max(s.lastSeen, now);
  lastPurchase = Date.now();
  if (result.elapsed < C.offline.minSeconds || result.gain <= 0) return;
  G.addOre(s, result.gain);
  M.offlineModal(s, result, () => save(s));
}

document.addEventListener('visibilitychange', () => {
  const now = Date.now();
  if (document.hidden) { hiddenAt = now; if (!resetting) save(s); }
  else if (hiddenAt && now - hiddenAt > C.hiddenAfterSeconds * 1000) { handleReturn(now); lastTick = now; }
});
window.addEventListener('pagehide', () => { if (!resetting) save(s); });

// ---------- Boucle logique : 10 fois par seconde ----------
let acc1 = 0, accSave = 0, accPanel = 0;
function logicTick() {
  const now = Date.now();
  let dt = (now - lastTick) / 1000;
  lastTick = now;
  if (dt < 0) dt = 0; // l'horloge a reculé : on ignore
  if (dt > C.hiddenAfterSeconds) { handleReturn(now); return; } // veille sans changement de visibilité
  s.lastSeen = Math.max(s.lastSeen, now);
  const gdt = dt * speed;
  G.tick(s, gdt);
  Ev.update(s, gdt);
  updateTopbar(s);
  if ((accPanel += dt) >= 0.25) { accPanel = 0; refreshPanel(); }
  if ((acc1 += dt) >= 1) {
    acc1 = 0;
    D.ensureDay(s, now);
    D.refreshMissions(s);
    checkAchievements(s);
    const hour = new Date(now).getHours();
    if (hour >= 2 && hour < 4) unlock(s, 'secret-nuit');
    if (!document.hidden && now - lastPurchase >= C.achievements.secrets.find(x => x.id === 'zen').seconds * 1000) unlock(s, 'secret-zen');
    checkNovelties(s);
    refreshBadges();
    Scene.setCracks(E.layerProgress(G.depth(s), G.mods(s).depthMult));
  }
  if ((accSave += dt) >= C.saveEverySeconds && !resetting) { accSave = 0; save(s, false); }
}

// ---------- Démarrage ----------
Scene.initScene();
applySettings();
applyLook();
D.initMissions(() => s);
D.ensureDay(s);
initTutorial(() => s);
Ev.scheduleMeteor(s, !s.tutorial.done);
Ev.scheduleComets(s);
selectTab('mine');
updateTopbar(s);
if (loaded.corrupted) openModal({ title: 'Sauvegarde illisible', body: ['Ta sauvegarde était abîmée : elle a été mise de côté et une nouvelle partie commence.'] });
if (loaded.fresh) M.galaxyIntroModal(1);
else handleReturn(Date.now());
setInterval(logicTick, 100);

// Sauvegarde du compte Claude : on garde la plus récente des deux
initCloud().then(remote => {
  if (!remote && !localOk) {
    openModal({ title: 'Sauvegarde impossible ici', body: ['Ce navigateur ne garde pas ta partie : elle sera perdue en fermant la page.', 'Connecte-toi à Claude pour la sauvegarder dans ton compte, ou utilise Paramètres ⚙️ › Exporter pour garder un texte de sauvegarde, que tu pourras importer plus tard.'] });
    return;
  }
  if (!remote || resetting) return;
  let rs = null;
  try { if (remote.json) rs = migrate(JSON.parse(remote.json)); } catch { rs = null; }
  if (rs && rs.lastSeen > localSavedAt) adoptState(rs);
  else save(s);
});
function adoptState(next) {
  s = next;
  document.querySelectorAll('.modal-back').forEach(m => m.remove());
  if (s.tutorial.done) $('#bubble').hidden = true;
  seenAch = Object.keys(s.achievements).length;
  applySettings(); applyLook(); updateTopbar(s);
  panelKey = null; refreshPanel();
  saveLocal(s);
  handleReturn(Date.now());
}

// Premier geste : débloque le son (exigé par les navigateurs)
window.addEventListener('pointerdown', () => { unlockAudio(); if (s.settings.music) setMusic(true); }, { once: true });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Mise à jour publiée : le nouveau service worker prend la main, on recharge une fois (la partie est sauvegardée avant)
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    save(s);
    location.reload();
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
}

if (new URLSearchParams(location.search).get('debug') === '1') {
  import('./debug.js').then(m => m.initDebug({
    state: () => s,
    setSpeed: v => { speed = v; },
    simulateAbsence: secs => { s.lastSeen -= secs * 1000; handleReturn(Date.now()); },
  }));
}
// Accès console pour les tests manuels
globalThis.__mineur = { get state() { return s; }, G, newState };

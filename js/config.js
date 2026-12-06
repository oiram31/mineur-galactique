// Mineur Galactique — TOUTES les données de game design : prix, effets, couches, textes, galaxies.
// Pour changer de thème (pirate, potager…), il suffit de modifier ce fichier.

export const CONFIG = {
  version: '1.3.3',
  title: 'Mineur Galactique',
  creator: 'Thomas',
  saveKey: 'mineur-galactique-save',

  // ---------- Monnaies et formules ----------
  currency: { ore: 'minerai', gems: 'gemmes', crystals: "Cristaux d'étoile", dust: "Poussière d'étoile", dark: 'Matière noire' },
  genCostGrowth: 1.15,
  crystalBonus: 0.015,          // +1,5 % de production par cristal
  achievementBonus: 0.01,       // +1 % par succès
  darkMatterMult: 2,            // ×2 par matière noire
  crystalDivisor: 1e6,          // cristaux = racine cubique(minerai de la galaxie / 1 000 000)
  jumpMinLayer: 5,              // saut débloqué à la couche 5
  tapCapPerSecond: 20,
  tierThresholds: [25, 50, 100, 150, 200, 250, 300, 400, 500],

  drill: { baseCost: 10, growth: 1.12 },
  tapUpgrades: [
    { id: 'laser', name: 'Foreuse laser', cost: 1e3, pct: 0.01 },
    { id: 'ultrason', name: 'Foreuse à ultrasons', cost: 5e4, pct: 0.01 },
    { id: 'thermique', name: 'Foreuse thermique', cost: 5e6, pct: 0.02 },
    { id: 'antimatiere', name: 'Foreuse à antimatière', cost: 5e8, pct: 0.02 },
    { id: 'singularite', name: 'Foreuse à singularité', cost: 5e10, pct: 0.04 },
  ],

  offline: { rate: 0.5, capHours: 2, minSeconds: 60, doublerGems: 5 },
  hiddenAfterSeconds: 60,       // appli cachée plus longtemps : compté comme hors ligne

  // Images (fournies par le créateur) ; sans elles, le jeu redessine tout en SVG
  images: {
    asteroid: 'images/asteroide.png',
    meteor: 'images/meteorite.png',
    comet: 'images/comete.png',
    background: 'images/fond.webp',
    // petites icônes d'interface
    ui: Object.fromEntries(['gem', 'crystal', 'dust', 'dark', 'turbo', 'warp', 'magnet', 'pickaxe', 'flask', 'anvil', 'trophy', 'gift', 'target', 'portal', 'laser', 'lock'].map(id => [id, `images/ui/${id}.png`])),
  },

  // ---------- Couches ----------
  layers: [
    { name: 'Croûte de poussière', start: 0, mult: 1, color: '#8a8d93', ore: 'Fer' },
    { name: 'Régolithe rouge', start: 30, mult: 1.25, color: '#a8452e', ore: 'Nickel' },
    { name: 'Glace profonde', start: 120, mult: 1.5, color: '#8fd3f4', ore: 'Cuivre givré' },
    { name: 'Veine de cobalt', start: 400, mult: 2, color: '#2f55d4', ore: 'Cobalt' },
    { name: 'Grottes de cristal', start: 1200, mult: 2.5, color: '#2ec4b6', ore: 'Quartz lunaire' },
    { name: 'Manteau de basalte', start: 4000, mult: 3, color: '#2d5a3d', ore: 'Titane' },
    { name: 'Mer de magma', start: 15000, mult: 4, color: '#f2711c', ore: 'Platine' },
    { name: 'Couche radioactive', start: 60000, mult: 5, color: '#7cff3a', ore: 'Uranium' },
    { name: 'Noyau de néon', start: 250000, mult: 6, color: '#e03fd8', ore: 'Néonium' },
    { name: 'Cœur stellaire', start: 1000000, mult: 8, color: '#f5c542', color2: '#8e44ff', ore: 'Étoilium' },
  ],

  // ---------- Générateurs ----------
  generators: [
    { id: 'eclaireur', name: 'Drone éclaireur', cost: 15, prod: 0.1, image: 'images/gen1.png', icon: '🛰️', color: '#9be7ff', desc: 'Petit drone qui gratte la surface',
      techs: ['Batteries graphène', 'Capteurs sismiques', 'Essaim coordonné'] },
    { id: 'foreur', name: 'Drone foreur', cost: 100, prod: 1, image: 'images/gen2.png', icon: '🚁', color: '#ffd166', desc: 'Perce des puits de quelques mètres',
      techs: ['Mèches en diamant', 'Refroidissement liquide', 'Forage en grappe'] },
    { id: 'excavatrice', name: 'Excavatrice', cost: 1100, prod: 8, image: 'images/gen3.png', icon: '🚜', color: '#ff9f43', desc: 'Engin à chenilles qui avale la roche',
      techs: ['Chenilles renforcées', 'Godets géants', 'Pilote automatique'] },
    { id: 'plateforme', name: 'Plateforme minière', cost: 12000, prod: 47, image: 'images/gen4.png', icon: '🏗️', color: '#c8d6e5', desc: "Base posée sur l'astéroïde",
      techs: ['Modules empilables', 'Ascenseur de fret', 'Colonie de mineurs'] },
    { id: 'raffinerie', name: 'Raffinerie orbitale', cost: 130000, prod: 260, image: 'images/gen5.png', icon: '🛸', color: '#54a0ff', desc: 'Tourne autour et raffine le minerai',
      techs: ['Fours à fusion', 'Tri magnétique', 'Raffinage quantique'] },
    { id: 'vaisseau', name: 'Vaisseau-usine', cost: 1.4e6, prod: 1400, image: 'images/gen6.png', icon: '🚀', color: '#ff6b6b', desc: 'Usine volante géante',
      techs: ['Soutes agrandies', 'Chaîne robotisée', 'Flotte jumelle'] },
    { id: 'station', name: 'Station de forage', cost: 2e7, prod: 7800, image: 'images/gen7.png', icon: '🗼', color: '#1dd1a1', desc: 'Tour de forage plantée en profondeur',
      techs: ['Trépan géant', 'Puits sans fond', 'Réseau de stations'] },
    { id: 'canon', name: 'Canon à plasma', cost: 3.3e8, prod: 44000, image: 'images/gen8.png', icon: '🔫', color: '#ff9ff3', desc: 'Fait fondre la roche à distance',
      techs: ['Lentilles focalisantes', 'Tir continu', 'Plasma stellaire'] },
    { id: 'moissonneuse', name: 'Moissonneuse stellaire', cost: 5.1e9, prod: 260000, image: 'images/gen9.png', icon: '🌟', color: '#feca57', desc: 'Aspire la matière des étoiles voisines',
      techs: ['Voiles solaires', 'Bras gravitationnels', "Moisson d'étoiles"] },
    { id: 'trounoir', name: 'Trou noir apprivoisé', cost: 7.5e10, prod: 1.6e6, image: 'images/gen10.png', icon: '🕳️', color: '#a55eea', desc: "Avale des morceaux entiers d'astéroïde",
      techs: ['Horizon stabilisé', 'Spaghettification contrôlée', 'Singularité domestique'] },
  ],
  // Technologies : déblocage à N exemplaires, prix = prix de départ × facteur
  techRules: [ { unlock: 5, factor: 20 }, { unlock: 25, factor: 500 }, { unlock: 75, factor: 50000 } ],

  // ---------- Événements ----------
  meteor: {
    minInterval: 90, maxInterval: 240, visible: 10, firstAt: 60,
    effects: [
      { id: 'rush', name: 'Ruée minière', chance: 0.55, mult: 5, duration: 30, icon: '⛏️' },
      { id: 'rain', name: 'Pluie de minerai', chance: 0.25, seconds: 600, minTaps: 100, icon: '🌧️' },
      { id: 'frenzy', name: 'Frénésie de forage', chance: 0.12, mult: 20, duration: 15, icon: '⚡' },
      { id: 'gem', name: 'Éclat de gemme', chance: 0.08, gems: 2, icon: '💎' },
    ],
  },
  comets: { minInterval: 720, maxInterval: 1200, count: 5, duration: 8, seconds: 60, fullBonusGems: 1 },

  // ---------- Gemmes et boutique ----------
  gems: { tapChance: 1 / 500, tapDailyCap: 10 },
  shop: {
    turbo: { name: 'Turbo', cost: 15, mult: 2, duration: 900, maxDuration: 14400, icon: '🚀', desc: 'Production ×2 pendant 15 min (cumulable, 4 h max)' },
    warp: { name: 'Saut temporel', cost: 30, seconds: 7200, icon: '⏩', desc: 'Gain immédiat de 2 h de production' },
    magnet: { name: 'Aimant à météorites', cost: 20, mult: 2, duration: 3600, icon: '🧲', desc: 'Météorites 2 fois plus fréquentes pendant 1 h' },
  },
  skins: {
    asteroid: [
      { id: 'lune', image: 'images/skin-lune.png', name: 'Lune creuse', cost: 60, shape: 'moon', fill: '#d8d8d0' },
      { id: 'glace', image: 'images/skin-glace.png', name: 'Bloc de glace', cost: 80, shape: 'ice', fill: '#bfefff' },
      { id: 'lave', image: 'images/skin-lave.png', name: 'Planète de lave', cost: 100, shape: 'lava', fill: '#ff5a1f' },
      { id: 'diamant', image: 'images/skin-diamant.png', name: 'Diamant brut', cost: 120, shape: 'diamond', fill: '#e8fbff' },
      { id: 'donut', image: 'images/skin-donut.png', name: 'Donut cosmique', cost: 150, shape: 'donut', fill: '#f7a1c4' },
      { id: 'cube', image: 'images/skin-cube.png', name: 'Cube géométrique', cost: 150, shape: 'cube', fill: '#7f8fa6' },
    ],
    exclusiveAsteroid: { id: 'trouver', image: 'images/skin-trouver.png', name: 'Trou de ver', shape: 'wormhole', fill: '#14002b' },
    drones: [
      { id: 'neon', name: 'Néon', cost: 40, colors: ['#39ff14', '#00f0ff', '#ff00e6'] },
      { id: 'or', name: 'Or', cost: 40, colors: ['#ffd700'] },
      { id: 'rose', name: 'Rose', cost: 40, colors: ['#ff8fc7'] },
      { id: 'camo', name: 'Camouflage', cost: 40, colors: ['#556b2f', '#8b7d4b', '#3b4a2a'] },
      { id: 'arcenciel', name: 'Arc-en-ciel', cost: 40, colors: ['#ff0000', '#ff8800', '#ffee00', '#00cc44', '#0088ff', '#8800ff'] },
    ],
    backgrounds: [
      { id: 'nebuleuse', image: 'images/fond-nebuleuse.webp', name: 'Nébuleuse', cost: 50, css: 'radial-gradient(circle at 30% 20%, #5b2a86 0%, transparent 55%), radial-gradient(circle at 75% 70%, #a4286a 0%, transparent 50%), #0b0620' },
      { id: 'aurore', image: 'images/fond-aurore.webp', name: 'Aurore', cost: 50, css: 'linear-gradient(170deg, #03141f 0%, #0f5e4f 40%, #1fae8a 55%, #052033 80%)' },
      { id: 'spirale', image: 'images/fond-spirale.webp', name: 'Galaxie spirale', cost: 50, css: 'conic-gradient(from 40deg at 50% 45%, #0a0a2a, #3a2c7a, #0a0a2a, #6d5bd0, #0a0a2a)' },
      { id: 'ciel', image: 'images/fond-ciel-rouge.webp', name: 'Ciel rouge', cost: 50, css: 'linear-gradient(180deg, #2a0505 0%, #7a1414 50%, #2a0505 100%)' },
    ],
  },

  daily: [
    { type: 'gems', amount: 3, label: '3 gemmes' },
    { type: 'turbo', seconds: 900, label: 'Turbo de 15 min' },
    { type: 'gems', amount: 5, label: '5 gemmes' },
    { type: 'production', seconds: 3600, label: '1 h de production' },
    { type: 'gems', amount: 8, label: '8 gemmes' },
    { type: 'turbo', seconds: 1800, label: 'Turbo de 30 min' },
    { type: 'gems', amount: 15, skin: true, label: '15 gemmes (+ une apparence la 1re fois)' },
  ],

  // Missions : 3 tirées par jour ; les objectifs ont 3 niveaux selon la progression
  missions: {
    rewards: [3, 4, 5], allBonus: 5,
    list: [
      { id: 'taps', text: 'Taper {n} fois', targets: [300, 1000, 3000] },
      { id: 'buyGens', text: 'Acheter {n} générateurs', targets: [20, 50, 100] },
      { id: 'meteors', text: 'Toucher {n} météorites dorées', targets: [2, 5, 10] },
      { id: 'swarm', text: 'Attraper un essaim de comètes complet', targets: [1, 1, 1] },
      { id: 'production', text: "Extraire l'équivalent de 30 min de production", targets: [1800, 1800, 1800] },
      { id: 'depth', text: 'Descendre de 10 % de ta profondeur maximale', targets: [0.1, 0.1, 0.1] },
      { id: 'tech', text: 'Acheter une technologie de laboratoire', targets: [1, 1, 1] },
      { id: 'tier', text: 'Atteindre un palier ×2', targets: [1, 1, 1] },
      { id: 'turbo', text: 'Utiliser un Turbo', targets: [1, 1, 1] },
      { id: 'jump', text: 'Faire un saut hyperespace', targets: [1, 1, 1], needsJump: true },
      { id: 'drill', text: 'Monter la foreuse de {n} niveaux', targets: [10, 10, 10] },
      { id: 'playtime', text: 'Jouer 10 minutes au total dans la journée', targets: [600, 600, 600] },
    ],
  },

  // ---------- Saut hyperespace et Atelier ----------
  atelier: [
    { id: 'memoire', name: 'Mémoire de vol', costs: [5], desc: 'Chaque partie commence avec 10 drones éclaireurs et 5 drones foreurs', start: [10, 5] },
    { id: 'negociateur', name: 'Négociateur', costs: [10, 40, 160], desc: 'Générateurs 5 % moins chers par niveau', discount: 0.05 },
    { id: 'batteries', name: 'Batteries longue durée', costs: [15, 150, 1500, 15000], desc: 'Gains hors ligne jusqu\'à 4 h / 8 h / 12 h / 24 h', hours: [4, 8, 12, 24] },
    { id: 'rendement', name: 'Rendement hors ligne', costs: [20, 200, 2000], desc: 'Gains hors ligne à 60 % / 80 % / 100 %', rates: [0.6, 0.8, 1] },
    { id: 'gants', name: 'Gants gravitationnels', costs: [25], desc: 'Taps ×3', mult: 3 },
    { id: 'aimant', name: 'Aimant permanent', costs: [30], desc: 'Météorites 30 % plus fréquentes', freq: 1.3 },
    { id: 'tenace', name: 'Météorite tenace', costs: [60], desc: 'Météorites visibles 15 s, effets 50 % plus longs', visible: 15, effectMult: 1.5 },
    { id: 'series', name: 'Comètes en série', costs: [80], desc: 'Essaims de comètes 2 fois plus fréquents', freq: 2 },
    { id: 'radar', name: 'Radar à gemmes', costs: [100], desc: 'Chance de gemme par tap doublée, limite portée à 20 par jour', chanceMult: 2, cap: 20 },
    { id: 'automate', name: "Automate d'achat", costs: [400], desc: 'Achète tout seul le générateur le plus rentable (interrupteur)' },
    { id: 'resonance', name: 'Résonance', costs: [800], desc: 'Chaque succès donne +2 % au lieu de +1 %', achBonus: 0.02 },
    { id: 'capital', name: 'Capital de départ', costs: [1000], desc: 'Chaque partie commence avec 1 M de minerai', ore: 1e6 },
    { id: 'labo', name: 'Labo hérité', costs: [5000], desc: 'Les premières technologies de chaque générateur restent achetées après un saut' },
  ],

  // ---------- Galaxies ----------
  galaxyMods: {
    cost2: { text: 'Générateurs 2 fois plus chers', costMult: 2 },
    offlineHalf: { text: 'Gains hors ligne divisés par 2', offlineMult: 0.5 },
    deep: { text: 'Couches 2 fois plus profondes', depthMult: 2 },
    rare: { text: 'Météorites 2 fois plus rares, générateurs 1,5 fois plus chers', meteorMult: 2, costMult: 1.5 },
  },
  // yield = rendement de la galaxie (sa difficulté propre) : multiplie toute la production
  galaxies: [
    { name: 'Voie lactée', mods: [], yield: 1, power: 'autobuy', powerText: "Automate d'achat disponible dès le début de chaque partie", hue: 0,
      intro: "La flotte de mineurs quitte la Terre et se pose sur un premier astéroïde de la Voie lactée. Les drones déplient leurs foreuses : la ruée vers le minerai commence." },
    { name: "Nébuleuse d'Orion", mods: ['cost2'], yield: 0.7, power: 'autoMeteor', powerText: 'Les météorites dorées se ramassent toutes seules', hue: 300,
      intro: "Le trou de ver recrache la flotte au milieu des nuages roses d'Orion. Ici, chaque boulon coûte une fortune : il faudra miner deux fois plus pour s'équiper." },
    { name: 'Andromède', mods: ['offlineHalf'], yield: 0.4, power: 'labo', powerText: 'Labo hérité offert', hue: 200,
      intro: "Andromède accueille les mineurs dans un silence glacé. Les batteries s'y vident vite : mieux vaut rester aux commandes." },
    { name: 'Nuage de Magellan', mods: ['deep'], yield: 0.15, power: 'offlineMax', powerText: 'Gains hors ligne à 100 % et 24 h dès le départ', hue: 120,
      intro: "Les astéroïdes du Nuage de Magellan sont énormes et denses. Chaque couche est deux fois plus profonde : sortez les grandes foreuses." },
    { name: 'Cœur galactique', mods: ['rare'], yield: 0.05, power: 'end', powerText: "Écran de fin, crédits et apparence exclusive « Trou de ver »", hue: 40,
      intro: "La flotte atteint enfin le Cœur galactique, là où les étoiles se serrent autour d'un trou noir géant. Les météorites y sont rares et le matériel hors de prix : c'est l'ultime chantier." },
  ],
  infiniteIntro: "Une galaxie inconnue apparaît au bout du trou de ver. Personne n'y a jamais miné : à toi d'écrire la suite.",
  infiniteModCount: 2,
  // rendement des galaxies infinies : celui de la 5e × ce facteur par galaxie au-delà
  infiniteYieldStep: 0.5,
  darkMatterPerGalaxy: 1,

  // ---------- Succès ----------
  achievements: {
    reward: 5, secretReward: 10,
    ore: { thresholds: [1e3, 1e6, 1e9, 1e12, 1e15, 1e18, 1e21],
      names: ['Premier coup de pioche', 'Houston, on a du minerai', "Ruée vers l'astéroïde", 'Mine de rien', 'Le cratère des records', "Plus de minerai que d'étoiles", 'Magnat intergalactique'] },
    taps: { thresholds: [100, 1e3, 1e4, 1e5, 1e6],
      names: ['Doigt échauffé', 'Index en titane', 'Tendinite spatiale', 'Marteau-piqueur humain', 'Le doigt qui creusa un trou'] },
    gens: { thresholds: [1, 50, 100, 200], names: [
      ['Premier vol', 'Escadrille', "Nuée d'éclaireurs", 'Ciel saturé'],
      ['Ça perce !', 'Gruyère spatial', 'Plus de trous que de roche', 'Le roi du forage'],
      ['Pelleteuse en orbite', 'Chantier permanent', 'Embouteillage de chenilles', 'Ça creuse, ça creuse'],
      ['Pied-à-terre', 'Lotissement minier', "Banlieue d'astéroïde", 'Métropole de poussière'],
      ['Ça tourne rond', 'Bouchon orbital', 'Anneau de Saturne bis', 'Raffinement suprême'],
      ['Usine volante', 'Armada industrielle', "L'Empire du fer", 'Délocalisation spatiale'],
      ['Tour de contrôle', 'Forêt de derricks', "Puits à l'infini", "Le pétrole, c'est dépassé"],
      ['Pew pew', 'Barbecue rocheux', "Feu d'artifice permanent", 'Rayon de la mort (gentil)'],
      ["Cueilleur d'étoiles", 'Récolte cosmique', "Les étoiles s'inquiètent", 'Agriculture galactique'],
      ['Mon petit trou noir', 'Il a encore faim', 'Ménagerie de singularités', "L'horizon est flou"],
    ] },
    layers: { names: ['Sous la poussière', 'Mars en miniature', 'Brise-glace', 'Bleu de cobalt', "Caverne d'Ali Baba", 'Basalte et chuchotements', 'Ça chauffe !', 'Brillant dans le noir', 'Au cœur des étoiles'] },
    jumps: { thresholds: [1, 5, 10, 25, 50, 100], names: ['Saut de puce', 'Voyageur pressé', "Abonné à l'hyperespace", "Mal de l'espace", 'Saute-astéroïde', 'Je ne fais que passer'] },
    meteors: { thresholds: [1, 10, 100, 500, 1000], names: ['Vœu exaucé', "Chasseur d'étoiles filantes", 'Cailloux dorés', 'Aimant humain', "Pluie d'or"] },
    swarms: { thresholds: [1, 10, 50], names: ['Strike cométaire', 'Attrape-comètes', "Maître de l'essaim"] },
    techs: { thresholds: [1, 10, 30], names: ['Eurêka', 'Blouse blanche', 'Prix Nobel de la mine'] },
    drill: { thresholds: [25, 100, 250], names: ['Mèche affûtée', 'Foreuse de compétition', "Perceuse de l'apocalypse"] },
    daily: { thresholds: [7, 30], names: ['Semaine complète', 'Fidèle au poste'] },
    missions: { thresholds: [10, 100], names: ['Bon soldat', 'Employé du mois'] },
    galaxies: { thresholds: [1, 2, 3, 4, 5], names: ['Bye bye Voie lactée', 'Orion domptée', 'Andromède à sec', "Magellan, c'est réglé", 'Le cœur a parlé'] },
    secrets: [
      { id: 'fee', name: 'Doigts de fée', desc: '20 taps en 1 seconde' },
      { id: 'nuit', name: 'Oiseau de nuit', desc: 'Jouer entre 2 h et 4 h du matin' },
      { id: 'zen', name: 'Zen', desc: 'Rester 10 minutes jeu ouvert sans rien acheter', seconds: 600 },
      { id: 'curieux', name: 'Curieux', desc: "Ouvrir l'écran des statistiques" },
      { id: 'collection', name: 'Collectionneur', desc: "Posséder toutes les apparences d'astéroïde" },
    ],
  },

  // ---------- Interface ----------
  maxDronesShown: 30,
  maxParticles: 100,
  tutorial: [
    "Tape l'astéroïde pour extraire du minerai.",
    'Améliore ta foreuse : chaque tap rapporte plus.',
    'Achète ton premier drone : il mine tout seul.',
    'Touche la météorite dorée !',
    'Tes drones travaillent même quand le jeu est fermé.',
  ],
  novelty: {
    lab: 'Le laboratoire est ouvert : chaque technologie double la production d\'un générateur.',
    jump: "Le saut hyperespace est débloqué ! Recommence sur un nouvel astéroïde, plus fort grâce aux Cristaux d'étoile.",
    atelier: "L'Atelier stellaire t'attend : dépense ta Poussière d'étoile en améliorations durables.",
    shop: 'Tu as des gemmes ! La boutique propose Turbo, Saut temporel et apparences.',
    galaxy: "Un trou de ver s'est ouvert au cœur de l'astéroïde ! Regarde dans l'onglet Saut.",
  },
  tabs: [
    { id: 'mine', name: 'Mine', icon: '⛏️', image: 'images/ui/pickaxe.png' },
    { id: 'drones', name: 'Drones', icon: '🛰️', image: 'images/gen1.png' },
    { id: 'jump', name: 'Saut', icon: '🌀', image: 'images/ui/portal.png' },
    { id: 'shop', name: 'Boutique', icon: '💎', image: 'images/ui/gem.png' },
    { id: 'more', name: 'Plus', icon: '☰', image: 'images/ui/trophy.png' },
  ],
  suffixes: ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'],
  eraseWord: 'EFFACER',
  saveEverySeconds: 5,
};

# Mineur Galactique — programme de jeu idle pour Claude Code

## Le concept

Mineur Galactique est un jeu idle pour téléphone : tu creuses un astéroïde, tu achètes des drones qui creusent à ta place même quand le jeu est fermé, et tu descends couche après couche jusqu'à son cœur. Ce document est le cahier des charges complet : Claude Code peut construire le jeu entier à partir de lui, sans autre consigne.

La boucle de jeu :

1. Tu tapes sur l'astéroïde pour extraire du minerai.
2. Tu dépenses ce minerai en foreuse, en drones et en technologies.
3. Tu descends à travers 10 couches ; chacune multiplie tous tes gains.
4. Dès la couche 5, le saut hyperespace te fait recommencer sur un nouvel astéroïde, plus fort grâce aux Cristaux d'étoile et à l'Atelier stellaire.
5. À la couche 10, un trou de ver t'emmène dans une nouvelle galaxie, plus difficile : 5 galaxies, puis un mode infini.

Le contenu : 10 générateurs, 30 technologies, 9 paliers par générateur, 13 améliorations d'Atelier, météorites dorées et comètes, gemmes et boutique, récompense quotidienne, missions, 95 succès, apparences, statistiques et tutoriel. Il faut environ 16 jours pour finir la première galaxie et deux à trois mois pour tout voir.

Le thème se change facilement : tous les noms, textes et chiffres sont rangés dans un seul fichier, `config.js`. Pour passer à un thème pirate ou potager, il suffira de le demander à Claude Code.

## Rythme de progression visé

La première galaxie doit prendre environ 16 jours à un joueur qui ouvre le jeu 4 fois par jour, et les cinq galaxies environ deux à trois mois. Ces cibles viennent d'une simulation de l'économie décrite plus bas ; Claude Code doit refaire cette simulation et ajuster `config.js` jusqu'à les retrouver à 25 % près.

### Première partie, en jouant sans s'arrêter (3 taps par seconde)

| Moment | Temps de jeu |
| --- | --- |
| Premier drone acheté | moins de 1 min |
| Couche 2 (30 m) | 3 min |
| Couche 3 (120 m) | 20 min |
| Couche 4 (400 m) | 1 h |
| Couche 5 (1 200 m), saut hyperespace débloqué | 2 h |

### Joueur occasionnel (4 sessions par jour de 8 à 10 min, gains hors ligne entre les deux)

| Moment | Jour |
| --- | --- |
| Premier saut hyperespace (environ 12 cristaux) | jour 2 |
| Couche 6 | jour 4 |
| Couche 7 | jour 7 |
| Couche 8 | jour 9 |
| Couche 9 | jour 12 |
| Couche 10, fin de la galaxie 1 | jour 16 |
| Chaque galaxie suivante | 10 à 20 jours de plus |

### Règles de ressenti

- En jeu actif, le joueur peut acheter quelque chose au moins toutes les 3 minutes, sauf juste avant le premier saut, où un ralentissement est voulu : il pousse à sauter.
- Pendant la première partie, les générateurs se débloquent de plus en plus espacés : les 4 premiers en 3 minutes, puis le 5e vers 10 min, le 6e vers 25 min, le 7e vers 55 min et le 8e vers 2 h.
- Après chaque saut, la partie suivante rattrape l'ancienne profondeur au moins 30 % plus vite.
- Aucune ressource ne s'achète avec de l'argent réel, et il n'y a pas de publicité.

## Économie de base

Le minerai est la monnaie qu'on gagne et qu'on dépense sans arrêt ; la profondeur et les couches découlent du minerai extrait. Toutes les valeurs de cette section vont dans `config.js`.

### Monnaies

| Monnaie | Comment on la gagne | À quoi elle sert | Remise à zéro |
| --- | --- | --- | --- |
| Minerai | taps, générateurs, bonus | générateurs, laboratoire, foreuse | à chaque saut |
| Gemmes | rarement : taps, météorites, succès, quotidien, missions | boutique de gemmes | jamais |
| Cristaux d'étoile | au saut hyperespace | +1,5 % de production chacun, jamais dépensés | au trou de ver |
| Poussière d'étoile | au saut, autant que de cristaux gagnés | Atelier stellaire | au trou de ver |
| Matière noire | au trou de ver, 1 par galaxie terminée | production ×2 chacune et pouvoirs | jamais |

### Formules

Prix d'un générateur, selon le nombre déjà possédé (les achats ×10, ×100 et Max additionnent les prix un par un) :

```latex
\text{prix} = \text{prix de base} \times 1{,}15^{\,\text{possédés}} \times (1 - \text{réduction Atelier})
```

Production par seconde :

```latex
\text{production} = \sum \big(\text{prod. de base} \times \text{possédés} \times 2^{\,\text{paliers} + \text{technologies}}\big) \times \text{multiplicateur global}
```

Multiplicateur global :

```latex
\text{couche} \times (1 + 0{,}015 \times \text{cristaux}) \times (1 + 0{,}01 \times \text{succès}) \times 2^{\,\text{matière noire}} \times \text{bonus en cours}
```

Profondeur, à partir de tout le minerai gagné pendant la partie en cours (même s'il a été dépensé depuis) :

```latex
\text{profondeur (m)} = \sqrt[3]{\text{minerai extrait dans la partie}}
```

Valeur d'un tap : (1 + niveau de foreuse) × multiplicateur global, plus le pourcentage de production gagné par les améliorations de tap. Au-delà de 20 taps par seconde, les taps ne comptent plus.

### Les 10 couches de l'astéroïde

Chaque couche multiplie tous les gains et change la couleur de l'astéroïde. Le nom du minerai est décoratif : il n'y a qu'une monnaie.

| Couche | Début | Multiplicateur | Couleur | Minerai affiché |
| --- | --- | --- | --- | --- |
| 1. Croûte de poussière | 0 m | ×1 | gris | Fer |
| 2. Régolithe rouge | 30 m | ×1,25 | rouge brique | Nickel |
| 3. Glace profonde | 120 m | ×1,5 | bleu clair | Cuivre givré |
| 4. Veine de cobalt | 400 m | ×2 | bleu roi | Cobalt |
| 5. Grottes de cristal | 1 200 m | ×2,5 | turquoise | Quartz lunaire |
| 6. Manteau de basalte | 4 000 m | ×3 | vert sombre | Titane |
| 7. Mer de magma | 15 000 m | ×4 | orange | Platine |
| 8. Couche radioactive | 60 000 m | ×5 | vert fluo | Uranium |
| 9. Noyau de néon | 250 000 m | ×6 | magenta | Néonium |
| 10. Cœur stellaire | 1 000 000 m | ×8 | or et violet | Étoilium |

### Les 10 générateurs

Un générateur reste caché (carte « ??? ») tant que le joueur n'a jamais eu la moitié de son prix.

| Générateur | Prix de départ | Production de base | Description |
| --- | --- | --- | --- |
| Drone éclaireur | 15 | 0,1 /s | Petit drone qui gratte la surface |
| Drone foreur | 100 | 1 /s | Perce des puits de quelques mètres |
| Excavatrice | 1 100 | 8 /s | Engin à chenilles qui avale la roche |
| Plateforme minière | 12 000 | 47 /s | Base posée sur l'astéroïde |
| Raffinerie orbitale | 130 000 | 260 /s | Tourne autour et raffine le minerai |
| Vaisseau-usine | 1,4 M | 1 400 /s | Usine volante géante |
| Station de forage | 20 M | 7 800 /s | Tour de forage plantée en profondeur |
| Canon à plasma | 330 M | 44 000 /s | Fait fondre la roche à distance |
| Moissonneuse stellaire | 5,1 B | 260 000 /s | Aspire la matière des étoiles voisines |
| Trou noir apprivoisé | 75 B | 1,6 M /s | Avale des morceaux entiers d'astéroïde |

### Paliers

Posséder 25, 50, 100, 150, 200, 250, 300, 400 puis 500 exemplaires d'un générateur double sa production à chaque fois. La carte montre la progression vers le palier suivant (« 12 / 25 → ×2 »).

### Laboratoire

Chaque générateur a 3 technologies, achetées une seule fois avec du minerai. Chacune double sa production. La 1re se débloque à 5 exemplaires (prix = prix de départ × 20), la 2e à 25 (× 500), la 3e à 75 (× 50 000).

| Générateur | Technologie 1 | Technologie 2 | Technologie 3 |
| --- | --- | --- | --- |
| Drone éclaireur | Batteries graphène | Capteurs sismiques | Essaim coordonné |
| Drone foreur | Mèches en diamant | Refroidissement liquide | Forage en grappe |
| Excavatrice | Chenilles renforcées | Godets géants | Pilote automatique |
| Plateforme minière | Modules empilables | Ascenseur de fret | Colonie de mineurs |
| Raffinerie orbitale | Fours à fusion | Tri magnétique | Raffinage quantique |
| Vaisseau-usine | Soutes agrandies | Chaîne robotisée | Flotte jumelle |
| Station de forage | Trépan géant | Puits sans fond | Réseau de stations |
| Canon à plasma | Lentilles focalisantes | Tir continu | Plasma stellaire |
| Moissonneuse stellaire | Voiles solaires | Bras gravitationnels | Moisson d'étoiles |
| Trou noir apprivoisé | Horizon stabilisé | Spaghettification contrôlée | Singularité domestique |

### Foreuse

Le niveau de foreuse ajoute +1 minerai de base par tap ; le niveau suivant coûte 10 × 1,12^niveau. Cinq améliorations de tap, achetées une fois, font aussi rapporter à chaque tap un pourcentage de la production par seconde, pour que taper reste utile toute la partie :

| Amélioration | Prix | Bonus par tap |
| --- | --- | --- |
| Foreuse laser | 1 000 | +1 % de la production/s |
| Foreuse à ultrasons | 50 000 | +1 % |
| Foreuse thermique | 5 M | +2 % |
| Foreuse à antimatière | 500 M | +2 % |
| Foreuse à singularité | 50 B | +4 % |

### Gains hors ligne

À l'ouverture, le joueur reçoit 50 % de sa production par seconde pour le temps passé dehors, 2 h au maximum ; l'Atelier stellaire monte ces valeurs jusqu'à 100 % et 24 h. Une fenêtre affiche « Pendant tes 3 h 12 d'absence, tes drones ont extrait 1,24 M de minerai », avec un bouton pour doubler ce gain contre 5 gemmes. Si l'horloge du téléphone a reculé, le jeu ne donne rien et ne plante pas.

### Affichage des nombres

Trois chiffres significatifs avec la virgule française : 1,23 K, 12,3 K, 123 K, puis M, B, T, Qa, Qi, Sx, Sp, Oc, No, Dc, puis aa, ab, ac… Les réglages proposent aussi la notation scientifique (1,23e15).

## Événements et bonus

Des événements au hasard récompensent le joueur qui garde le jeu ouvert, et les gemmes donnent une raison de revenir chaque jour. Tous les effets en cours s'affichent sous la barre du haut avec un compte à rebours.

### Météorite dorée

Une météorite dorée traverse l'écran toutes les 90 à 240 secondes (au hasard) et reste 10 secondes. La toucher déclenche un effet tiré au sort. Un effet déjà en cours est prolongé, pas cumulé.

| Effet | Chance | Ce qui se passe |
| --- | --- | --- |
| Ruée minière | 55 % | production ×5 pendant 30 s |
| Pluie de minerai | 25 % | gain immédiat de 10 min de production (au moins 100 taps) |
| Frénésie de forage | 12 % | taps ×20 pendant 15 s |
| Éclat de gemme | 8 % | +2 gemmes |

### Essaim de comètes

Toutes les 12 à 20 minutes, 5 petites comètes traversent l'écran en 8 secondes. Chaque comète touchée rapporte 1 minute de production ; les 5 touchées rapportent en plus 1 gemme.

### Gemmes

Les gemmes sont rares : environ 15 à 25 par jour pour un joueur régulier. On les gagne avec les taps (1 chance sur 500, 10 gemmes par jour au maximum par ce moyen), les météorites, les comètes, les succès, la récompense quotidienne et les missions. Elles ne s'achètent jamais avec de l'argent réel.

| Article de la boutique | Prix | Effet |
| --- | --- | --- |
| Turbo | 15 gemmes | production ×2 pendant 15 min (durées cumulables, 4 h maximum) |
| Saut temporel | 30 gemmes | gain immédiat de 2 h de production |
| Aimant à météorites | 20 gemmes | météorites 2 fois plus fréquentes pendant 1 h |
| Doubleur hors ligne | 5 gemmes | double les gains hors ligne (proposé dans la fenêtre de retour) |
| Apparence d'astéroïde | 60 à 150 gemmes | Lune creuse, Bloc de glace, Planète de lave, Diamant brut, Donut cosmique, Cube géométrique |
| Couleur des drones | 40 gemmes | Néon, Or, Rose, Camouflage, Arc-en-ciel |
| Fond d'écran | 50 gemmes | Nébuleuse, Aurore, Galaxie spirale, Ciel rouge |

Les apparences, couleurs et fonds sont purement décoratifs et se choisissent dans l'onglet Plus.

### Récompense quotidienne

Un cycle de 7 jours, qui reprend où il s'était arrêté si le joueur saute un jour (pas de remise à zéro punitive). La journée change à minuit, heure du téléphone.

| Jour | Récompense |
| --- | --- |
| 1 | 3 gemmes |
| 2 | Turbo de 15 min |
| 3 | 5 gemmes |
| 4 | 1 h de production |
| 5 | 8 gemmes |
| 6 | Turbo de 30 min |
| 7 | 15 gemmes, et une apparence au hasard la première fois |

### Missions quotidiennes

Chaque jour, 3 missions sont tirées dans la liste ci-dessous, avec des objectifs adaptés à la progression du joueur. Elles rapportent 3, 4 et 5 gemmes, plus 5 gemmes bonus quand les trois sont faites.

- Taper 300, 1 000 ou 3 000 fois
- Acheter 20, 50 ou 100 générateurs
- Toucher 2, 5 ou 10 météorites dorées
- Attraper un essaim de comètes complet
- Extraire l'équivalent de 30 min de production
- Descendre de 10 % de sa profondeur maximale
- Acheter une technologie de laboratoire
- Atteindre un palier ×2
- Utiliser un Turbo
- Faire un saut hyperespace (seulement s'il est débloqué)
- Monter la foreuse de 10 niveaux
- Jouer 10 minutes au total dans la journée

## Succès

Le jeu compte 95 succès. Chacun donne +1 % de production pour toujours et 5 gemmes ; les succès secrets donnent 10 gemmes. Un succès débloqué affiche une bannière en haut de l'écran pendant 3 secondes.

| Famille | Paliers | Nombre |
| --- | --- | --- |
| Minerai extrait à vie | 1 K, 1 M, 1 B, 1 T, 1 Qa, 1 Qi, 1 Sx | 7 |
| Taps | 100, 1 000, 10 000, 100 000, 1 000 000 | 5 |
| Générateurs | posséder 1, 50, 100 et 200 exemplaires de chacun des 10 | 40 |
| Couches | atteindre les couches 2 à 10 | 9 |
| Sauts hyperespace | 1, 5, 10, 25, 50, 100 | 6 |
| Météorites dorées touchées | 1, 10, 100, 500, 1 000 | 5 |
| Essaims de comètes complets | 1, 10, 50 | 3 |
| Technologies de laboratoire | 1, 10, 30 | 3 |
| Niveau de foreuse | 25, 100, 250 | 3 |
| Récompense quotidienne | 7 jours, 30 jours | 2 |
| Missions quotidiennes | 10, 100 | 2 |
| Galaxies terminées | 1, 2, 3, 4, 5 | 5 |
| Secrets | voir ci-dessous | 5 |

Les 5 succès secrets s'affichent « ??? » jusqu'à leur obtention :

- **Doigts de fée** : 20 taps en 1 seconde.
- **Oiseau de nuit** : jouer entre 2 h et 4 h du matin.
- **Zen** : rester 10 minutes jeu ouvert sans rien acheter.
- **Curieux** : ouvrir l'écran des statistiques.
- **Collectionneur** : posséder toutes les apparences d'astéroïde.

Noms des succès : Claude Code invente un nom court et drôle pour chacun, sur le thème de l'espace et de la mine (par exemple « Premier coup de pioche », « Ruse de mineur », « Houston, on a du minerai »).

## Saut hyperespace et Atelier stellaire

Le saut hyperespace se débloque dès que la partie atteint la couche 5 (1 200 m). Il recommence la partie sur un nouvel astéroïde et donne des Cristaux d'étoile (bonus permanent) et autant de Poussière d'étoile (à dépenser dans l'Atelier).

### Cristaux gagnés

```latex
\text{cristaux totaux} = \left\lfloor \sqrt[3]{\text{minerai extrait à vie dans la galaxie} \div 1\,000\,000} \right\rfloor
```

Le saut donne la différence entre ce total et les cristaux déjà possédés. Au premier saut, à 1 200 m, cela fait environ 12 cristaux, soit +18 % de production. L'onglet Saut affiche en direct : « Sauter maintenant : +14 cristaux (+21 %) et 14 poussière ». L'indicateur passe au vert quand le saut doublerait au moins les cristaux possédés, ce qui est le bon moment pour sauter.

### Ce qui est remis à zéro, ce qui reste

| Remis à zéro au saut | Conservé |
| --- | --- |
| Minerai, profondeur, couche | Cristaux et poussière d'étoile |
| Générateurs et paliers | Améliorations de l'Atelier |
| Technologies de laboratoire | Gemmes, Turbo en cours, apparences |
| Foreuse et améliorations de tap | Succès, statistiques, missions, cycle quotidien |

Une confirmation précède le saut, puis une animation de 2 secondes : les étoiles s'étirent en traits de lumière et un nouvel astéroïde apparaît.

### Atelier stellaire

Les améliorations s'achètent avec la poussière d'étoile et restent jusqu'au trou de ver.

| Amélioration | Prix (poussière) | Effet |
| --- | --- | --- |
| Mémoire de vol | 5 | Chaque partie commence avec 10 drones éclaireurs et 5 drones foreurs |
| Négociateur (3 niveaux) | 10 / 40 / 160 | Générateurs 5 % moins chers par niveau |
| Batteries longue durée (4 niveaux) | 15 / 150 / 1 500 / 15 000 | Gains hors ligne jusqu'à 4 h / 8 h / 12 h / 24 h |
| Rendement hors ligne (3 niveaux) | 20 / 200 / 2 000 | Gains hors ligne à 60 % / 80 % / 100 % |
| Gants gravitationnels | 25 | Taps ×3 |
| Aimant permanent | 30 | Météorites 30 % plus fréquentes |
| Météorite tenace | 60 | Météorites visibles 15 s, effets 50 % plus longs |
| Comètes en série | 80 | Essaims de comètes 2 fois plus fréquents |
| Radar à gemmes | 100 | Chance de gemme par tap doublée, limite portée à 20 par jour |
| Automate d'achat | 400 | Achète tout seul le générateur le plus rentable (interrupteur marche/arrêt) |
| Résonance | 800 | Chaque succès donne +2 % au lieu de +1 % |
| Capital de départ | 1 000 | Chaque partie commence avec 1 M de minerai |
| Labo hérité | 5 000 | Les premières technologies de chaque générateur restent achetées après un saut |

## Galaxies

Atteindre le Cœur stellaire (couche 10, 1 000 000 m) ouvre un trou de ver vers la galaxie suivante. Le jeu en compte 5, chacune avec une difficulté propre, puis un mode infini.

### Le trou de ver

Passer le trou de ver donne 1 Matière noire, qui double toute la production pour toujours (2 matières noires = ×4, 3 = ×8…). En plus de ce que remet à zéro un saut, il efface les cristaux, la poussière d'étoile et l'Atelier stellaire. Les gemmes, succès, apparences, statistiques et la matière noire restent. Une confirmation explique clairement ce qui sera perdu.

| Galaxie | Particularité | Pouvoir gagné en la terminant |
| --- | --- | --- |
| 1. Voie lactée | Aucune | Automate d'achat disponible dès le début de chaque partie |
| 2. Nébuleuse d'Orion | Générateurs 2 fois plus chers | Les météorites dorées se ramassent toutes seules |
| 3. Andromède | Gains hors ligne divisés par 2 | Labo hérité offert |
| 4. Nuage de Magellan | Couches 2 fois plus profondes | Gains hors ligne à 100 % et 24 h dès le départ |
| 5. Cœur galactique | Météorites 2 fois plus rares, générateurs 1,5 fois plus chers | Écran de fin, crédits et apparence exclusive « Trou de ver » |

Chaque galaxie a sa palette : le fond et les couleurs des couches changent de teinte. En arrivant, un court texte de 2 phrases raconte l'arrivée de la flotte de mineurs ; Claude Code l'écrit.

### Mode infini

Après la 5e galaxie, chaque nouvelle galaxie porte un numéro (Galaxie 6, 7…), combine 2 particularités tirées au hasard parmi celles ci-dessus, et rapporte 1 matière noire de plus. Le jeu n'a donc pas de fin.

### Écran de fin

En terminant la 5e galaxie : un écran « Tu as miné la galaxie entière » avec le temps de jeu total, le minerai extrait à vie, le nombre de sauts et de taps, puis des crédits qui défilent. Le nom du créateur se règle dans `config.js`.

## Écran et interface

Tout le jeu tient sur un écran en mode portrait, jouable d'une main avec le pouce, sans aucune image à fournir : tout est dessiné en SVG et en CSS.

### Disposition, de haut en bas

- **Barre du haut** : minerai en gros, production par seconde, gemmes, profondeur avec le nom de la couche et une barre de progression vers la couche suivante. Juste dessous, une pastille par effet en cours (Ruée, Turbo…) avec son compte à rebours.
- **Centre** : l'astéroïde dans la couleur de sa couche. Des fissures apparaissent à mesure qu'on avance dans la couche. Les drones tournent autour (un petit point coloré par générateur possédé, 30 au maximum). Chaque tap fait rebondir l'astéroïde, envoie des éclats de roche, fait vibrer le téléphone 10 ms et lâche un « +12,3 K » qui s'envole depuis le doigt.
- **Sélecteur d'achat** : ×1, ×10, ×100, Max, au-dessus des onglets.
- **Cinq onglets en bas**, avec une pastille rouge quand il y a du nouveau (technologie abordable, mission terminée, récompense à prendre) :
  - **Mine** : foreuse, améliorations de tap, laboratoire.
  - **Drones** : les 10 générateurs.
  - **Saut** : saut hyperespace, Atelier stellaire, puis trou de ver quand il est ouvert.
  - **Boutique** : boutique de gemmes, récompense quotidienne, missions.
  - **Plus** : succès, statistiques, apparences, réglages.

Une carte de générateur montre son icône, son nom, le nombre possédé, sa production totale et sa part de la production, la progression vers le prochain palier, le prix et le bouton Acheter, grisé si le minerai manque.

### Tutoriel du premier lancement

Cinq bulles, qu'on peut passer, guident les deux premières minutes :

1. « Tape l'astéroïde pour extraire du minerai. »
2. « Améliore ta foreuse : chaque tap rapporte plus. »
3. « Achète ton premier drone : il mine tout seul. »
4. « Touche la météorite dorée ! » (la première arrive forcément au bout de 60 secondes).
5. « Tes drones travaillent même quand le jeu est fermé. »

Chaque nouveauté (laboratoire, saut, Atelier, boutique, galaxie) s'annonce une fois par une bulle courte quand elle se débloque.

### Statistiques

Temps de jeu total, taps, minerai extrait à vie et dans la partie, profondeur maximale, sauts, galaxies, météorites et comètes attrapées, gemmes gagnées et dépensées, date de la première partie.

### Réglages

Son, musique d'ambiance (désactivée par défaut), vibration, notation des nombres, mode économie de batterie (moins d'animations), exporter et importer la sauvegarde, tout effacer (il faut taper EFFACER pour confirmer), crédits et numéro de version.

### Sons

Tous générés par le navigateur (Web Audio), aucun fichier : un petit clic au tap, un tintement à l'achat, un souffle au changement de couche, un carillon pour la météorite, un vrombissement pour le saut, et une nappe musicale douce et calme.

### Confort et accessibilité

Textes d'au moins 14 px, boutons d'au moins 48 px de haut, bon contraste sur fond sombre, respect des bords arrondis et de l'encoche des téléphones. Le jeu s'affiche aussi correctement sur tablette et ordinateur (colonne centrée).

## Technique

Le jeu est une page web en HTML, CSS et JavaScript simples (modules ES), sans framework ni compilation. Il s'installe sur l'écran d'accueil comme une appli (PWA) et marche sans connexion. Node.js sert seulement aux tests et à la simulation ; Claude Code l'installe si besoin.

### Fichiers du projet

```
mineur-galactique/
  PLAN.md              ce document
  CLAUDE.md            règles du projet pour Claude Code
  PROGRES.md           avancement des phases, tenu à jour par Claude Code
  index.html
  style.css
  manifest.json        nom, icônes, couleurs de l'appli installée
  sw.js                fonctionnement hors connexion
  icons/               icônes PNG 192 px et 512 px, icône Apple 180 px
  js/
    config.js          TOUTES les données : prix, effets, couches, textes, galaxies
    economy.js         formules pures, sans affichage (testables)
    state.js           état de la partie, sauvegarde, migration
    game.js            boucle de jeu, achats, saut, trou de ver
    events.js          météorites, comètes, effets temporaires
    achievements.js    succès
    daily.js           récompense quotidienne et missions
    shop.js            boutique de gemmes et apparences
    format.js          affichage des nombres et des durées
    audio.js           sons et musique Web Audio
    ui/                barre du haut, onglets, cartes, fenêtres, effets, tutoriel
    debug.js           panneau de test
    main.js            démarrage
  tools/
    simulation.mjs     simulation de l'économie qui lit config.js
  tests/
    *.test.mjs         tests automatiques (node --test)
```

### Règles de code

- **Données séparées du code** : aucun chiffre ni texte de game design en dehors de `config.js`.
- **Formules pures** : `economy.js` ne touche jamais à la page, pour pouvoir être testé et simulé dans Node.
- **Deux boucles** : la logique tourne 10 fois par seconde et calcule les gains selon le temps réellement écoulé ; les animations suivent l'écran (`requestAnimationFrame`). Quand l'appli est cachée plus de 60 secondes, le retour compte comme du hors ligne.
- **Sauvegarde** : dans `localStorage`, avec un numéro de version et une fonction de migration pour les versions futures. Sauvegarde toutes les 5 secondes, quand l'appli passe en arrière-plan, et après un saut ou un achat en boutique. Une sauvegarde illisible est mise de côté et le jeu repart proprement, sans planter. L'export produit un texte à copier.
- **Temps** : basé sur l'horloge du téléphone, en ignorant les retours en arrière.
- **Performance** : fluide sur un téléphone de 5 ans ; 100 particules à l'écran au maximum ; le texte d'une carte n'est mis à jour que s'il change.
- **Code lisible** : commentaires en français, fonctions courtes, noms clairs.

### Simulation et tests

- `tools/simulation.mjs` rejoue les deux profils de la section Rythme de progression (joueur actif, joueur occasionnel avec 4 sessions par jour) avec un joueur qui achète toujours l'achat le plus rentable. Il affiche les temps obtenus face aux cibles. Claude Code ajuste `config.js` jusqu'à ce que chaque résultat soit à 25 % de sa cible.
- Les tests couvrent au minimum : affichage des nombres, prix d'achat ×1 / ×10 / Max, profondeur et couches, cristaux gagnés, plafond hors ligne, horloge qui recule, sauvegarde puis rechargement, migration, déclenchement des succès, remise à zéro du saut et du trou de ver.

### Mode test

Avec `?debug=1` à la fin de l'adresse, un panneau permet d'ajouter du minerai ou des gemmes, d'accélérer le temps (×10, ×100), d'aller à une couche, de déclencher une météorite ou un essaim, et de simuler une absence de 8 h.

## Avant de commencer

Le plus simple pour un débutant est l'appli Claude sur ordinateur, qui contient Claude Code : rien à taper dans un terminal. Il faut un abonnement Claude payant ([documentation officielle](https://code.claude.com/docs/en/overview)).

1. Télécharge l'appli Claude pour Mac ou Windows depuis [la page de Claude Code](https://code.claude.com/docs/en/overview), installe-la et connecte-toi.
2. Le dossier `mineur-galactique` existe déjà dans tes Documents, avec ce fichier `PLAN.md` dedans.
3. Dans l'appli, ouvre l'onglet **Code**, puis choisis le dossier `mineur-galactique` comme projet.
4. Colle le prompt de la section « Le prompt pour Claude Code » et laisse-le travailler.

Si tu préfères le terminal, l'installation se fait en une ligne. Sur Mac ou Linux : `curl -fsSL https://claude.ai/install.sh | bash`. Sur Windows (PowerShell) : `irm https://claude.ai/install.ps1 | iex`. Ensuite, place-toi dans le dossier du jeu et tape `claude`.

Pendant que Claude Code travaille, tu n'as rien à faire. Pour suivre son avancement, ouvre le fichier `PROGRES.md` dans le dossier du jeu. Chaque phase terminée est enregistrée (commit git) : si un jour quelque chose casse, il suffit d'écrire « reviens à la dernière version qui marchait ».

## Le prompt pour Claude Code

Un seul prompt suffit : Claude Code construit tout le jeu, phase par phase, se teste lui-même et note son avancement dans `PROGRES.md`. Compte plusieurs heures de travail de sa part. S'il te demande l'autorisation de lancer une commande, accepte.

### Le prompt à coller

```
Tu vas construire seul le jeu complet décrit dans PLAN.md. Je suis débutant et je ne veux pas avoir à intervenir.

1. Lis PLAN.md en entier avant d'écrire du code. C'est la référence : suis-le à la lettre. Si un détail manque, choisis la solution la plus simple qui respecte l'esprit du plan, note ce choix dans PROGRES.md et continue sans me poser de question.
2. Commence par : git init, un fichier CLAUDE.md qui résume les règles de la section Technique et dit de lire PLAN.md et PROGRES.md au début de chaque session, et un fichier PROGRES.md qui liste les 10 phases de la section « Les phases ».
3. Réalise les phases dans l'ordre. À la fin de chacune : lance les tests et corrige jusqu'à ce qu'ils passent, ouvre le jeu et vérifie qu'il se charge sans erreur dans la console, coche la phase dans PROGRES.md, puis fais un commit git.
4. À la phase 10, lance tools/simulation.mjs et ajuste config.js jusqu'à ce que chaque temps soit à 25 % de sa cible (section Rythme de progression). Recopie le tableau final dans PROGRES.md.
5. Ne t'arrête pas entre les phases. Si tu dois t'interrompre, PROGRES.md doit permettre de reprendre exactement où tu en étais.
6. Quand tous les critères de fin de PLAN.md sont remplis, lance un serveur local accessible depuis mon téléphone sur le même wifi et donne-moi, en 5 lignes au maximum, l'adresse pour jouer et ce que je peux essayer.

Commence maintenant.
```

Si Claude Code s'arrête avant la fin (session coupée, limite atteinte), rouvre le projet et colle seulement :

```
Continue le projet : lis PLAN.md et PROGRES.md, puis reprends à la phase en cours jusqu'à la fin.
```

### Les phases

1. **Fondations** : structure des fichiers, `config.js` complet avec toutes les données de ce document, `economy.js`, `format.js`, premiers tests.
2. **Cœur du jeu** : astéroïde et tap, foreuse et améliorations de tap, 10 générateurs, paliers, laboratoire, barre du haut, onglets Mine et Drones, sélecteur ×1 / ×10 / ×100 / Max.
3. **Profondeur** : profondeur, 10 couches, couleurs, fissures, barre de progression, message de nouvelle couche.
4. **Sauvegarde** : sauvegarde automatique, migration, gains hors ligne avec la fenêtre de retour, export et import.
5. **Vie et sensations** : météorite dorée, essaims de comètes, effets en cours, drones en orbite, particules, vibration, sons et musique.
6. **Saut hyperespace** : saut, cristaux, poussière, Atelier stellaire complet, animation.
7. **Gemmes** : gemmes, boutique, récompense quotidienne, missions, apparences.
8. **Succès et accueil** : 95 succès, statistiques, tutoriel, bulles de nouveauté, réglages complets.
9. **Galaxies** : trou de ver, matière noire, 5 galaxies et leurs particularités, pouvoirs, mode infini, écran de fin.
10. **Finitions** : appli installable (manifest, service worker, icônes générées), mode test, simulation et équilibrage, vérification sur un écran de 360 px de large, relecture de tout le plan.

### Critères de fin

Le jeu est terminé quand tout ceci est vrai :

- [ ] Les 10 phases sont cochées dans PROGRES.md.
- [ ] Tous les tests passent.
- [ ] La simulation donne des temps à 25 % des cibles.
- [ ] Aucune erreur dans la console du navigateur, du premier lancement jusqu'au trou de ver (vérifié avec le mode test).
- [ ] Tout s'affiche sans débordement sur un écran de 360 px de large.
- [ ] La partie est retrouvée intacte après fermeture et rechargement.
- [ ] Les gains hors ligne fonctionnent et respectent le plafond.
- [ ] Le jeu fonctionne encore après avoir coupé le serveur et rechargé la page.
- [ ] Chaque élément de ce document existe dans le jeu.

## Tester et publier

À la fin, Claude Code te donne une adresse du type `http://192.168.1.20:8000` à ouvrir sur ton téléphone, connecté au même wifi que l'ordinateur. L'installation sur l'écran d'accueil ne marche qu'une fois le jeu en ligne, car le navigateur exige une adresse sécurisée (https).

Pour le mettre en ligne gratuitement, colle ce prompt :

```
Publie le jeu gratuitement sur GitHub Pages. Guide-moi pas à pas pour les actions que je dois faire moi-même (créer un compte, me connecter), fais tout le reste, puis donne-moi l'adresse finale à ouvrir sur mon téléphone.
```

Ensuite, sur iPhone : ouvre l'adresse dans Safari, bouton Partager, « Sur l'écran d'accueil ». Sur Android : ouvre-la dans Chrome, menu, « Installer l'application ». Pour changer un chiffre ou un texte plus tard, il suffit de le demander à Claude Code, qui modifiera `config.js` et republiera.

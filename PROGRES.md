# Avancement — Mineur Galactique

Suivi tenu par Claude Code. À lire avec `PLAN.md` au début de chaque session.

## Phases

- [x] 1. Fondations : structure, `config.js` complet, `economy.js`, `format.js`, premiers tests
- [x] 2. Cœur du jeu : astéroïde et tap, foreuse et améliorations de tap, 10 générateurs, paliers, laboratoire, barre du haut, onglets Mine et Drones, sélecteur ×1 / ×10 / ×100 / Max
- [x] 3. Profondeur : 10 couches, couleurs, fissures, barre de progression, message de nouvelle couche
- [x] 4. Sauvegarde : automatique, migration, gains hors ligne et fenêtre de retour, export et import
- [x] 5. Vie et sensations : météorites, comètes, effets en cours, drones en orbite, particules, vibration, sons et musique
- [x] 6. Saut hyperespace : cristaux, poussière, Atelier stellaire complet, animation
- [x] 7. Gemmes : boutique, récompense quotidienne, missions, apparences
- [x] 8. Succès et accueil : 95 succès, statistiques, tutoriel, bulles de nouveauté, réglages
- [x] 9. Galaxies : trou de ver, matière noire, 5 galaxies, pouvoirs, mode infini, écran de fin
- [x] 10. Finitions : PWA (manifest, service worker, icônes générées), mode test, simulation et équilibrage, vérification à 360 px

## Simulation finale (`node tools/simulation.mjs`)

| Moment | Obtenu | Cible | OK |
| --- | --- | --- | --- |
| Premier drone (min) | 1,1 | 1 | ✅ |
| Couche 2 (min) | 3,4 | 3 | ✅ |
| Couche 3 (min) | 20,4 | 20 | ✅ |
| Couche 4 (min) | 55,8 | 60 | ✅ |
| Couche 5 (min) | 117,3 | 120 | ✅ |
| Premier saut (jour) | 2 | 2 | ✅ |
| Couche 6 (jour) | 4 | 4 | ✅ |
| Couche 7 (jour) | 6 | 7 | ✅ |
| Couche 8 (jour) | 9 | 9 | ✅ |
| Couche 9 (jour) | 12 | 12 | ✅ |
| Couche 10 / galaxie 1 (jour) | 16 | 16 | ✅ |

Galaxies 2 à 5 : 13,6 / 13,6 / 13,8 / 11,6 jours (cible 10 à 20) ; les 5 galaxies en 68 jours. Premier saut : 13 cristaux.
Générateurs dévoilés : 4 premiers en 4 min 20, 5e à 11 min, 6e à 27 min, 7e à 56 min, 8e à 1 h 38.

## Vérifications

- Tests : 18 / 18 passent (`node --test tests/*.test.mjs`).
- Navigateur, écran de 360 px : aucun débordement horizontal ; parcours testé du premier tap jusqu'à la galaxie 6 (saut, Atelier, 5 trous de ver, écran de fin, météorite, absence de 8 h) sans erreur JavaScript.
- Seule erreur console : le navigateur intégré à l'appli Claude refuse d'enregistrer le service worker (le fichier est bien servi). À vérifier sur un vrai téléphone ou dans Chrome.

## Choix faits là où le plan ne précisait pas

- **Rendement par galaxie** (`yield` dans `config.js` : 1 / 0,7 / 0,4 / 0,15 / 0,05, puis ×0,5 par galaxie infinie) : sans lui, la matière noire et les succès conservés rendaient les galaxies 4 et 5 bouclées en 1 à 3 jours au lieu de 10 à 20. Il multiplie le multiplicateur global.
- « Jour N » de la simulation = le N-ième jour de jeu (1,3 jour écoulé = jour 2).
- Mode infini : 1 matière noire par galaxie, comme les autres (lecture la plus simple de « rapporte 1 matière noire de plus »).
- Les effets temporaires (Turbo, Ruée…) ne s'écoulent que jeu ouvert ; les gains hors ligne n'en tiennent pas compte.
- Les missions se réclament avec un bouton (pastille rouge quand une est terminée) ; le bonus de 5 gemmes tombe avec la 3e.
- Un générateur dévoilé le reste après un saut (« n'a jamais eu »).
- Les apparences d'astéroïde changent la forme ; la couleur de la couche reste visible sur le contour.
- Icônes de générateurs : emojis (texte, aucune image à fournir).
- Rattrapage après saut : +39 % en médiane ; quelques sauts semblent plus lents en temps calendaire à cause de la nuit entre deux sessions.
- Écart max entre deux achats du joueur simulé : 5 min vers 59 min (il économise pour la Station de forage) ; des niveaux de foreuse restent achetables entre-temps.

## Version 1.1.0

- Images fournies par le créateur (dossier `images/`, originaux dans `images/src/`) : astéroïde (teinté en code selon la couche), 10 drones, météorite, comète, fond d'écran, icônes de l'appli. Le damier gris dessiné dans les images a été retiré (remplissage depuis les bords ; transparence des traînées calculée d'après la saturation). Sans images, le jeu retombe sur les dessins SVG.
- Bouton ⚙️ en haut : fenêtre de paramètres complète (effets sonores et volume, musique et volume, notation, nombres flottants, économie de batterie, vibration, confirmation du saut, revoir le tutoriel, sauvegarder, exporter, importer, tout effacer, crédits). Le bouton 💎 ouvre la boutique.

## Version 1.2.0

- Images du créateur pour les 7 apparences d'astéroïde (dont « Trou de ver »), les 4 fonds d'écran de la boutique et 16 icônes d'interface (gemme, onglets, foreuse, laboratoire, Atelier, boutique, missions, succès). Vignettes d'aperçu dans la boutique et dans Apparences.

## Version 1.3.0 — publié sur Claude

- Artefact Claude « Mineur Galactique » : https://claude.ai/artifact/A86z2h7m7y2oBQoGvaqp3v (publié depuis les fichiers, sans `images/src/`, `tools/`, `tests/`). Capacités déclarées : `db` et `user`.
- Sauvegarde dans le compte Claude (`js/cloud.js`, document `data/users/<id>/partie`) : au plus toutes les 60 s, et tout de suite en arrière-plan, après un saut ou un achat en boutique. Au démarrage, la plus récente des deux sauvegardes (compte ou navigateur) l'emporte. « Tout effacer » et « Importer » touchent aussi la sauvegarde du compte.
- `localStorage` passe par une enveloppe sûre (`safeStorage`) : le jeu marche même si le navigateur le refuse.
- Pour republier après un changement : `publish_files` avec le slug `49e02442-e659-4575-bc76-37e11275b6b5`.
- Non vérifié : le navigateur intégré de l'appli n'est pas connecté à claude.ai, la page publiée n'a pas été ouverte par Claude.
- 1.3.1 : indicateur « où est sauvegardée ta partie » dans les paramètres, et avertissement si aucune sauvegarde n'est possible. Vérifié sur la page publique sans connexion : la partie est gardée par le navigateur après rechargement.

## GitHub Pages (version principale pour le téléphone)

- Adresse : https://oiram31.github.io/mineur-galactique/ (dépôt public github.com/oiram31/mineur-galactique, site servi depuis la branche `gh-pages`).
- Vérifié : chargement, images, service worker actif (jeu sans connexion), sauvegarde gardée après rechargement.
- Pourquoi : sur claude.ai, Safari (iPhone) efface la sauvegarde du jeu intégré à la fermeture, et la barre de Claude ne peut pas être retirée.
- Mettre à jour le site : `git push origin main` puis `git push origin main:gh-pages`, en incrémentant `CACHE` dans `sw.js` et `version` dans `config.js`.
- 1.3.3 à 1.3.8 (iPhone) : pas de sélection de texte à l'appui long ; service worker sans cache HTTP et rechargement automatique à chaque mise à jour ; barre d'état `black` au lieu de `black-translucent` (avec ce dernier, l'iPhone en plein écran retirait 59 px en bas : page de 793 px sur un écran de 852). Ce réglage est mémorisé à la création de l'icône : il a fallu la recréer. Créateur : Mario.

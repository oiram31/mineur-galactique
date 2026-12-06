# Mineur Galactique — règles du projet

Au début de chaque session : lire `PLAN.md` (cahier des charges, la référence) puis `PROGRES.md` (avancement), et reprendre à la phase en cours.

## Règles techniques (résumé de la section Technique de PLAN.md)

- HTML, CSS et JavaScript simples en modules ES, sans framework ni compilation. PWA hors connexion (`manifest.json`, `sw.js`).
- **Données séparées du code** : tout chiffre ou texte de game design vit dans `js/config.js`.
- **Formules pures** : `js/economy.js` (et `js/game.js`, la logique) ne touchent jamais à la page : ils tournent dans Node pour les tests et la simulation.
- **Deux boucles** : logique 10 fois/s selon le temps réellement écoulé ; animations en `requestAnimationFrame`. Appli cachée plus de 60 s = retour compté comme hors ligne.
- **Sauvegarde** : `localStorage`, numéro de version + migration ; toutes les 5 s, en arrière-plan, après un saut ou un achat en boutique. Sauvegarde illisible mise de côté, sans planter.
- **Temps** : horloge du téléphone, retours en arrière ignorés.
- **Performance** : 100 particules max ; le texte d'une carte n'est mis à jour que s'il change.
- Commentaires en français, fonctions courtes, noms clairs.

## Commandes

- Tests : `node --test tests/*.test.mjs`
- Simulation de l'équilibrage : `node tools/simulation.mjs`
- Icônes : `node tools/icons.mjs`
- Serveur local : `node tools/serve.mjs` (port 8000, accessible sur le wifi)
- Mode test dans le navigateur : ajouter `?debug=1` à l'adresse.

Après tout changement de fichier servi, incrémenter `CACHE` dans `sw.js` et `version` dans `config.js`.

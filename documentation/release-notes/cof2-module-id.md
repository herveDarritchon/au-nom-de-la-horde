# Changement d'ID du module : `cof2-warbound-campaign-content`

L'ID Foundry du module passe de `warbound-campaign-content` à `cof2-warbound-campaign-content`, pour s'aligner sur les autres modules du système COF2.

## Procédure de migration (MJ)

1. **Sauvegarder le monde.**
2. Installer la nouvelle version via le manifest (le dossier créé est `modules/cof2-warbound-campaign-content`).
3. Activer le nouveau module dans le monde, puis **désactiver et désinstaller l'ancien** `warbound-campaign-content`.
4. Au premier lancement en tant que MJ, la migration s'exécute automatiquement (une seule fois, indicateur `legacyIdMigrationDone`) :
   - réglages du module (météo, Simple Calendar) recopiés sous le nouvel ID ;
   - flags `flags["warbound-campaign-content"]` déplacés vers le nouvel ID ;
   - chemins `modules/warbound-campaign-content/...` réécrits dans acteurs, objets, scènes, journaux, tables, playlists, macros, cartes.
5. Les compendiums sont remplacés par ceux du nouveau module ; les références `Compendium.warbound-campaign-content.*` copiées dans le monde sont réécrites par la migration.

## Développement local

Le dossier du module dans `Data/modules/` **doit** porter le nouvel ID (renommer le dossier ou le lien symbolique).

## Utilisation en console

`game.modules.get("cof2-warbound-campaign-content")`, `game.settings.get("cof2-warbound-campaign-content", ...)`.

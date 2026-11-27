/**
 * Adaptation Foundry de la migration d'ID de module
 * (`warbound-campaign-content` → `cof2-warbound-campaign-content`).
 *
 * Exécutée une seule fois par monde, côté GM. La logique de calcul est pure
 * et testée dans `src/migration/moduleIdMigration.mjs`.
 */
import {
  LEGACY_MODULE_ID,
  NEW_MODULE_ID,
  buildLegacyIdUpdate,
  legacySettingName,
} from "../../src/migration/moduleIdMigration.mjs";

const DONE_SETTING = "legacyIdMigrationDone";
const WORLD_COLLECTIONS = ["actors", "items", "scenes", "journal", "tables", "playlists", "macros", "cards"];

async function migrateSettings() {
  const storage = game.settings.storage.get("world");
  const legacyDocs = storage.filter((s) => legacySettingName(s.key) !== null);
  let count = 0;

  for (const doc of legacyDocs) {
    const name = legacySettingName(doc.key);
    const newKey = `${NEW_MODULE_ID}.${name}`;
    try {
      // Ne jamais écraser une valeur déjà présente sous le nouvel ID.
      if (!storage.getSetting?.(newKey) && game.settings.settings.has(newKey)) {
        await game.settings.set(NEW_MODULE_ID, name, JSON.parse(doc.value));
        count++;
      }
      await doc.delete();
    } catch (err) {
      console.error(`${NEW_MODULE_ID} | Migration du setting ${doc.key} échouée`, err);
    }
  }
  return count;
}

async function migrateDocuments() {
  let count = 0;
  for (const name of WORLD_COLLECTIONS) {
    const collection = game[name];
    if (!collection) continue;
    for (const doc of collection) {
      const update = buildLegacyIdUpdate(doc.toObject());
      if (!update) continue;
      try {
        await doc.update(update);
        count++;
      } catch (err) {
        console.error(`${NEW_MODULE_ID} | Migration de ${doc.documentName} ${doc.id} échouée`, err);
      }
    }
  }
  return count;
}

Hooks.once("init", () => {
  game.settings.register(NEW_MODULE_ID, DONE_SETTING, {
    scope: "world",
    config: false,
    type: Boolean,
    default: false,
  });
});

Hooks.once("ready", async () => {
  if (!game.user.isGM) return;

  if (game.modules.get(LEGACY_MODULE_ID)?.active) {
    ui.notifications.warn(
      `Le module « ${LEGACY_MODULE_ID} » est remplacé par « ${NEW_MODULE_ID} ». Désactivez et désinstallez l'ancien module.`,
      { permanent: true }
    );
  }

  if (game.settings.get(NEW_MODULE_ID, DONE_SETTING)) return;

  const settings = await migrateSettings();
  const documents = await migrateDocuments();
  await game.settings.set(NEW_MODULE_ID, DONE_SETTING, true);

  if (settings || documents) {
    console.info(`${NEW_MODULE_ID} | Migration d'ID terminée : ${settings} setting(s), ${documents} document(s)`);
    ui.notifications.info(`Warbound : migration vers « ${NEW_MODULE_ID} » terminée (${documents} document(s) mis à jour).`);
  }
});

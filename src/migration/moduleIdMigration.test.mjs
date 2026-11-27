import { test } from "node:test";
import assert from "node:assert/strict";

import {
  LEGACY_MODULE_ID,
  NEW_MODULE_ID,
  buildLegacyIdUpdate,
  legacySettingName,
  rewriteLegacyString,
} from "./moduleIdMigration.mjs";

test("rewriteLegacyString réécrit les chemins d'assets", () => {
  assert.equal(
    rewriteLegacyString(`modules/${LEGACY_MODULE_ID}/assets/a.webp`),
    `modules/${NEW_MODULE_ID}/assets/a.webp`
  );
});

test("rewriteLegacyString est idempotent", () => {
  const once = rewriteLegacyString(`modules/${LEGACY_MODULE_ID}/x`);
  assert.equal(rewriteLegacyString(once), once);
});

test("buildLegacyIdUpdate retourne undefined si rien à migrer", () => {
  assert.equal(buildLegacyIdUpdate({ name: "X", img: "icons/x.svg" }), undefined);
});

test("buildLegacyIdUpdate migre img, thumb et contenu HTML", () => {
  const update = buildLegacyIdUpdate({
    name: "Scène",
    thumb: `modules/${LEGACY_MODULE_ID}/assets/t.webp`,
    background: { src: `modules/${LEGACY_MODULE_ID}/assets/b.webp` },
  });
  assert.deepEqual(update, {
    thumb: `modules/${NEW_MODULE_ID}/assets/t.webp`,
    background: { src: `modules/${NEW_MODULE_ID}/assets/b.webp` },
  });
});

test("buildLegacyIdUpdate déplace les flags de l'ancien namespace", () => {
  const update = buildLegacyIdUpdate({
    flags: { [LEGACY_MODULE_ID]: { markdownImport: { entryId: "a" } }, other: { k: 1 } },
  });
  assert.deepEqual(update, {
    flags: {
      [NEW_MODULE_ID]: { markdownImport: { entryId: "a" } },
      [`-=${LEGACY_MODULE_ID}`]: null,
    },
  });
});

test("buildLegacyIdUpdate : le nouveau namespace existant prime sur l'ancien", () => {
  const update = buildLegacyIdUpdate({
    flags: {
      [LEGACY_MODULE_ID]: { a: 1, b: 1 },
      [NEW_MODULE_ID]: { b: 2 },
    },
  });
  assert.deepEqual(update.flags[NEW_MODULE_ID], { a: 1, b: 2 });
});

test("buildLegacyIdUpdate produit des partiels par _id pour les documents embarqués", () => {
  const update = buildLegacyIdUpdate({
    pages: [
      { _id: "p1", text: { content: "<p>rien</p>" } },
      { _id: "p2", text: { content: `<img src="modules/${LEGACY_MODULE_ID}/assets/i.webp">` } },
    ],
  });
  assert.deepEqual(update, {
    pages: [{ _id: "p2", text: { content: `<img src="modules/${NEW_MODULE_ID}/assets/i.webp">` } }],
  });
});

test("buildLegacyIdUpdate : second passage sur donnée migrée = aucun changement", () => {
  const source = {
    img: `modules/${LEGACY_MODULE_ID}/assets/a.webp`,
    flags: { [LEGACY_MODULE_ID]: { k: 1 } },
  };
  const first = buildLegacyIdUpdate(source);
  const migrated = { img: first.img, flags: { [NEW_MODULE_ID]: first.flags[NEW_MODULE_ID] } };
  assert.equal(buildLegacyIdUpdate(migrated), undefined);
});

test("legacySettingName extrait le nom court", () => {
  assert.equal(legacySettingName(`${LEGACY_MODULE_ID}.weatherStates`), "weatherStates");
  assert.equal(legacySettingName(`${NEW_MODULE_ID}.weatherStates`), null);
});

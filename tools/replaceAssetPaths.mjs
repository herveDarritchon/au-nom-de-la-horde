/**
 * Réécrit l'ID de module dans les YAML de compendiums (chemins d'assets,
 * références de packs `Compendium.<id>.*`, clés de flags).
 *
 * Usage :
 *   node tools/replaceAssetPaths.mjs           # dry-run
 *   node tools/replaceAssetPaths.mjs --write   # applique
 */
import { promises as fs } from "fs";
import path from "path";

const ROOT = path.resolve("./compendiums");
const WRITE = process.argv.includes("--write");

const LEGACY_ID = "warbound-campaign-content";
const NEW_ID = "cof2-warbound-campaign-content";
// Idempotent : ne touche pas un ID déjà préfixé.
const PATTERN = new RegExp(`(?<!cof2-)${LEGACY_ID}`, "g");

let scanned = 0;
let modified = 0;
let replacements = 0;

async function processDirectory(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      await processDirectory(fullPath);
      continue;
    }

    if (!entry.name.endsWith(".yml") && !entry.name.endsWith(".yaml")) {
      continue;
    }

    scanned++;

    const original = await fs.readFile(fullPath, "utf8");
    const count = (original.match(PATTERN) ?? []).length;
    if (!count) continue;

    if (WRITE) {
      await fs.writeFile(fullPath, original.replace(PATTERN, NEW_ID), "utf8");
    }

    modified++;
    replacements += count;
  }
}

await processDirectory(ROOT);

console.log(`${WRITE ? "ÉCRIT" : "DRY-RUN"}`);
console.log(`YAML analysés : ${scanned}`);
console.log(`YAML modifiés : ${modified}`);
console.log(`Occurrences remplacées : ${replacements}`);

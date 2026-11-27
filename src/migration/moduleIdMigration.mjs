/**
 * Migration de l'ID de module `warbound-campaign-content` → `cof2-warbound-campaign-content`.
 *
 * Fonctions pures (aucune dépendance Foundry) : calculent les mises à jour à
 * appliquer sur les données source d'un document du monde.
 */

export const LEGACY_MODULE_ID = "warbound-campaign-content";
export const NEW_MODULE_ID = "cof2-warbound-campaign-content";

// Idempotent : ne retouche pas un ID déjà préfixé.
const LEGACY_PATTERN = new RegExp(`(?<![\\w-])${LEGACY_MODULE_ID}`, "g");

/** @param {string} str */
export function rewriteLegacyString(str) {
  return str.replace(LEGACY_PATTERN, NEW_MODULE_ID);
}

const isPlainObject = (v) =>
  v !== null && typeof v === "object" && !Array.isArray(v);

/**
 * Calcule la mise à jour minimale (format `document.update`) à appliquer sur
 * une valeur source. Retourne `undefined` si rien ne change.
 *
 * - chaînes : réécriture des références à l'ancien ID ;
 * - `flags[LEGACY]` : déplacé vers `flags[NEW]` (+ suppression `-=LEGACY`) ;
 * - tableaux de documents embarqués (éléments avec `_id`) : partiels par `_id` ;
 * - autres tableaux : remplacés en entier s'ils changent.
 *
 * @param {unknown} value
 * @returns {unknown | undefined}
 */
export function buildLegacyIdUpdate(value) {
  if (typeof value === "string") {
    const next = rewriteLegacyString(value);
    return next === value ? undefined : next;
  }

  if (Array.isArray(value)) {
    const embedded = value.length > 0 && value.every((e) => isPlainObject(e) && typeof e._id === "string");
    if (embedded) {
      const partials = [];
      for (const element of value) {
        const partial = buildLegacyIdUpdate(element);
        if (partial !== undefined) partials.push({ _id: element._id, ...partial });
      }
      return partials.length ? partials : undefined;
    }
    const next = value.map((e) => {
      const u = buildLegacyIdUpdate(e);
      return u === undefined ? e : u;
    });
    return JSON.stringify(next) === JSON.stringify(value) ? undefined : next;
  }

  if (isPlainObject(value)) {
    const update = {};
    for (const [key, child] of Object.entries(value)) {
      if (key === "_stats") continue;

      if (key === "flags" && isPlainObject(child) && LEGACY_MODULE_ID in child) {
        const { [LEGACY_MODULE_ID]: legacyFlags, ...otherFlags } = child;
        const flagsUpdate = buildLegacyIdUpdate(otherFlags) ?? {};
        const movedLegacy = buildLegacyIdUpdate(legacyFlags) ?? legacyFlags;
        flagsUpdate[NEW_MODULE_ID] = isPlainObject(movedLegacy)
          ? { ...movedLegacy, ...(otherFlags[NEW_MODULE_ID] ?? {}) }
          : movedLegacy;
        flagsUpdate[`-=${LEGACY_MODULE_ID}`] = null;
        update.flags = flagsUpdate;
        continue;
      }

      const childUpdate = buildLegacyIdUpdate(child);
      if (childUpdate !== undefined) update[key] = childUpdate;
    }
    return Object.keys(update).length ? update : undefined;
  }

  return undefined;
}

/**
 * Convertit une clé de setting legacy (`<LEGACY>.nom`) en nom court, ou `null`.
 * @param {string} key
 */
export function legacySettingName(key) {
  const prefix = `${LEGACY_MODULE_ID}.`;
  return typeof key === "string" && key.startsWith(prefix) ? key.slice(prefix.length) : null;
}

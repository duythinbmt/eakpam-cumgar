/**
 * Kit Room grouping: kits grouped by season label, newest season first
 * ("2026" before "2025", numbers compared as numbers); kits without a season
 * come last. Order inside a group is kept (sort_order from the database).
 */
export function groupKitsBySeason<T extends { seasonLabel: string | null }>(kits: T[]): { season: string | null; kits: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const k of kits) {
    const key = k.seasonLabel?.trim() ?? "";
    groups.set(key, [...(groups.get(key) ?? []), k]);
  }
  return [...groups.keys()]
    .sort((a, b) => (a === "" ? 1 : b === "" ? -1 : b.localeCompare(a, "vi", { numeric: true })))
    .map((key) => ({ season: key || null, kits: groups.get(key)! }));
}

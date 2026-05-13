export function compactWarnings(warnings: string[]) {
  return Array.from(
    warnings.reduce((counts, warning) => {
      counts.set(warning, (counts.get(warning) ?? 0) + 1);
      return counts;
    }, new Map<string, number>()),
  ).map(([warning, count]) => (count > 1 ? `${warning} (${count} veces)` : warning));
}

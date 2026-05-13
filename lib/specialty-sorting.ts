export type SortDirection = "asc" | "desc";

export type CountedSpecialty = {
  especialidad: string;
  count: number;
};

export function sortSpecialtiesByCount<T extends CountedSpecialty>(
  specialties: T[],
  direction: SortDirection,
) {
  const directionMultiplier = direction === "asc" ? 1 : -1;

  return [...specialties].sort((left, right) => {
    const countComparison = (left.count - right.count) * directionMultiplier;
    if (countComparison !== 0) {
      return countComparison;
    }

    return left.especialidad.localeCompare(right.especialidad, "es-AR");
  });
}

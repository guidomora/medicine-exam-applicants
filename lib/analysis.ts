export type RawApplicantRecord = {
  especialidad: string;
  notaPromedio: string | number | null;
};

export type GradeBucket = {
  label: string;
  min: number;
  max: number;
};

export type SpecialtyBucketSummary = {
  label: string;
  count: number;
  percentage: number;
};

export type SpecialtySummary = {
  especialidad: string;
  count: number;
  validNotaCount: number;
  averageNotaPromedio: number | null;
  buckets: SpecialtyBucketSummary[];
};

export type AnalysisResult = {
  totalRows: number;
  rejectedRowCount: number;
  specialties: SpecialtySummary[];
};

export const BUCKETS: GradeBucket[] = [
  { label: "0-5.99", min: 0, max: 5.99 },
  { label: "6-6.99", min: 6, max: 6.99 },
  { label: "7-7.99", min: 7, max: 7.99 },
  { label: "8-8.99", min: 8, max: 8.99 },
  { label: "9-10", min: 9, max: 10 },
];

function stripAccents(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

export function normalizeSpecialty(value: unknown) {
  if (typeof value !== "string") {
    return "";
  }

  const normalized = stripAccents(value)
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("es-AR");

  if (!normalized) {
    return "";
  }

  return normalized
    .split(" ")
    .map((word) => word.charAt(0).toLocaleUpperCase("es-AR") + word.slice(1))
    .join(" ");
}

export function normalizeAverage(value: unknown) {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 && value <= 10 ? value : null;
  }

  if (typeof value !== "string") {
    return null;
  }

  const parsed = Number(value.trim().replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 10 ? parsed : null;
}

function createEmptyBuckets(): SpecialtyBucketSummary[] {
  return BUCKETS.map((bucket) => ({
    label: bucket.label,
    count: 0,
    percentage: 0,
  }));
}

function findBucketIndex(average: number) {
  return BUCKETS.findIndex(
    (bucket) => average >= bucket.min && average <= bucket.max,
  );
}

export function analyzeRecords(records: RawApplicantRecord[]): AnalysisResult {
  const groups = new Map<
    string,
    {
      especialidad: string;
      count: number;
      validNotaCount: number;
      notaTotal: number;
      buckets: SpecialtyBucketSummary[];
    }
  >();
  let rejectedRowCount = 0;

  for (const record of records) {
    const especialidad = normalizeSpecialty(record.especialidad);

    if (!especialidad) {
      rejectedRowCount += 1;
      continue;
    }

    if (!groups.has(especialidad)) {
      groups.set(especialidad, {
        especialidad,
        count: 0,
        validNotaCount: 0,
        notaTotal: 0,
        buckets: createEmptyBuckets(),
      });
    }

    const group = groups.get(especialidad);
    if (!group) {
      continue;
    }

    const average = normalizeAverage(record.notaPromedio);
    group.count += 1;

    if (average === null) {
      continue;
    }

    const bucketIndex = findBucketIndex(average);
    if (bucketIndex === -1) {
      continue;
    }

    group.validNotaCount += 1;
    group.notaTotal += average;
    group.buckets[bucketIndex].count += 1;
  }

  const specialties = Array.from(groups.values())
    .sort((left, right) => left.especialidad.localeCompare(right.especialidad))
    .map((group) => ({
      especialidad: group.especialidad,
      count: group.count,
      validNotaCount: group.validNotaCount,
      averageNotaPromedio:
        group.validNotaCount === 0 ? null : round(group.notaTotal / group.validNotaCount),
      buckets: group.buckets.map((bucket) => ({
        ...bucket,
        percentage:
          group.validNotaCount === 0
            ? 0
            : round((bucket.count / group.validNotaCount) * 100),
      })),
    }));

  return {
    totalRows: records.length,
    rejectedRowCount,
    specialties,
  };
}

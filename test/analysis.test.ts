import assert from "node:assert/strict";
import test from "node:test";

import {
  analyzeRecords,
  BUCKETS,
  normalizeAverage,
  normalizeSpecialty,
} from "../lib/analysis.ts";

test("normalizes specialty names and decimal averages", () => {
  assert.equal(normalizeSpecialty("  pediatría   general "), "Pediatria General");
  assert.equal(normalizeAverage("8,44"), 8.44);
  assert.equal(normalizeAverage(" 5.38 "), 5.38);
  assert.equal(normalizeAverage("sin dato"), null);
});

test("groups applicants by specialty with counts, averages, and grade buckets", () => {
  const result = analyzeRecords([
    { especialidad: "Pediatría", notaPromedio: "4.50" },
    { especialidad: " pediatria ", notaPromedio: "6.20" },
    { especialidad: "Pediatría", notaPromedio: "8.44" },
    { especialidad: "Cardiologia", notaPromedio: "7.10" },
    { especialidad: "Cardiología", notaPromedio: "no informa" },
    { especialidad: "", notaPromedio: "9.00" },
  ]);

  assert.equal(result.totalRows, 6);
  assert.equal(result.rejectedRowCount, 1);
  assert.deepEqual(
    result.specialties.map((specialty) => specialty.especialidad),
    ["Cardiologia", "Pediatria"],
  );

  const pediatria = result.specialties.find(
    (specialty) => specialty.especialidad === "Pediatria",
  );
  assert.ok(pediatria);
  assert.equal(pediatria.count, 3);
  assert.equal(pediatria.validNotaCount, 3);
  assert.equal(pediatria.averageNotaPromedio, 6.38);
  assert.deepEqual(
    pediatria.buckets.map((bucket) => [bucket.label, bucket.count, bucket.percentage]),
    [
      [BUCKETS[0].label, 1, 33.33],
      [BUCKETS[1].label, 1, 33.33],
      [BUCKETS[2].label, 0, 0],
      [BUCKETS[3].label, 1, 33.33],
      [BUCKETS[4].label, 0, 0],
    ],
  );

  const cardiologia = result.specialties.find(
    (specialty) => specialty.especialidad === "Cardiologia",
  );
  assert.ok(cardiologia);
  assert.equal(cardiologia.count, 2);
  assert.equal(cardiologia.validNotaCount, 1);
  assert.equal(cardiologia.averageNotaPromedio, 7.1);
});

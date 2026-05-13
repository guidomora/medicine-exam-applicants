import assert from "node:assert/strict";
import test from "node:test";

import { sortSpecialtiesByCount } from "../lib/specialty-sorting.ts";

test("sorts specialties by applicant count descending without mutating the input", () => {
  const specialties = [
    { especialidad: "Neurologia", count: 3 },
    { especialidad: "Cardiologia", count: 8 },
    { especialidad: "Pediatria", count: 5 },
  ];

  const sorted = sortSpecialtiesByCount(specialties, "desc");

  assert.deepEqual(
    sorted.map((specialty) => specialty.especialidad),
    ["Cardiologia", "Pediatria", "Neurologia"],
  );
  assert.deepEqual(
    specialties.map((specialty) => specialty.especialidad),
    ["Neurologia", "Cardiologia", "Pediatria"],
  );
});

test("sorts specialties by applicant count ascending with name tie-breaks", () => {
  const specialties = [
    { especialidad: "Pediatria", count: 2 },
    { especialidad: "Cardiologia", count: 2 },
    { especialidad: "Neurologia", count: 1 },
  ];

  const sorted = sortSpecialtiesByCount(specialties, "asc");

  assert.deepEqual(
    sorted.map((specialty) => specialty.especialidad),
    ["Neurologia", "Cardiologia", "Pediatria"],
  );
});

import assert from "node:assert/strict";
import test from "node:test";

import {
  parseApplicantRowsFromTextItems,
  normalizeKnownSpecialty,
} from "../lib/pdf-parser.ts";

function item(str: string, x: number, y: number) {
  return {
    str,
    transform: [1, 0, 0, 1, x, y],
  };
}

test("extracts specialty and average by header-derived columns even when pdf text order is mixed", () => {
  const rows = parseApplicantRowsFromTextItems(
    [
      item("Apellido", 10, 700),
      item("Nombre", 230, 700),
      item("DNI", 400, 700),
      item("Titulo", 475, 700),
      item("Modalidad", 540, 700),
      item("Especialidad", 610, 700),
      item("Fecha de", 890, 700),
      item("Titulo", 900, 686),
      item("Nota de", 970, 700),
      item("promedio", 975, 686),

      item("Anatomia Patologica", 610, 660),
      item("5.72", 990, 660),
      item("Carlini", 10, 660),
      item("Silvia Elena", 230, 660),
      item("40535244", 400, 660),
      item("Medico", 475, 660),
      item("Medicina", 540, 660),

      item("Carlo", 10, 640),
      item("Milagros", 230, 640),
      item("43032719", 400, 640),
      item("Medico", 475, 640),
      item("Medicina", 540, 640),
      item("Anestesiologia", 610, 640),
      item("6.46", 990, 640),
    ],
    1,
  );

  assert.deepEqual(rows.warnings, []);
  assert.deepEqual(
    rows.rows.map((row) => [row.especialidad, row.notaPromedio]),
    [
      ["Anatomia Patologica", "5.72"],
      ["Anestesiologia", "6.46"],
    ],
  );
});

test("canonicalizes known specialty names without making the parser closed-list only", () => {
  assert.equal(normalizeKnownSpecialty("anatomía patológica"), "Anatomia Patologica");
  assert.equal(normalizeKnownSpecialty("Diagnóstico por Imágenes"), "Diagnostico Por Imagenes");
  assert.equal(normalizeKnownSpecialty("Especialidad Nueva"), "Especialidad Nueva");
});

test("keeps split specialty words across the full specialty column", () => {
  const result = parseApplicantRowsFromTextItems(
    [
      item("Apellido", 10, 700),
      item("Nombre", 230, 700),
      item("DNI", 400, 700),
      item("Título", 475, 700),
      item("Modalidad", 540, 700),
      item("Especialidad", 610, 700),
      item("Fecha de", 890, 700),
      item("Nota de", 970, 700),
      item("Mendoza", 10, 660),
      item("Manuel", 230, 660),
      item("43106424", 400, 660),
      item("Medico", 475, 660),
      item("Medicina", 540, 660),
      item("Diagnostico", 610, 660),
      item("Por", 760, 660),
      item("Imagenes", 830, 660),
      item("12/04/2020", 890, 660),
      item("5.89", 990, 660),
    ],
    1,
  );

  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].especialidad, "Diagnostico Por Imagenes");
  assert.equal(result.rows[0].notaPromedio, "5.89");
});

test("does not parse split date fragments as the average", () => {
  const result = parseApplicantRowsFromTextItems(
    [
      item("Apellido", 10, 700),
      item("Nombre", 230, 700),
      item("DNI", 400, 700),
      item("Título", 475, 700),
      item("Modalidad", 540, 700),
      item("Especialidad", 610, 700),
      item("Fecha de", 890, 700),
      item("Nota de", 970, 700),
      item("Mendoza", 10, 660),
      item("Marisol", 230, 660),
      item("96433169", 400, 660),
      item("Medico", 475, 660),
      item("Medicina", 540, 660),
      item("Anestesiologia", 610, 660),
      item("12", 890, 660),
      item("/", 910, 660),
      item("04", 930, 660),
      item("/", 950, 660),
      item("2020", 960, 660),
      item("7.58", 990, 660),
    ],
    1,
  );

  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].notaPromedio, "7.58");
});

test("prefers the semantic row parse when the date drifts into the specialty column", () => {
  const result = parseApplicantRowsFromTextItems(
    [
      item("Apellido", 79, 582),
      item("Nombre", 226, 582),
      item("DNI", 322, 582),
      item("Titulo", 371, 582),
      item("Modalidad", 415, 582),
      item("Especialidad", 544, 582),
      item("Fecha de", 684, 588),
      item("Titulo", 690, 576),
      item("Nota de", 737, 588),
      item("promedio", 734, 576),

      item("Aragon", 19, 561),
      item("Santiago", 183, 561),
      item("42137185 Medico", 311, 561),
      item("Medicina", 415, 561),
      item("Cirugia General", 510, 561),
      item("12/13/2019", 675, 561),
      item("8.04", 737, 561),
    ],
    1,
  );

  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].especialidad, "Cirugia General");
  assert.equal(result.rows[0].notaPromedio, "8.04");
});

test("extracts specialty and average from the Medicina anchor without requiring applicant fields", () => {
  const result = parseApplicantRowsFromTextItems(
    [
      item("Modalidad", 4, 700),
      item("Especialidad", 175, 700),
      item("Fecha de", 361, 706),
      item("Titulo", 363, 692),
      item("Nota de", 427, 706),
      item("promedio", 427, 692),

      item("Medicina", 4, 660),
      item("Neurologia", 71, 660),
      item("2/12/2026", 360, 660),
      item("5.38", 428, 660),
      item("Medicina", 4, 640),
      item("Diagnostico por Imagenes", 71, 640),
      item("12/2/2020", 360, 640),
      item("8.44", 428, 640),
    ],
    1,
  );

  assert.deepEqual(
    result.rows.map((row) => [row.especialidad, row.notaPromedio]),
    [
      ["Neurologia", "5.38"],
      ["Diagnostico Por Imagenes", "8.44"],
    ],
  );
});

test("accepts Medicina rows with a dash instead of a title date", () => {
  const result = parseApplicantRowsFromTextItems(
    [
      item("Modalidad", 4, 700),
      item("Especialidad", 175, 700),
      item("Fecha de", 361, 706),
      item("Nota de", 427, 706),
      item("Medicina", 4, 660),
      item("Cirugia General", 71, 660),
      item("-", 370, 660),
      item("8.35", 428, 660),
    ],
    1,
  );

  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].especialidad, "Cirugia General");
  assert.equal(result.rows[0].notaPromedio, "8.35");
});

test("warns when a visual row is missing the average", () => {
  const result = parseApplicantRowsFromTextItems(
    [
      item("Apellido", 10, 700),
      item("Nombre", 230, 700),
      item("DNI", 400, 700),
      item("Título", 475, 700),
      item("Modalidad", 540, 700),
      item("Especialidad", 610, 700),
      item("Fecha de", 890, 700),
      item("Nota de", 970, 700),
      item("Mendoza", 10, 660),
      item("Manuel", 230, 660),
      item("43106424", 400, 660),
      item("Medico", 475, 660),
      item("Medicina", 540, 660),
      item("Reumatologia", 610, 660),
      item("12/04/2020", 890, 660),
    ],
    1,
  );

  assert.equal(result.rows.length, 0);
  assert.equal(result.rejectedLineCount, 1);
  assert.match(result.warnings[0], /sin nota promedio/i);
});

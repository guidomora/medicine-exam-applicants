import assert from "node:assert/strict";
import test from "node:test";

import {
  getPdfWorkerSrc,
  parseApplicantRowsFromText,
  parseApplicantText,
} from "../lib/pdf-parser.ts";
import {
  logPdfPageDebug,
  shouldCollectPdfDebug,
} from "../lib/pdf-parser/debug.ts";

test("parses applicant rows from repeated-header table text", () => {
  const rows = parseApplicantRowsFromText(`
    Apellido Nombre DNI Titulo Modalidad Especialidad Fecha de titulo Nota promedio
    Gomez Ana 30111222 Medica Basica Pediatria 12/04/2020 8,44
    Perez Juan 28999111 Medico Basica Cardiologia 2021-05-09 6.20
    Apellido Nombre DNI Titulo Modalidad Especialidad Fecha de titulo Nota promedio
    Lopez Eva 33444555 Medica Basica Medicina General 10/10/2019 5.38
  `);

  assert.deepEqual(
    rows.map((row) => ({
      apellido: row.apellido,
      nombre: row.nombre,
      dni: row.dni,
      especialidad: row.especialidad,
      notaPromedio: row.notaPromedio,
    })),
    [
      {
        apellido: "Gomez",
        nombre: "Ana",
        dni: "30111222",
        especialidad: "Pediatria",
        notaPromedio: "8,44",
      },
      {
        apellido: "Perez",
        nombre: "Juan",
        dni: "28999111",
        especialidad: "Cardiologia",
        notaPromedio: "6.20",
      },
      {
        apellido: "Lopez",
        nombre: "Eva",
        dni: "33444555",
        especialidad: "Medicina General",
        notaPromedio: "5.38",
      },
    ],
  );
});

test("resolves pdfjs worker to an absolute file url for bundled server runtimes", () => {
  assert.match(getPdfWorkerSrc(), /^file:\/\/\/.+pdf\.worker\.mjs$/);
});

test("reassembles wrapped applicant rows before parsing", () => {
  const rows = parseApplicantRowsFromText(`
    Apellido Nombre DNI Titulo Modalidad Especialidad Fecha de titulo Nota promedio
    Gomez Ana 30111222 Medica Basica Pediatria
    General 12/04/2020 8,44
  `);

  assert.equal(rows.length, 1);
  assert.equal(rows[0].especialidad, "Pediatria General");
  assert.equal(rows[0].notaPromedio, "8,44");
});

test("ignores non-table text before applicant rows", () => {
  const rows = parseApplicantRowsFromText(`
    Listado de aspirantes
    Pagina 1 de 20
    Gomez Ana 30111222 Medica Basica Pediatria 12/04/2020 8,44
  `);

  assert.equal(rows.length, 1);
  assert.equal(rows[0].apellido, "Gomez");
  assert.equal(rows[0].nombre, "Ana");
});

test("tracks applicant-looking lines that cannot be parsed", () => {
  const result = parseApplicantText(`
    Gomez Ana 30111222 Medica Basica 12/04/2020 8,44
    Perez Juan 28999111 Medico Basica Pediatria 2021-05-09 6.20
    Gomez Ana 30111222 Medica Basica 12/04/2020 8,44
    Sin datos suficientes
  `);

  assert.equal(result.rows.length, 1);
  assert.equal(result.rejectedLineCount, 2);
});

test("does not log parser debug output unless explicitly enabled", () => {
  const previousDebugFlag = process.env.PDF_PARSER_DEBUG;
  const previousLog = console.log;
  const messages: unknown[][] = [];
  delete process.env.PDF_PARSER_DEBUG;
  console.log = (...args: unknown[]) => {
    messages.push(args);
  };

  try {
    assert.equal(shouldCollectPdfDebug(), false);
    logPdfPageDebug({
      page: 1,
      headerPositions: {},
      columns: {
        especialidad: null,
        notaPromedio: null,
      },
      firstTextItems: [],
      firstVisualRows: [],
      parsedRowsSample: [],
    });

    assert.equal(messages.length, 0);
  } finally {
    console.log = previousLog;
    if (previousDebugFlag === undefined) {
      delete process.env.PDF_PARSER_DEBUG;
    } else {
      process.env.PDF_PARSER_DEBUG = previousDebugFlag;
    }
  }
});

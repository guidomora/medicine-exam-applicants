import type {
  HeaderKey,
  ParsedApplicantRow,
  PdfPageDebug,
  PdfTextItem,
  RowTextItem,
  TableColumns,
} from "./types.ts";

function getRowText(row: RowTextItem[]) {
  return row.map((item) => item.text).join(" ");
}

export function headerPositionsToDebug(positions: Map<HeaderKey, number> | undefined) {
  const keys: HeaderKey[] = [
    "apellido",
    "nombre",
    "dni",
    "titulo",
    "modalidad",
    "especialidad",
    "fechaTitulo",
    "notaPromedio",
  ];

  return Object.fromEntries(keys.map((key) => [key, positions?.get(key) ?? null]));
}

export function buildPageDebug(
  page: number,
  items: PdfTextItem[],
  visualRows: RowTextItem[][],
  positions: Map<HeaderKey, number> | undefined,
  columns: TableColumns | null,
  parsedRows: ParsedApplicantRow[],
): PdfPageDebug {
  return {
    page,
    headerPositions: headerPositionsToDebug(positions),
    columns: {
      especialidad: columns?.especialidad ?? null,
      notaPromedio: columns?.notaPromedio ?? null,
    },
    firstTextItems: items.slice(0, 80).map((item) => ({
      str: item.str,
      x: Math.round(item.transform[4] ?? 0),
      y: Math.round(item.transform[5] ?? 0),
    })),
    firstVisualRows: visualRows.slice(0, 25).map((row) => ({
      y: Math.round(row[0]?.y ?? 0),
      text: getRowText(row),
      cells: row.map((item) => ({
        str: item.text,
        x: Math.round(item.x),
      })),
    })),
    parsedRowsSample: parsedRows.slice(0, 20),
  };
}

export function shouldCollectPdfDebug() {
  return process.env.PDF_PARSER_DEBUG === "1";
}

export function logPdfPageDebug(debug: PdfPageDebug) {
  if (!shouldCollectPdfDebug() || debug.page !== 1) {
    return;
  }

  console.log("[pdf-debug] page", debug.page);
  console.log("[pdf-debug] header positions", debug.headerPositions);
  console.log("[pdf-debug] columns", debug.columns);
  console.log("[pdf-debug] first text items", debug.firstTextItems);
  console.log("[pdf-debug] first visual rows", debug.firstVisualRows);
  console.log("[pdf-debug] parsed rows sample", debug.parsedRowsSample);
}

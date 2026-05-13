import type {
  HeaderKey,
  ParsedApplicantResult,
  ParsedApplicantRow,
  PdfTextItem,
  RowTextItem,
  TableColumns,
} from "./types.ts";
import { buildPageDebug } from "./debug.ts";
import { normalizeForMatch, normalizeKnownSpecialty } from "./normalization.ts";
import { isHeaderLine, parseApplicantLine } from "./semantic-text.ts";

function textItemToRowItem(item: PdfTextItem): RowTextItem | null {
  if (!item.str?.trim()) {
    return null;
  }

  return {
    text: item.str.trim(),
    x: item.transform[4] ?? 0,
    y: item.transform[5] ?? 0,
  };
}

export function groupItemsByVisualRow(items: PdfTextItem[], yTolerance = 4) {
  const sortedItems = items
    .map(textItemToRowItem)
    .filter((item): item is RowTextItem => item !== null)
    .sort((left, right) => right.y - left.y || left.x - right.x);

  const rows: RowTextItem[][] = [];

  for (const item of sortedItems) {
    const row = rows.find((candidate) => Math.abs(candidate[0].y - item.y) <= yTolerance);

    if (row) {
      row.push(item);
    } else {
      rows.push([item]);
    }
  }

  return rows.map((row) => row.sort((left, right) => left.x - right.x));
}

function getRowText(row: RowTextItem[]) {
  return row.map((item) => item.text).join(" ");
}

function findHeaderPositions(rows: RowTextItem[][]) {
  const positions = new Map<HeaderKey, number>();

  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];

    for (const item of row) {
      const text = normalizeForMatch(item.text);

      if (text === "apellido") positions.set("apellido", item.x);
      if (text === "nombre") positions.set("nombre", item.x);
      if (text === "dni") positions.set("dni", item.x);
      if (text === "titulo") positions.set("titulo", item.x);
      if (text === "modalidad") positions.set("modalidad", item.x);
      if (text === "especialidad") positions.set("especialidad", item.x);
      if (text.includes("fecha")) positions.set("fechaTitulo", item.x);
      if (text.includes("nota")) positions.set("notaPromedio", item.x);
    }

    if (positions.has("especialidad") && positions.has("notaPromedio")) {
      return { positions, headerRowIndex: index };
    }
  }

  return null;
}

function buildTableColumns(positions: Map<HeaderKey, number>): TableColumns | null {
  const especialidad = positions.get("especialidad");
  const fechaTitulo = positions.get("fechaTitulo");
  const notaPromedio = positions.get("notaPromedio");

  if (especialidad === undefined || notaPromedio === undefined) {
    return null;
  }

  return {
    especialidad: {
      start: especialidad - 8,
      end: (fechaTitulo ?? notaPromedio) - 4,
    },
    notaPromedio: {
      start: notaPromedio - 8,
      end: Number.POSITIVE_INFINITY,
    },
  };
}

function getCellText(row: RowTextItem[], bounds: { start: number; end: number }) {
  return row
    .filter((item) => item.x >= bounds.start && item.x < bounds.end)
    .map((item) => item.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeAverageText(value: string) {
  const matches = value.match(/\b\d{1,2}(?:[,.]\d{1,2})?\b/g) ?? [];
  const validMatches = matches.filter((match) => {
    const parsed = Number(match.replace(",", "."));
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= 10;
  });

  return validMatches.at(-1) ?? "";
}

function isDateOrDash(value: string) {
  return (
    value === "-" ||
    /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(value) ||
    /^\d{4}-\d{1,2}-\d{1,2}$/.test(value)
  );
}

function parseMedicinaAnchoredRow(
  row: RowTextItem[],
  sourcePage: number | null,
): ParsedApplicantRow | null {
  const anchorIndex = row.findIndex((item) => normalizeForMatch(item.text) === "medicina");
  if (anchorIndex === -1) {
    return null;
  }

  const tail = row.slice(anchorIndex + 1);
  let notaPromedio = "";
  let notaIndex = tail.length;
  for (let index = tail.length - 1; index >= 0; index -= 1) {
    const text = tail[index].text;
    if (isDateOrDash(text)) {
      continue;
    }

    const average = normalizeAverageText(text);
    if (average) {
      notaPromedio = average;
      notaIndex = index;
      break;
    }
  }

  if (!notaPromedio) {
    return null;
  }

  const dateIndex = tail.findIndex((item, index) => index < notaIndex && isDateOrDash(item.text));
  const specialtyEnd = dateIndex === -1 ? notaIndex : dateIndex;
  const especialidad = normalizeKnownSpecialty(
    tail
      .slice(0, specialtyEnd)
      .map((item) => item.text)
      .join(" "),
  );

  if (!especialidad) {
    return null;
  }

  return {
    especialidad,
    notaPromedio,
    sourcePage,
  };
}

function rowLooksLikeData(row: RowTextItem[]) {
  return (
    row.some((item) => /\d{7,8}/.test(item.text)) ||
    row.some((item) => /\d{1,2}(?:[,.]\d{1,2})?/.test(item.text))
  );
}

export function parseApplicantRowsFromTextItems(
  items: PdfTextItem[],
  sourcePage: number | null = null,
): ParsedApplicantResult {
  const visualRows = groupItemsByVisualRow(items);
  const header = findHeaderPositions(visualRows);
  const page = sourcePage ?? 0;

  if (!header) {
    return {
      rows: [],
      rejectedLineCount: 0,
      warnings: ["No se detecto el encabezado de tabla en la pagina."],
      debug: buildPageDebug(page, items, visualRows, undefined, null, []),
    };
  }

  const columns = buildTableColumns(header.positions);

  if (!columns) {
    return {
      rows: [],
      rejectedLineCount: 0,
      warnings: ["No se pudieron calcular las columnas de especialidad y nota."],
      debug: buildPageDebug(page, items, visualRows, header.positions, null, []),
    };
  }

  const rows: ParsedApplicantRow[] = [];
  const warnings: string[] = [];
  let rejectedLineCount = 0;

  for (const row of visualRows.slice(header.headerRowIndex + 1)) {
    const rowText = getRowText(row);
    if (isHeaderLine(rowText) || !rowLooksLikeData(row)) {
      continue;
    }

    const medicinaAnchoredRow = parseMedicinaAnchoredRow(row, sourcePage);
    if (medicinaAnchoredRow) {
      rows.push(medicinaAnchoredRow);
      continue;
    }

    const semanticRow = parseApplicantLine(rowText, sourcePage);
    if (semanticRow) {
      rows.push(semanticRow);
      continue;
    }

    const especialidad = normalizeKnownSpecialty(getCellText(row, columns.especialidad));
    const notaPromedio = normalizeAverageText(getCellText(row, columns.notaPromedio));

    if (especialidad && notaPromedio) {
      rows.push({
        especialidad,
        notaPromedio,
        sourcePage,
      });
    } else {
      rejectedLineCount += 1;
      if (!especialidad && !notaPromedio) {
        warnings.push("Fila visual sin especialidad ni nota promedio.");
      } else if (!especialidad) {
        warnings.push("Fila visual sin especialidad.");
      } else {
        warnings.push(`Fila visual de ${especialidad} sin nota promedio valida.`);
      }
    }
  }

  return {
    rows,
    rejectedLineCount,
    warnings,
    debug: buildPageDebug(page, items, visualRows, header.positions, columns, rows),
  };
}

export function textItemsToLines(items: PdfTextItem[]) {
  return groupItemsByVisualRow(items)
    .map((row) => getRowText(row).replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

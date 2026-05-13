import type { ParsedApplicantResult, ParsedApplicantRow } from "./types.ts";
import { normalizeForMatch, normalizeKnownSpecialty } from "./normalization.ts";

const MODALITY_WORDS = new Set([
  "basica",
  "basico",
  "postbasica",
  "post-basica",
  "articulada",
  "conjunta",
  "medicina",
]);

export function isHeaderLine(line: string) {
  const normalized = normalizeForMatch(line);
  return (
    normalized.includes("apellido") &&
    normalized.includes("nombre") &&
    normalized.includes("dni") &&
    normalized.includes("especialidad") &&
    normalized.includes("nota")
  );
}

function splitName(value: string) {
  const parts = value.trim().split(/\s+/);

  return {
    apellido: parts[0] ?? "",
    nombre: parts.slice(1).join(" "),
  };
}

function splitAcademicFields(value: string) {
  const tokens = value.trim().split(/\s+/).filter(Boolean);
  const modalityIndex = tokens.findIndex((token) =>
    MODALITY_WORDS.has(normalizeForMatch(token)),
  );

  if (modalityIndex >= 0 && tokens.length > modalityIndex + 1) {
    return {
      titulo: tokens.slice(0, modalityIndex).join(" "),
      modalidad: tokens[modalityIndex],
      especialidad: tokens.slice(modalityIndex + 1).join(" "),
    };
  }

  if (tokens.length < 3) {
    return null;
  }

  return {
    titulo: tokens[0],
    modalidad: tokens[1],
    especialidad: tokens.slice(2).join(" "),
  };
}

export function parseApplicantLine(
  line: string,
  sourcePage: number | null = null,
): ParsedApplicantRow | null {
  const normalizedLine = line.trim().replace(/\s+/g, " ");
  if (!normalizedLine || isHeaderLine(normalizedLine)) {
    return null;
  }

  const tailMatch = normalizedLine.match(
    /^(.+?)\s+(\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{1,2}-\d{1,2})\s+(\d{1,2}(?:[,.]\d{1,2})?)$/,
  );

  if (!tailMatch) {
    return null;
  }

  const [, prefix, fechaTitulo, notaPromedio] = tailMatch;
  const dniMatch = prefix.match(
    /^(.+?)\s+(\d{1,2}\.?\d{3}\.?\d{3}|\d{7,8})\s+(.+)$/,
  );

  if (!dniMatch) {
    return null;
  }

  const [, name, dni, academic] = dniMatch;
  const academicFields = splitAcademicFields(academic);
  if (!academicFields?.especialidad) {
    return null;
  }

  return {
    ...splitName(name),
    dni: dni.replace(/\D/g, ""),
    ...academicFields,
    especialidad: normalizeKnownSpecialty(academicFields.especialidad),
    fechaTitulo,
    notaPromedio,
    sourcePage,
  };
}

function lineLooksLikeApplicantData(line: string) {
  return (
    /\d{1,2}\.?\d{3}\.?\d{3}|\d{7,8}/.test(line) ||
    /\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{1,2}-\d{1,2}/.test(line) ||
    /\d{1,2}(?:[,.]\d{1,2})?$/.test(line)
  );
}

function lineStartsApplicantRow(line: string) {
  return /(?:^|\s)(\d{1,2}\.?\d{3}\.?\d{3}|\d{7,8})(?:\s|$)/.test(line);
}

function lineEndsWithDateAndAverage(line: string) {
  return /\s+(\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{1,2}-\d{1,2})\s+\d{1,2}(?:[,.]\d{1,2})?$/.test(
    line,
  );
}

function toLogicalLines(text: string) {
  const logicalLines: string[] = [];
  let buffer = "";

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim().replace(/\s+/g, " ");

    if (!line || isHeaderLine(line)) {
      continue;
    }

    if (!buffer && !lineStartsApplicantRow(line)) {
      continue;
    }

    buffer = buffer ? `${buffer} ${line}` : line;

    if (lineEndsWithDateAndAverage(buffer)) {
      logicalLines.push(buffer);
      buffer = "";
    }
  }

  if (buffer) {
    logicalLines.push(buffer);
  }

  return logicalLines;
}

export function parseApplicantText(
  text: string,
  sourcePage: number | null = null,
): ParsedApplicantResult {
  let rejectedLineCount = 0;
  const rows = toLogicalLines(text).reduce<ParsedApplicantRow[]>((parsedRows, line) => {
    const row = parseApplicantLine(line, sourcePage);

    if (row) {
      parsedRows.push(row);
    } else if (lineLooksLikeApplicantData(line)) {
      rejectedLineCount += 1;
    }

    return parsedRows;
  }, []);

  return {
    rows,
    rejectedLineCount,
    warnings: [],
  };
}

export function parseApplicantRowsFromText(
  text: string,
  sourcePage: number | null = null,
) {
  return parseApplicantText(text, sourcePage).rows;
}

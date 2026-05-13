import type { ParsedApplicantRow, PdfPageDebug, PdfTextItem } from "./pdf-parser/types.ts";
import { logPdfPageDebug, shouldCollectPdfDebug } from "./pdf-parser/debug.ts";
import { getPdfWorkerSrc, loadPdfDocument } from "./pdf-parser/pdfjs.ts";
import {
  parseApplicantRowsFromTextItems,
  textItemsToLines,
} from "./pdf-parser/table-items.ts";
import {
  parseApplicantLine,
  parseApplicantRowsFromText,
  parseApplicantText,
} from "./pdf-parser/semantic-text.ts";
import { compactWarnings } from "./pdf-parser/warnings.ts";
import { normalizeKnownSpecialty } from "./pdf-parser/normalization.ts";

export type {
  ParsedApplicantResult,
  ParsedApplicantRow,
  PdfPageDebug,
  PdfTextItem,
} from "./pdf-parser/types.ts";

export {
  getPdfWorkerSrc,
  normalizeKnownSpecialty,
  parseApplicantLine,
  parseApplicantRowsFromText,
  parseApplicantRowsFromTextItems,
  parseApplicantText,
};

export async function parsePdfBuffer(buffer: Buffer) {
  const document = await loadPdfDocument(buffer);

  const rows: ParsedApplicantRow[] = [];
  const warnings: string[] = [];
  const debugPages: PdfPageDebug[] = [];

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    const contentItems = content.items as PdfTextItem[];
    const pageResult = parseApplicantRowsFromTextItems(contentItems, pageNumber);
    if (shouldCollectPdfDebug() && pageNumber === 1 && pageResult.debug) {
      logPdfPageDebug(pageResult.debug);
      debugPages.push(pageResult.debug);
    }
    const pageRows =
      pageResult.rows.length > 0
        ? pageResult.rows
        : parseApplicantText(textItemsToLines(contentItems), pageNumber).rows;

    if (pageRows.length === 0 && contentItems.length > 0) {
      warnings.push(`Pagina ${pageNumber}: no se detectaron filas de postulantes.`);
    }

    warnings.push(...pageResult.warnings.map((warning) => `Pagina ${pageNumber}: ${warning}`));

    if (pageResult.rejectedLineCount > 0) {
      warnings.push(
        `Pagina ${pageNumber}: ${pageResult.rejectedLineCount} filas con posible postulante no se pudieron interpretar.`,
      );
    }

    rows.push(...pageRows);
  }

  return {
    rows,
    pagesProcessed: document.numPages,
    warnings: compactWarnings(warnings),
    debugPages,
  };
}

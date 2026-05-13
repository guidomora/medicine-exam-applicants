import { analyzeRecords, type AnalysisResult } from "./analysis";
import { parsePdfBuffer, type PdfPageDebug } from "./pdf-parser";

export type PdfAnalysisResult = AnalysisResult & {
  pagesProcessed: number;
  warnings: string[];
  debugPages: PdfPageDebug[];
};

export async function analyzePdfBuffer(buffer: Buffer): Promise<PdfAnalysisResult> {
  const parseResult = await parsePdfBuffer(buffer);
  const analysis = analyzeRecords(parseResult.rows);

  return {
    ...analysis,
    pagesProcessed: parseResult.pagesProcessed,
    warnings: parseResult.warnings,
    debugPages: parseResult.debugPages,
  };
}

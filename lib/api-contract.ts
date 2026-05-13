import type { PdfAnalysisResult } from "./analyze-pdf";

export type AnalyzeSuccessResponse = {
  ok: true;
  data: PdfAnalysisResult;
};

export type AnalyzeErrorResponse = {
  ok: false;
  error: string;
};

export type AnalyzeResponse = AnalyzeSuccessResponse | AnalyzeErrorResponse;

export function analyzeError(error: string, status = 400) {
  return Response.json({ ok: false, error } satisfies AnalyzeErrorResponse, {
    status,
  });
}

import {
  analyzeError,
  type AnalyzeSuccessResponse,
} from "../../../lib/api-contract.ts";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_FILE_SIZE_BYTES = 60 * 1024 * 1024;

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length"));

  if (Number.isFinite(contentLength) && contentLength > MAX_FILE_SIZE_BYTES) {
    return analyzeError("El PDF supera el limite de 60 MB.", 413);
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return analyzeError("No se pudo leer el formulario enviado.");
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return analyzeError("Subi un archivo PDF para analizar.");
  }

  if (file.size === 0) {
    return analyzeError("El archivo PDF esta vacio.");
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return analyzeError("El PDF supera el limite de 60 MB.");
  }

  const isPdf =
    file.type === "application/pdf" || file.name.toLocaleLowerCase("es-AR").endsWith(".pdf");

  if (!isPdf) {
    return analyzeError("El archivo debe ser un PDF.");
  }

  try {
    const { analyzePdfBuffer } = await import("@/lib/analyze-pdf");
    const buffer = Buffer.from(await file.arrayBuffer());
    const data = await analyzePdfBuffer(buffer);

    if (data.totalRows === 0) {
      return analyzeError(
        "No se detectaron filas con el formato esperado. Verifica que el PDF tenga texto seleccionable y las columnas correctas.",
      );
    }

    return Response.json({ ok: true, data } satisfies AnalyzeSuccessResponse);
  } catch (error) {
    console.error("PDF analysis failed", error);
    return analyzeError("No se pudo analizar el PDF. Puede estar protegido, escaneado o tener un formato distinto.", 500);
  }
}

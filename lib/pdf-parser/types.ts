export type PdfTextItem = {
  str: string;
  transform: number[];
};

export type ParsedApplicantRow = {
  apellido?: string;
  nombre?: string;
  dni?: string;
  titulo?: string;
  modalidad?: string;
  especialidad: string;
  fechaTitulo?: string;
  notaPromedio: string;
  sourcePage: number | null;
};

export type ParsedApplicantResult = {
  rows: ParsedApplicantRow[];
  rejectedLineCount: number;
  warnings: string[];
  debug?: PdfPageDebug;
};

export type PdfPageDebug = {
  page: number;
  headerPositions: Record<string, number | null>;
  columns: {
    especialidad: { start: number; end: number } | null;
    notaPromedio: { start: number; end: number } | null;
  };
  firstTextItems: Array<{
    str: string;
    x: number;
    y: number;
  }>;
  firstVisualRows: Array<{
    y: number;
    text: string;
    cells: Array<{
      str: string;
      x: number;
    }>;
  }>;
  parsedRowsSample: ParsedApplicantRow[];
};

export type HeaderKey =
  | "apellido"
  | "nombre"
  | "dni"
  | "titulo"
  | "modalidad"
  | "especialidad"
  | "fechaTitulo"
  | "notaPromedio";

export type RowTextItem = {
  text: string;
  x: number;
  y: number;
};

export type TableColumns = {
  especialidad: { start: number; end: number };
  notaPromedio: { start: number; end: number };
};

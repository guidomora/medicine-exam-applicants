"use client";

import { FormEvent, useState } from "react";

import {
  sortSpecialtiesByCount,
  type SortDirection,
} from "@/lib/specialty-sorting";
import type {
  AnalyzeResponse,
  AnalyzeSuccessResponse,
} from "@/lib/api-contract";

function formatNumber(value: number | null) {
  if (value === null) {
    return "Sin dato";
  }

  return new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatPercentage(value: number) {
  return `${formatNumber(value)}%`;
}

export default function PdfUploadForm() {
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeSuccessResponse | null>(null);
  const [countSortDirection, setCountSortDirection] =
    useState<SortDirection>("desc");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!file) {
      setError("Selecciona un archivo PDF antes de analizar.");
      setResult(null);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const json = (await response.json()) as AnalyzeResponse;

      if (!response.ok || !json.ok) {
        setError(json.ok ? "No se pudo completar el analisis." : json.error);
        return;
      }

      setResult(json);
    } catch {
      setError("Ocurrio un error de red al enviar el PDF.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const specialties = result?.data.specialties ?? [];
  const sortedSpecialties = sortSpecialtiesByCount(specialties, countSortDirection);
  const debugPage = result?.data.debugPages?.[0] ?? null;

  return (
    <div className="space-y-8">
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-zinc-700">
              Archivo PDF
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setError(null);
              }}
              className="block w-full rounded-md border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-700 file:mr-4 file:rounded-md file:border-0 file:bg-zinc-900 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-zinc-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-12 items-center justify-center rounded-md bg-teal-700 px-6 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
          >
            {isSubmitting ? "Analizando..." : "Analizar PDF"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-500">
          {file ? (
            <span className="rounded-md bg-teal-50 px-3 py-1 text-teal-800">
              {file.name}
            </span>
          ) : null}
        </div>

        {error ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}
      </form>

      <section className="space-y-6">
        <div className="grid gap-4 md:grid-cols-4">
          <StatCard
            label="Filas totales"
            value={result ? formatNumber(result.data.totalRows) : "-"}
          />
          <StatCard
            label="Filas rechazadas"
            value={result ? formatNumber(result.data.rejectedRowCount) : "-"}
          />
          <StatCard
            label="Paginas procesadas"
            value={result ? formatNumber(result.data.pagesProcessed) : "-"}
          />
          <StatCard
            label="Especialidades"
            value={result ? formatNumber(specialties.length) : "-"}
          />
        </div>

        {result?.data.warnings?.length ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-4">
            <h2 className="text-sm font-semibold text-amber-900">Advertencias</h2>
            <ul className="mt-2 space-y-1 text-sm text-amber-800">
              {result.data.warnings.slice(0, 80).map((warning, index) => (
                <li key={`${index}-${warning}`}>{warning}</li>
              ))}
            </ul>
            {result.data.warnings.length > 80 ? (
              <p className="mt-3 text-sm text-amber-900">
                Se muestran 80 de {result.data.warnings.length} advertencias.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="overflow-hidden rounded-md border border-zinc-200 bg-white">
          <div className="border-b border-zinc-200 px-5 py-4">
            <h2 className="text-lg font-semibold text-zinc-950">
              Resumen por especialidad
            </h2>
          </div>

          {result ? (
            sortedSpecialties.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-200 text-sm">
                  <thead className="bg-zinc-50 text-left text-zinc-600">
                    <tr>
                      <th className="px-5 py-3 font-medium">Especialidad</th>
                      <th className="px-5 py-3 font-medium">
                        <button
                          type="button"
                          onClick={() => {
                            setCountSortDirection((current) =>
                              current === "desc" ? "asc" : "desc",
                            );
                          }}
                          className="inline-flex items-center gap-1 rounded-sm text-left font-medium text-zinc-700 underline-offset-4 hover:text-zinc-950 hover:underline focus:outline-none focus:ring-2 focus:ring-teal-600"
                          aria-label={`Ordenar postulantes ${
                            countSortDirection === "desc"
                              ? "de menor a mayor"
                              : "de mayor a menor"
                          }`}
                        >
                          <span>Postulantes</span>
                          <span aria-hidden="true">
                            {countSortDirection === "desc" ? "↓" : "↑"}
                          </span>
                        </button>
                      </th>
                      <th className="px-5 py-3 font-medium">Notas validas</th>
                      <th className="px-5 py-3 font-medium">Promedio</th>
                      <th className="px-5 py-3 font-medium">Buckets</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {sortedSpecialties.map((specialty) => (
                      <tr key={specialty.especialidad} className="align-top">
                        <td className="px-5 py-4 font-medium text-zinc-900">
                          {specialty.especialidad}
                        </td>
                        <td className="px-5 py-4 text-zinc-700">
                          {formatNumber(specialty.count)}
                        </td>
                        <td className="px-5 py-4 text-zinc-700">
                          {formatNumber(specialty.validNotaCount)}
                        </td>
                        <td className="px-5 py-4 text-zinc-700">
                          {formatNumber(specialty.averageNotaPromedio)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="space-y-3">
                            {specialty.buckets.map((bucket) => (
                              <div key={`${specialty.especialidad}-${bucket.label}`}>
                                <div className="mb-1 flex items-center justify-between gap-3 text-xs text-zinc-600">
                                  <span>{bucket.label}</span>
                                  <span>
                                    {formatNumber(bucket.count)} / {formatPercentage(bucket.percentage)}
                                  </span>
                                </div>
                                <div className="h-2 rounded-full bg-zinc-100">
                                  <div
                                    className="h-2 rounded-full bg-teal-600 transition-[width]"
                                    style={{
                                      width: `${Math.min(Math.max(bucket.percentage, 0), 100)}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-5 py-8 text-sm text-zinc-500">
                El analisis no devolvio especialidades para mostrar.
              </div>
            )
          ) : (
            <div className="px-5 py-8 text-sm text-zinc-500">
              Sube un PDF y ejecuta el analisis para ver el resumen.
            </div>
          )}
        </div>

        {debugPage ? (
          <div className="overflow-hidden rounded-md border border-zinc-200 bg-white">
            <div className="border-b border-zinc-200 px-5 py-4">
              <h2 className="text-lg font-semibold text-zinc-950">
                Debug extraccion pagina {debugPage.page}
              </h2>
            </div>
            <div className="grid gap-4 p-5 lg:grid-cols-2">
              <DebugBlock
                title="Headers y columnas"
                value={{
                  headerPositions: debugPage.headerPositions,
                  columns: debugPage.columns,
                }}
              />
              <DebugBlock title="Filas parseadas" value={debugPage.parsedRowsSample} />
              <DebugBlock title="Primeros text items" value={debugPage.firstTextItems} />
              <DebugBlock title="Primeras filas visuales" value={debugPage.firstVisualRows} />
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function DebugBlock({ title, value }: { title: string; value: unknown }) {
  return (
    <div className="min-w-0 rounded-md border border-zinc-200 bg-zinc-50">
      <h3 className="border-b border-zinc-200 px-3 py-2 text-sm font-semibold text-zinc-800">
        {title}
      </h3>
      <pre className="max-h-96 overflow-auto px-3 py-3 text-xs leading-5 text-zinc-700">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-zinc-200 bg-zinc-50 px-4 py-4">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-zinc-950">
        {value}
      </p>
    </div>
  );
}

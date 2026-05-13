# PDF Test

Aplicacion Next.js para analizar PDFs de inscriptos a residencias y resumir
postulantes por especialidad.

## Flujo

1. El usuario sube un archivo PDF desde la pantalla principal.
2. `app/api/analyze/route.ts` valida el archivo y ejecuta el analisis en runtime
   Node.js.
3. `lib/analyze-pdf.ts` coordina la extraccion del PDF y el analisis agregado.
4. El parser extrae `especialidad` y `notaPromedio` desde items de texto del PDF.
5. `lib/analysis.ts` normaliza especialidades, calcula conteos, promedios y buckets
   de notas.

## Comandos

```bash
npm run dev
npm test
npm run lint
npm run build
```

## Alcance del parser

El parser espera PDFs con texto seleccionable. No procesa imagenes escaneadas ni
PDFs protegidos sin capa de texto. Cuando puede, usa posiciones de columnas
derivadas del encabezado de tabla; conserva un fallback de parsing por linea para
formatos simples o casos donde la extraccion visual no devuelve filas.

## Estructura relevante

- `app/page.tsx`: pantalla principal.
- `components/pdf-upload-form.tsx`: formulario cliente y tabla de resultados.
- `app/api/analyze/route.ts`: endpoint de analisis.
- `lib/pdf-parser.ts`: interfaz publica del parser de PDF.
- `lib/analyze-pdf.ts`: coordinacion entre parser y agregacion.
- `lib/analysis.ts`: agregacion pura de filas de postulantes.
- `test/*.test.ts`: pruebas unitarias y de integracion.
# medicine-exam-applicants

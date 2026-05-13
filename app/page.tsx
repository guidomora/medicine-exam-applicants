import PdfUploadForm from "@/components/pdf-upload-form";

export default function Home() {
  return (
    <main className="min-h-screen bg-zinc-100 text-zinc-900">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-8 sm:px-8 lg:px-10">
        <section className="border border-zinc-200 bg-white shadow-sm">
          <div className="border-b border-zinc-200 px-5 py-6 sm:px-8">
            <p className="text-sm font-semibold uppercase text-teal-700">
              Residencias Buenos Aires
            </p>
            <h1 className="mt-2 max-w-3xl text-3xl font-semibold text-zinc-950 sm:text-4xl">
              Analizador de inscriptos por especialidad
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-600 sm:text-base">
              Carga el PDF, revisa cantidad de postulantes, promedio y distribucion
              de notas por rango.
            </p>
          </div>

          <div className="px-5 py-6 sm:px-8">
            <PdfUploadForm />
          </div>
        </section>
      </div>
    </main>
  );
}

export const dynamic = "force-static";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-black to-gray-900 text-white">
      <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-white">Términos</h1>
        <div className="space-y-3 text-white/80">
          <p>La app es para seguimiento de entrenamientos.</p>
          <p>No ofrece consejo médico. Úsala bajo tu responsabilidad.</p>
          <p>Pueden existir interrupciones o cambios en el servicio.</p>
        </div>
      </div>
    </div>
  );
}

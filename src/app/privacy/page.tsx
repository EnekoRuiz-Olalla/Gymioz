export const dynamic = "force-static";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-black to-gray-900 text-white">
      <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-white">Privacidad</h1>
        <div className="space-y-3 text-white/80">
          <p>Datos que tratamos: email y datos de entrenamiento.</p>
          <p>Uso: guardar tu progreso y ofrecer las funcionalidades de la app.</p>
          <p>Terceros: Firebase (Google) para autenticación y base de datos.</p>
          <p>Control: puedes pedir la eliminación de tus datos escribiendo a soporte.</p>
        </div>
      </div>
    </div>
  );
}

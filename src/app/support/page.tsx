export const dynamic = "force-static";

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-black to-gray-900 text-white">
      <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-white">Soporte</h1>
        <div className="space-y-3 text-white/80">
          <p>
            Escríbenos a{" "}
            <a
              href="mailto:gymioz.app@gmail.com"
              className="text-emerald-300 underline"
            >
              gymioz.app@gmail.com
            </a>{" "}
            con tu duda o incidencia.
          </p>
          <p>Incluye: descripción del problema, pasos para reproducir y capturas.</p>
          <p>Tiempo de respuesta aproximado: 48-72h.</p>
          <p>FAQ breve: revisa tu conexión, vuelve a iniciar sesión y actualiza la app.</p>
        </div>
      </div>
    </div>
  );
}

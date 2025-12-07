export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-emerald-500/15 bg-gradient-to-t from-black/70 via-black/60 to-black/40 backdrop-blur-md shadow-inner shadow-emerald-900/30">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-4 text-sm text-white/70 sm:flex-row sm:items-center sm:justify-between">
        <p className="tracking-tight">
          © {year} <span className="font-semibold text-white">Gymioz</span>. Todos los derechos reservados.
        </p>
        <div className="flex flex-wrap gap-4 text-white/80">
          <a href="/privacy" className="hover:text-emerald-300 hover:drop-shadow">
            Privacidad
          </a>
          <a href="/terms" className="hover:text-emerald-300 hover:drop-shadow">
            Términos
          </a>
          <a href="/support" className="hover:text-emerald-300 hover:drop-shadow">
            Soporte
          </a>
        </div>
      </div>
    </footer>
  );
}

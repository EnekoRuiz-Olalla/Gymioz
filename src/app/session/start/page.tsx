import { Suspense } from "react";
import StartSessionClient from "./StartSessionClient";

// Fuerza modo dinámico porque depende de params y estado de usuario en cliente.
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-6 text-white">Cargando...</div>}>
      <StartSessionClient />
    </Suspense>
  );
}

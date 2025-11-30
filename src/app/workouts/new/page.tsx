import { Suspense } from "react";
import NewWorkoutClient from "./NewWorkoutClient";

// Evita prerender estático porque depende de estado cliente (searchParams + auth)
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-6 text-white">Cargando...</div>}>
      <NewWorkoutClient />
    </Suspense>
  );
}

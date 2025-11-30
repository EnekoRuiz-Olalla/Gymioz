import { redirect } from "next/navigation";

// Redirige la raíz a /signin. AuthGate gestionará el salto a /dashboard si hay sesión.
export default function Page() {
  redirect("/signin");
}

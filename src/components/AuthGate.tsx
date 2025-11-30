"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

const PUBLIC_ROUTES = new Set<string>(["/signin"]);
const AUTH_HOME = "/dashboard";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const isPublic = PUBLIC_ROUTES.has(pathname || "/");

    // Si NO hay sesión y la ruta NO es pública → a /signin
    if (!user && !isPublic) {
      router.replace("/signin");
      return;
    }

    // Si SÍ hay sesión y estás en /signin → a /dashboard (home con sesión)
    if (user && pathname === "/signin") {
      router.replace(AUTH_HOME);
      return;
    }
  }, [user, loading, pathname, router]);

  return <>{children}</>;
}

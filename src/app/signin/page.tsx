"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";
import { FirebaseError } from "firebase/app";
import { Bebas_Neue } from "next/font/google";

const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400" });

export default function SignIn() {
  const r = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");

  async function handleGoogle() {
    setErr("");
    try {
      await signInWithPopup(auth, googleProvider);
      r.push("/dashboard");
    } catch (e: unknown) {
      setErr(
        e instanceof FirebaseError
          ? e.message
          : "Ha ocurrido un error inesperado."
      );
    }
  }

  async function handleEmail(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");

    try {
      if (mode === "signin") {
        await signInWithEmailAndPassword(auth, email, pass);
      } else {
        await createUserWithEmailAndPassword(auth, email, pass);
      }

      r.push("/dashboard");
    } catch (e: unknown) {
      setErr(
        e instanceof FirebaseError
          ? e.message
          : "Ha ocurrido un error inesperado."
      );
    }
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-emerald-900 via-black to-gray-900 text-white">
      <div className="mx-auto flex min-h-[100dvh] max-w-6xl flex-col gap-8 px-4 py-10 lg:flex-row lg:items-center lg:justify-between">
        {/* Branding */}
        <div className="lg:w-1/2 space-y-6">
          <div className="flex items-center gap-3">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-emerald-400/60 bg-emerald-800/50 shadow-lg shadow-emerald-900/50">
              <Image
                src="/logo1.png"
                alt="Gymioz app icon"
                fill
                sizes="64px"
                className="object-contain"
                priority
              />
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-emerald-200">
                Bienvenido a
              </p>
              <h1
                className={`${bebas.className} text-4xl uppercase text-white drop-shadow-lg lg:text-5xl`}
              >
                Gymioz
              </h1>
            </div>
          </div>
          <p className="max-w-xl text-base text-emerald-100/90">
            Registra tus entrenos, controla tus pesos y lleva tu progreso.
          </p>

          <div className="relative h-48 w-full overflow-hidden rounded-3xl border border-emerald-700/50 bg-emerald-950/60 shadow-2xl shadow-emerald-900/40 lg:h-64">
            <Image
              src="/logo_grande3.jpg"
              alt="Ilustración Gymioz"
              fill
              className="object-contain"
              sizes="(max-width:768px) 100vw, 50vw"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/80 via-emerald-900/20 to-transparent" />
            <div className="absolute bottom-4 left-4 space-y-1">
              <p className="text-xs uppercase tracking-[0.2em] text-emerald-100">
                Fuerte. Simple. Preciso.
              </p>
              <p className="text-lg font-semibold text-white">
                Entrena sin distracciones
              </p>
            </div>
          </div>
        </div>

        {/* Formulario */}
        <main className="w-full max-w-[420px] self-center">
          <div className="mb-4 flex rounded-full bg-emerald-900/60 p-1 text-sm ring-1 ring-emerald-700/50">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className={`flex-1 rounded-full px-4 py-2 transition ${
                mode === "signin"
                  ? "bg-white text-emerald-900 shadow"
                  : "text-emerald-100"
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`flex-1 rounded-full px-4 py-2 transition ${
                mode === "signup"
                  ? "bg-white text-emerald-900 shadow"
                  : "text-emerald-100"
              }`}
            >
              Crear cuenta
            </button>
          </div>

          <div className="rounded-2xl border border-emerald-800/50 bg-white/90 p-6 shadow-2xl backdrop-blur text-emerald-950">
            {err && (
              <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {err}
              </p>
            )}

            <form onSubmit={handleEmail} className="space-y-3">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1 block text-sm font-medium text-gray-800"
                >
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  inputMode="email"
                  autoComplete="email"
                  placeholder="tu@email.com"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1 block text-sm font-medium text-gray-800"
                >
                  Contraseña
                </label>

                <input
                  id="password"
                  name={mode === "signin" ? "current-password" : "new-password"}
                  type="password"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  autoComplete={
                    mode === "signin" ? "current-password" : "new-password"
                  }
                  placeholder="••••••••"
                  minLength={6}
                  required
                />
              </div>

              <button
                className="mt-2 w-full rounded-lg bg-emerald-600 px-4 py-3 text-white font-semibold shadow-lg shadow-emerald-900/40 transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                type="submit"
              >
                {mode === "signin" ? "Entrar" : "Crear cuenta"}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-emerald-100" />
              <span className="text-xs uppercase tracking-wide text-emerald-700">
                o
              </span>
              <div className="h-px flex-1 bg-emerald-100" />
            </div>

            <button
              onClick={handleGoogle}
              className="w-full rounded-lg border border-emerald-200 bg-white px-4 py-2.5 text-emerald-900 shadow hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 inline-flex items-center justify-center gap-2"
              type="button"
              aria-label="Continuar con Google"
            >
              <svg className="h-5 w-5" viewBox="0 0 48 48" aria-hidden="true">
                <path
                  fill="#FFC107"
                  d="M43.611 20.083H42V20H24v8h11.303C33.63 32.631 29.214 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.156 7.94 3.04l5.657-5.657C33.64 6.053 28.999 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
                />
                <path
                  fill="#FF3D00"
                  d="M6.306 14.691l6.571 4.819C14.6 15.16 18.961 12 24 12c3.059 0 5.842 1.156 7.94 3.04l5.657-5.657C33.64 6.053 28.999 4 24 4 15.317 4 7.956 9.337 6.306 14.691z"
                />
                <path
                  fill="#4CAF50"
                  d="M24 44c5.164 0 9.86-1.977 13.4-5.2l-6.176-5.238C29.203 35.091 26.748 36 24 36c-5.196 0-9.594-3.317-11.296-7.946l-6.534 5.032C8.779 39.556 15.86 44 24 44z"
                />
                <path
                  fill="#1976D2"
                  d="M43.611 20.083H42V20H24v8h11.303c-.544 2.533-2.008 4.686-4.079 6.162l.003-.002 6.176 5.238C39.122 36.572 44 30.667 44 24c0-1.341-.138-2.65-.389-3.917z"
                />
              </svg>
              Continuar con Google
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/components/AuthProvider";

const cards = [
  {
    title: "Rutinas",
    desc: "Ver y gestionar tus rutinas",
    href: "/routines",
    accent: "emerald",
    icon: "🦍",
  },
  {
    title: "Crear rutina",
    desc: "Arma días y ejercicios",
    href: "/workouts/new",
    accent: "emerald",
    icon: "➕",
  },
  {
    title: "Mis entrenamientos",
    desc: "Historial y progreso",
    href: "/workouts",
    accent: "emerald",
    icon: "📓",
  },
];

export default function Dashboard() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-black to-gray-900 text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 pb-20">
        {/* Hero simple */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-12 overflow-hidden rounded-2xl border border-emerald-400/60 bg-emerald-800/50 shadow-lg shadow-emerald-900/50">
              <Image
                src="/gymioz-appicon.jpg"
                alt="Gymioz icon"
                fill
                sizes="48px"
                className="object-contain"
                priority
              />
            </div>
            <h1 className="text-3xl font-extrabold text-white drop-shadow">Gymioz</h1>
          </div>
          <Link
            href="/profile"
            className="relative h-10 w-10 overflow-hidden rounded-full border border-emerald-500/50 bg-white/10 text-lg font-semibold text-white shadow-lg shadow-emerald-900/40 hover:bg-white/20"
            aria-label="Perfil"
          >
            {user?.photoURL ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.photoURL}
                alt="Perfil"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center text-lg">
                👤
              </span>
            )}
          </Link>
        </header>

        <p className="text-sm text-emerald-100/90">
          Controla tus rutinas y entrenamientos en segundos.
        </p>

        {/* Cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          {cards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="group rounded-2xl border border-emerald-800/50 bg-white/90 p-4 text-emerald-950 shadow-2xl shadow-emerald-900/30 backdrop-blur transition hover:-translate-y-1 hover:shadow-emerald-800/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-[0.1em] text-emerald-700">
                    {card.title}
                  </p>
                  <h2 className="text-xl font-semibold text-gray-900">
                    {card.desc}
                  </h2>
                </div>
                <span className="text-2xl">{card.icon}</span>
              </div>
              <div className="mt-3 h-px w-full bg-gradient-to-r from-emerald-400/60 via-emerald-500/40 to-transparent opacity-0 transition group-hover:opacity-100" />
            </Link>
          ))}
        </div>

        {/* Panel motivacional */}
        <div className="relative mt-4 overflow-hidden rounded-3xl border border-emerald-700/40 bg-emerald-900/40 shadow-2xl shadow-emerald-900/50">
          <div className="absolute inset-0">
            <Image
              src="/gymioz-logo.png"
              alt="Gymioz collage"
              fill
              className="object-cover opacity-60"
              sizes="(max-width:768px) 100vw, 50vw"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/80 via-emerald-900/30 to-transparent" />
          </div>
          <div className="relative p-6">
            <p className="text-xs uppercase tracking-[0.25em] text-emerald-100">
              Fuerte · Simple · Preciso
            </p>
            <p className="mt-2 text-2xl font-bold text-white">
              Entrena sin distracciones
            </p>
            <p className="mt-2 text-sm text-emerald-100/90">
              Mantén la racha y registra tus marcas para ver la mejora.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

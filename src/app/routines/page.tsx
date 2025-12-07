"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import Image from "next/image";

type Template = {
  id: string;
  name: string;
  description?: string;
  days: {
    id: string;
    name: string;
    exercises: {
      id?: string;
      exerciseId?: string;
      name: string;
      sets?: { reps?: number; weightKg?: number; restSec?: number }[];
    }[];
  }[];
};
type TemplateDoc = Omit<Template, "id">;
type ExerciseCatalog = {
  id: string;
  name: string;
  muscleGroup?: string;
  equipment?: string;
  type?: string;
  notes?: string;
  image?: {
    local?: string;
    gallery?: string[];
  };
};
type ExerciseDetail = {
  name: string;
  muscleGroup?: string;
  equipment?: string;
  type?: string;
  notes?: string;
  image?: ExerciseCatalog["image"];
};

export default function Routines() {
  const { user } = useAuth();
  const [routines, setRoutines] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [catalog, setCatalog] = useState<Record<string, ExerciseCatalog>>({});
  const [detailExercise, setDetailExercise] = useState<ExerciseDetail | null>(
    null
  );

  useEffect(() => {
    async function load() {
      if (!user?.uid) {
        setLoading(false);
        return;
      }
      try {
        const catSnap = await getDocs(collection(db, "exercisesCatalog"));
        const catMap: Record<string, ExerciseCatalog> = {};
        catSnap.docs.forEach((d) => {
          const data = d.data() as ExerciseCatalog;
          catMap[d.id] = { ...data, id: d.id };
        });
        setCatalog(catMap);
        const snap = await getDocs(
          query(
            collection(db, "users", user.uid, "workoutTemplates"),
            orderBy("createdAt", "desc")
          )
        );
        const list: Template[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as TemplateDoc),
        }));
        setRoutines(list);
      } catch (e) {
        console.error(e);
        setError("No se pudieron cargar las rutinas.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar esta rutina?")) return;
    setDeletingId(id);
    try {
      await deleteDoc(
        doc(db, "users", user?.uid ?? "_", "workoutTemplates", id)
      );
      setRoutines((prev) => prev.filter((r) => r.id !== id));
    } catch (e) {
      console.error(e);
      setError("No se pudo eliminar la rutina.");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-black to-gray-900 text-white">
      <div className="mx-auto max-w-5xl px-4 py-8 pb-20 space-y-6">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative h-10 w-10 overflow-hidden rounded-2xl border border-emerald-400/60 bg-emerald-800/50 shadow-lg shadow-emerald-900/50">
              <Image
                src="/logo1.png"
                alt="Gymioz"
                fill
                sizes="40px"
                className="object-contain"
                priority
              />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-emerald-200">
                Rutinas
              </p>
              <h1 className="text-2xl font-extrabold text-white drop-shadow">
                Tus rutinas
              </h1>
              <p className="text-xs text-emerald-100/90">
                Máximo 3 ({routines.length}/3)
              </p>
            </div>
          </div>
          <Link
            href="/dashboard"
            className="rounded-full border border-emerald-500/50 bg-white/10 px-3 py-2 text-sm font-medium text-white shadow-lg shadow-emerald-900/40 hover:bg-white/20 sm:px-4 sm:py-2"
          >
            ← Volver
          </Link>
        </header>

        {error && (
          <p className="rounded-lg border border-red-400/40 bg-red-900/40 px-3 py-2 text-sm text-red-50">
            {error}
          </p>
        )}

        {routines.length === 0 && (
          <Link
            href="/workouts/new"
            className="block rounded-2xl border border-emerald-700/60 bg-white/90 px-4 py-4 text-center text-emerald-900 shadow-2xl shadow-emerald-900/40 backdrop-blur hover:-translate-y-1 hover:shadow-emerald-800/40 transition"
          >
            + Nueva rutina
          </Link>
        )}

        {loading ? (
          <p className="text-sm text-emerald-100">Cargando...</p>
        ) : routines.length === 0 ? (
          <p className="rounded-lg border border-dashed border-emerald-700/40 bg-white/80 px-3 py-3 text-sm text-emerald-900 shadow">
            Aún no tienes rutinas. Crea la primera.
          </p>
        ) : (
          <div className="grid gap-4">
            {routines.map((r) => (
              <div
                key={r.id}
                className="rounded-3xl border border-emerald-800/50 bg-white/90 p-4 text-emerald-950 shadow-2xl shadow-emerald-900/30 backdrop-blur"
              >
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      {r.name}
                    </h2>
                    {r.description && (
                      <p className="text-sm text-gray-700">{r.description}</p>
                    )}
                    <p className="text-xs text-emerald-700">
                      {r.days?.length ?? 0} día(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Link
                      href={`/workouts/new?templateId=${r.id}`}
                      className="font-semibold text-emerald-700 hover:underline"
                    >
                      Editar
                    </Link>
                    <button
                      onClick={() => handleDelete(r.id)}
                      disabled={deletingId === r.id}
                      className="font-semibold text-red-600 hover:underline disabled:opacity-50"
                    >
                      {deletingId === r.id ? "Borrando..." : "Eliminar"}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {(r.days ?? []).map((d) => (
                    <details
                      key={d.id}
                      className="group rounded-2xl border border-emerald-200 px-3 py-2 bg-white/80"
                    >
                      <summary className="flex cursor-pointer items-center justify-between list-none">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {d.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {d.exercises?.length ?? 0} ejercicios
                          </p>
                        </div>
                      </summary>
                      <div className="mt-2 space-y-1 text-sm text-gray-700">
                        {(d.exercises || []).map((ex, idx) => (
                          <div
                            key={ex.id ?? idx}
                            className="cursor-pointer rounded-md bg-gray-50 px-3 py-2 ring-1 ring-gray-100 transition hover:bg-emerald-50"
                            onClick={() => {
                              const cat =
                                catalog[ex.exerciseId ?? ex.id ?? ""] ?? null;
                              setDetailExercise({
                                name: ex.name,
                                muscleGroup: cat?.muscleGroup,
                                equipment: cat?.equipment,
                                type: cat?.type,
                                notes: cat?.notes,
                                image: cat?.image,
                              });
                            }}
                          >
                            <p className="font-medium text-gray-900">
                              {ex.name}
                            </p>
                            {ex.sets ? (
                              <p className="text-xs text-gray-600">
                                {ex.sets.length} series
                              </p>
                            ) : null}
                          </div>
                        ))}
                      </div>
                      <div className="mt-3">
                        <Link
                          href={`/session/start?templateId=${r.id}&dayId=${d.id}`}
                          className="inline-flex items-center gap-2 rounded-md bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700 hover:bg-emerald-200"
                        >
                          Empezar entrenamiento
                        </Link>
                      </div>
                    </details>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {detailExercise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-10">
          <div className="w-full max-w-3xl rounded-3xl border border-emerald-800/50 bg-emerald-950/90 text-white shadow-2xl shadow-emerald-900/60 backdrop-blur-lg">
            <div className="flex items-center justify-between border-b border-emerald-800/60 px-5 py-4">
              <p className="text-sm font-semibold text-emerald-50">
                Detalle de ejercicio
              </p>
              <button
                onClick={() => setDetailExercise(null)}
                className="text-sm text-emerald-200 hover:text-white"
              >
                Cerrar
              </button>
            </div>
            <div className="p-5 space-y-3">
              <h3 className="text-xl font-semibold text-white">
                {detailExercise.name}
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-sm text-emerald-100">
                <span>{detailExercise.type ?? "—"}</span>
                <span>· {detailExercise.muscleGroup ?? "—"}</span>
                <span>· {detailExercise.equipment ?? "—"}</span>
              </div>
              <div className="rounded-2xl bg-emerald-900/40 p-4 ring-1 ring-emerald-800/60">
                {(() => {
                  const frames =
                    detailExercise.image?.gallery &&
                    detailExercise.image.gallery.length
                      ? detailExercise.image.gallery
                      : detailExercise.image?.local
                      ? [detailExercise.image.local]
                      : [];
                  if (frames.length === 0) {
                    return (
                      <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-emerald-800 text-4xl">
                        🏋️
                      </div>
                    );
                  }
                  return (
                    <div className="flex flex-wrap gap-3">
                      {frames.slice(0, 2).map((src) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={src}
                          src={src}
                          alt={detailExercise.name}
                          className="h-28 w-28 rounded-2xl bg-white object-contain p-2 ring-1 ring-emerald-200"
                        />
                      ))}
                    </div>
                  );
                })()}
              </div>
              <p className="text-sm text-emerald-100">
                {detailExercise.notes?.trim() ||
                  "Consulta los detalles y regresa al listado para seguir editando."}
              </p>
              <div className="mt-2 flex justify-end">
                <button
                  onClick={() => setDetailExercise(null)}
                  className="rounded-full border border-emerald-500/50 bg-white/10 px-4 py-2 text-sm font-medium text-white shadow hover:bg-white/20"
                >
                  Volver
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

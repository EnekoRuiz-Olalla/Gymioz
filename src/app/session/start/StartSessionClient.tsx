"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import Image from "next/image";

type SetRow = {
  id: string;
  reps: string;
  weightKg: string;
  restSec: string;
};
type ExerciseRow = {
  id: string;
  exerciseId: string;
  name: string;
  sets: SetRow[];
};
type Template = {
  id: string;
  name: string;
  description?: string;
  days: { id: string; name: string; exercises: ExerciseRow[] }[];
};
type TemplateDoc = Omit<Template, "id">;
type SessionDoc = {
  templateId?: string;
  templateDayId?: string;
  exercises?: {
    exerciseId?: string;
    sets?: { reps?: number; weightKg?: number; restSec?: number }[];
  }[];
};

const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(16).slice(2);

export default function StartSession() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const templateId = searchParams.get("templateId");
  const dayIdParam = searchParams.get("dayId");

  const [template, setTemplate] = useState<Template | null>(null);
  const [selectedDayId, setSelectedDayId] = useState<string | null>(null);
  const [sessionExercises, setSessionExercises] = useState<ExerciseRow[]>([]);
  const [currentExerciseId, setCurrentExerciseId] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);

  const [restLeft, setRestLeft] = useState(0);
  const [activeRestKey, setActiveRestKey] = useState<string | null>(null);
  const [completedSets, setCompletedSets] = useState<Set<string>>(new Set());

  // Carga plantilla
  useEffect(() => {
    async function load() {
      if (!templateId || !user) {
        setError("Selecciona una rutina desde la pantalla de Rutinas.");
        return;
      }
      setLoading(true);
      setError("");
      try {
        const snap = await getDoc(
          doc(db, "users", user.uid, "workoutTemplates", templateId)
        );
        if (!snap.exists()) {
          setError("No se encontró la rutina seleccionada.");
          return;
        }
        const data = {
          id: snap.id,
          ...(snap.data() as TemplateDoc),
        } as Template;
        setTemplate(data);
        const firstDay = dayIdParam || data.days?.[0]?.id || null;
        setSelectedDayId(firstDay);
        if (firstDay) {
          // Busca última sesión (sin índices compuestos) y toma la primera que coincida
          let lastSession: SessionDoc | null = null;
          const lastSnap = await getDocs(
            query(
              collection(db, "users", user.uid, "workoutSessions"),
              orderBy("createdAt", "desc"),
              limit(20)
            )
          );
          if (!lastSnap.empty) {
            const match = lastSnap.docs
              .map((d) => d.data() as SessionDoc)
              .find(
                (s) =>
                  s.templateId === templateId && s.templateDayId === firstDay
              );
            if (match) lastSession = match;
          }

          const day = data.days.find((d) => d.id === firstDay);
          const exercises = (day?.exercises || []).map((ex) => {
            const lastEx =
              lastSession?.exercises?.find(
                (ls) => ls.exerciseId === ex.exerciseId
              ) || null;
            const sourceSets =
              lastEx?.sets && lastEx.sets.length > 0
                ? lastEx.sets
                : ex.sets || [];
            return {
              ...ex,
              sets: sourceSets.map((s) => ({
                id: uid(),
                reps: String(s.reps ?? 10),
                weightKg: String(s.weightKg ?? 0),
                restSec: String(s.restSec ?? 90),
              })),
            };
          });
          setSessionExercises(exercises);
          setCurrentExerciseId(exercises[0]?.id ?? null);
        }
        setStartTime(Date.now());
      } catch (e) {
        console.error(e);
        setError("Error al cargar la rutina.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [templateId, dayIdParam, user]);

  // Cronómetro de sesión
  useEffect(() => {
    if (!startTime) return;
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [startTime]);

  // Temporizador de descanso
  useEffect(() => {
    if (restLeft <= 0) return;
    const id = setInterval(() => {
      setRestLeft((v) => {
        if (v <= 1) {
          setActiveRestKey(null);
          // Avanzar al siguiente ejercicio
          if (currentExerciseId) {
            const idx = sessionExercises.findIndex(
              (ex) => ex.id === currentExerciseId
            );
            if (idx >= 0 && idx < sessionExercises.length - 1) {
              setCurrentExerciseId(sessionExercises[idx + 1].id);
            }
          }
          clearInterval(id);
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restLeft, currentExerciseId, sessionExercises]);

  // Confirmar al cerrar/recargar si hay sesión en curso
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  const currentDay = useMemo(
    () => template?.days.find((d) => d.id === selectedDayId) || null,
    [template, selectedDayId]
  );

  function updateSet(
    exerciseId: string,
    setId: string,
    field: keyof SetRow,
    value: string
  ) {
    setSessionExercises((prev) =>
      prev.map((ex) =>
        ex.id === exerciseId
          ? {
              ...ex,
              sets: ex.sets.map((s) =>
                s.id === setId ? { ...s, [field]: value } : s
              ),
            }
          : ex
      )
    );
  }

  function startRest(set: SetRow, exerciseId: string) {
    setRestLeft(Number(set.restSec) || 0);
    setActiveRestKey(`${exerciseId}-${set.id}`);
    setCurrentExerciseId(exerciseId);
    setCompletedSets((prev) => {
      const next = new Set(prev);
      next.add(set.id);
      return next;
    });
  }

  async function handleFinish() {
    if (!user) {
      setError("Debes iniciar sesión.");
      return;
    }
    if (!template || !currentDay) {
      setError("Selecciona una rutina y un día.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const durationSec =
        startTime !== null
          ? Math.max(0, Math.floor((Date.now() - startTime) / 1000))
          : 0;

      await addDoc(collection(db, "users", user.uid, "workoutSessions"), {
        ownerUid: user.uid,
        templateId: template.id,
        templateDayId: currentDay.id,
        templateName: template.name,
        dayName: currentDay.name,
        date: serverTimestamp(),
        durationSec,
        exercises: sessionExercises.map((ex) => ({
          exerciseId: ex.exerciseId,
          name: ex.name,
          sets: ex.sets.map((s) => ({
            reps: Number(s.reps) || 0,
            weightKg: Number(s.weightKg) || 0,
            restSec: Number(s.restSec) || 0,
          })),
        })),
        createdAt: serverTimestamp(),
      });

      router.push("/workouts");
    } catch (e) {
      console.error(e);
      setError("No se pudo guardar la sesión.");
    } finally {
      setLoading(false);
    }
  }

  const sessionTime = `${String(Math.floor(elapsed / 60)).padStart(
    2,
    "0"
  )}:${String(elapsed % 60).padStart(2, "0")}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-black to-gray-900 text-white">
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 pb-24">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative h-10 w-10 overflow-hidden rounded-2xl border border-emerald-400/60 bg-emerald-800/50 shadow-lg shadow-emerald-900/50">
              <Image
                src="/icon-192.png"
                alt="Gymioz"
                fill
                sizes="40px"
                className="object-contain"
                priority
              />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-emerald-200">
                Sesión
              </p>
              <h1 className="text-2xl font-extrabold text-white drop-shadow">
                Entrenamiento
              </h1>
              <p className="text-xs text-emerald-100/90">
                Registra tus series y descansos.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              if (confirm("¿Finalizar el entrenamiento y volver al inicio?")) {
                router.push("/dashboard");
              }
            }}
            className="rounded-full border border-emerald-500/50 bg-white/10 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-emerald-900/40 hover:bg-white/20"
          >
            ← Volver
          </button>
        </header>

        {error && (
          <p className="rounded-lg border border-red-500/50 bg-red-900/50 px-3 py-2 text-sm text-red-50">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between rounded-3xl border border-emerald-800/60 bg-white/90 px-4 py-3 text-emerald-950 shadow-2xl shadow-emerald-900/30 backdrop-blur">
          <div>
            <p className="text-sm text-emerald-700">
              {template?.name ?? "Rutina"}
            </p>
            <p className="text-sm font-semibold text-emerald-900">
              {currentDay?.name ?? "Selecciona un día"}
            </p>
          </div>
          <div className="rounded-lg bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-700">
            ⏱️ {sessionTime}
          </div>
        </div>

        {loading && <p className="text-sm text-emerald-100">Cargando...</p>}

        <div className="space-y-4">
          {sessionExercises.map((ex) => {
            const isExerciseDone = ex.sets.every((s) =>
              completedSets.has(s.id)
            );
            return (
              <div
                key={ex.id}
                className={`rounded-3xl border bg-white/90 p-4 text-emerald-950 shadow-2xl shadow-emerald-900/30 backdrop-blur ${
                  currentExerciseId === ex.id
                    ? "border-emerald-400/70"
                    : isExerciseDone
                    ? "border-emerald-200 bg-emerald-50/80"
                    : "border-emerald-100"
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.1em] text-emerald-700">
                      Ejercicio
                    </p>
                    <h3 className="text-lg font-semibold text-emerald-950">
                      {ex.name}
                    </h3>
                  </div>
                </div>

                <div className="space-y-2">
                  {ex.sets.map((s, idx) => {
                    const isResting = activeRestKey === `${ex.id}-${s.id}`;
                    const isDone = completedSets.has(s.id);
                    return (
                      <div
                        key={s.id}
                        className={`flex flex-wrap items-center gap-2 rounded-xl p-3 ring-1 ${
                          isResting || isDone
                            ? "bg-emerald-50 ring-emerald-200"
                            : "bg-gray-50 ring-emerald-100"
                        }`}
                      >
                        <span className="w-16 text-sm font-semibold text-emerald-900">
                          Serie {idx + 1}
                        </span>
                        <label className="flex items-center gap-1 text-sm text-emerald-900">
                          Reps
                          <input
                            type="number"
                            min={0}
                            className="w-16 rounded border border-emerald-200 bg-white px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                            value={s.reps}
                            onChange={(e) =>
                              updateSet(ex.id, s.id, "reps", e.target.value)
                            }
                          />
                        </label>
                        <label className="flex items-center gap-1 text-sm text-emerald-900">
                          Peso (kg)
                          <input
                            type="number"
                            min={0}
                            className="w-20 rounded border border-emerald-200 bg-white px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                            value={s.weightKg}
                            onChange={(e) =>
                              updateSet(ex.id, s.id, "weightKg", e.target.value)
                            }
                          />
                        </label>
                        <label className="flex items-center gap-1 text-sm text-emerald-900">
                          Descanso (s)
                          <input
                            type="number"
                            min={0}
                            className="w-20 rounded border border-emerald-200 bg-white px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                            value={s.restSec}
                            onChange={(e) =>
                              updateSet(ex.id, s.id, "restSec", e.target.value)
                            }
                          />
                        </label>
                        <button
                          onClick={() => startRest(s, ex.id)}
                          className="rounded-md bg-emerald-600 px-3 py-1 text-sm font-semibold text-white shadow hover:bg-emerald-500"
                          type="button"
                        >
                          Iniciar descanso
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end rounded-3xl border border-emerald-800/50 bg-white/90 px-4 py-3 text-emerald-950 shadow-2xl shadow-emerald-900/30 backdrop-blur">
          <button
            onClick={handleFinish}
            disabled={loading || !sessionExercises.length}
            className="rounded-lg bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 py-2 text-white font-semibold shadow-lg shadow-emerald-900/40 hover:from-emerald-500 hover:to-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            type="button"
          >
            {loading ? "Guardando..." : "Finalizar sesión"}
          </button>
        </div>
      </div>

      {restLeft > 0 && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 px-6">
          <div className="w-full max-w-[340px] rounded-3xl border border-emerald-700/60 bg-emerald-950/85 p-6 text-center text-white shadow-2xl shadow-emerald-900/60 backdrop-blur">
            <p className="text-sm text-emerald-200">Descanso</p>
            <p className="mt-1 text-5xl font-bold text-emerald-300">
              {restLeft}s
            </p>
            <p className="mt-2 text-sm text-emerald-100/80">
              Al terminar, pasaremos al siguiente ejercicio.
            </p>
            <button
              onClick={() => setRestLeft(0)}
              className="mt-4 w-full rounded-lg bg-emerald-500 px-4 py-2 text-white font-semibold shadow hover:bg-emerald-400"
              type="button"
            >
              Saltar descanso
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

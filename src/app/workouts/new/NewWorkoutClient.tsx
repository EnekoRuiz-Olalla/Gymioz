"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";

type SetRow = { id: string; reps: string; weightKg: string; restSec: string };

type DayExercise = {
  id: string;
  exerciseId: string;
  name: string;
  imageUrl?: string;
  description?: string;
  sets: SetRow[];
};

type DayBlock = { id: string; name: string; exercises: DayExercise[] };

type CatalogExercise = {
  id: string;
  name: string;
  muscleGroup?: string;
  equipment?: string;
  type?: string;
  description?: string;
  notes?: string;
  image?: {
    local?: string;
    gallery?: string[];
    sourceUrl?: string;
    author?: string;
    credit?: string;
    license?: string;
    licenseUrl?: string;
  };
};
type TemplateDoc = {
  name?: string;
  description?: string;
  days?: {
    id?: string;
    name?: string;
    exercises?: {
      id?: string;
      exerciseId?: string;
      name?: string;
      imageUrl?: string;
      description?: string;
      sets?: { reps?: number; weightKg?: number; restSec?: number }[];
    }[];
  }[];
};

const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(16).slice(2);

export default function NewWorkoutClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const templateId = searchParams.get("templateId");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [days, setDays] = useState<DayBlock[]>([
    { id: uid(), name: "Día 1", exercises: [] },
  ]);
  const [exercises, setExercises] = useState<CatalogExercise[]>([]);
  const [search, setSearch] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerDayId, setPickerDayId] = useState<string | null>(null);
  const [detailExercise, setDetailExercise] = useState<CatalogExercise | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isEditing = Boolean(templateId);

  // Catálogo
  useEffect(() => {
    async function load() {
      try {
        const snap = await getDocs(collection(db, "exercisesCatalog"));
        const list: CatalogExercise[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as object),
        })) as CatalogExercise[];
        setExercises(list);
      } catch (e) {
        console.error(e);
        setError("No se pudo cargar el catálogo de ejercicios.");
      }
    }
    load();
  }, []);

  // Carga rutina existente si estamos editando
  useEffect(() => {
    async function loadTemplate() {
      if (!templateId || !user) return;
      setLoading(true);
      try {
        const snap = await getDoc(
          doc(db, "users", user.uid, "workoutTemplates", templateId)
        );
        if (!snap.exists()) {
          setError("No se encontró la rutina a editar.");
          return;
        }
        const data = snap.data() as TemplateDoc;
        setName(data.name ?? "");
        setDescription(data.description ?? "");
        const mapped: DayBlock[] = (data.days || []).map((d) => ({
          id: d.id || uid(),
          name: d.name || "Día",
          exercises: (d.exercises || []).map((ex) => ({
            id: ex.id || uid(),
            exerciseId: ex.exerciseId || "",
            name: ex.name || "Ejercicio",
            imageUrl: ex.imageUrl ?? "",
            description: ex.description ?? "",
            sets: (ex.sets || []).map((s) => ({
              id: uid(),
              reps: String(s.reps ?? 0),
              weightKg: String(s.weightKg ?? 0),
              restSec: String(s.restSec ?? 0),
            })),
          })),
        }));
        setDays(
          mapped.length ? mapped : [{ id: uid(), name: "Día 1", exercises: [] }]
        );
      } catch (e) {
        console.error(e);
        setError("No se pudo cargar la rutina.");
      } finally {
        setLoading(false);
      }
    }
    loadTemplate();
  }, [templateId, user]);

  const filteredExercises = useMemo(() => {
    const term = search.toLowerCase();
    if (!term) return exercises;
    return exercises.filter((e) => {
      const haystack = `${e.name} ${e.muscleGroup ?? ""} ${e.equipment ?? ""} ${
        e.type ?? ""
      }`.toLowerCase();
      return haystack.includes(term);
    });
  }, [exercises, search]);

  function addDay() {
    setDays((prev) => [
      ...prev,
      { id: uid(), name: `Día ${prev.length + 1}`, exercises: [] },
    ]);
  }

  function updateDayName(dayId: string, value: string) {
    setDays((prev) =>
      prev.map((d) => (d.id === dayId ? { ...d, name: value } : d))
    );
  }

  function removeDay(dayId: string) {
    setDays((prev) => prev.filter((d) => d.id !== dayId));
  }

  function addExerciseToDay(dayId: string, ex: CatalogExercise) {
    setDays((prev) =>
      prev.map((d) =>
        d.id === dayId
          ? {
              ...d,
              exercises: [
                ...d.exercises,
                {
                  id: uid(),
                  exerciseId: ex.id,
                  name: ex.name,
                  imageUrl:
                    ex.equipment === "peso corporal"
                      ? "https://via.placeholder.com/80?text=BW"
                      : "https://via.placeholder.com/80?text=Gym",
                  description: ex.type
                    ? `${ex.type} · ${ex.muscleGroup ?? ""}`
                    : "",
                  sets: Array.from({ length: 3 }, () => ({
                    id: uid(),
                    reps: "10",
                    weightKg: "0",
                    restSec: "90",
                  })),
                },
              ],
            }
          : d
      )
    );
    setPickerOpen(false);
    setPickerDayId(null);
  }

  function removeExercise(dayId: string, exerciseId: string) {
    setDays((prev) =>
      prev.map((d) =>
        d.id === dayId
          ? {
              ...d,
              exercises: d.exercises.filter((ex) => ex.id !== exerciseId),
            }
          : d
      )
    );
  }

  function updateSet(
    dayId: string,
    exerciseId: string,
    setId: string,
    field: keyof SetRow,
    value: string
  ) {
    setDays((prev) =>
      prev.map((d) => {
        if (d.id !== dayId) return d;
        return {
          ...d,
          exercises: d.exercises.map((ex) => {
            if (ex.id !== exerciseId) return ex;
            return {
              ...ex,
              sets: ex.sets.map((s) =>
                s.id === setId ? { ...s, [field]: value } : s
              ),
            };
          }),
        };
      })
    );
  }

  function addSet(dayId: string, exerciseId: string) {
    setDays((prev) =>
      prev.map((d) => {
        if (d.id !== dayId) return d;
        return {
          ...d,
          exercises: d.exercises.map((ex) =>
            ex.id === exerciseId
              ? {
                  ...ex,
                  sets: [
                    ...ex.sets,
                    {
                      id: uid(),
                      reps: "8",
                      weightKg: "0",
                      restSec: "90",
                    },
                  ],
                }
              : ex
          ),
        };
      })
    );
  }

  function removeSet(dayId: string, exerciseId: string, setId: string) {
    setDays((prev) =>
      prev.map((d) => {
        if (d.id !== dayId) return d;
        return {
          ...d,
          exercises: d.exercises.map((ex) =>
            ex.id === exerciseId
              ? { ...ex, sets: ex.sets.filter((s) => s.id !== setId) }
              : ex
          ),
        };
      })
    );
  }

  async function handleSave() {
    if (!user) {
      setError("Debes iniciar sesión.");
      return;
    }
    if (!name.trim()) {
      setError("Ponle un nombre a la rutina.");
      return;
    }
    if (days.length > 7) {
      setError("Máximo 7 días por rutina.");
      return;
    }
    if (days.some((d) => d.exercises.length > 20)) {
      setError("Máximo 20 ejercicios por día.");
      return;
    }
    if (!days.length || !days.some((d) => d.exercises.length > 0)) {
      setError("Añade al menos un día con ejercicios.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const userTemplatesCol = collection(
        db,
        "users",
        user.uid,
        "workoutTemplates"
      );
      if (!isEditing) {
        // Enforce limit 3 solo al crear
        const countSnap = await getDocs(query(userTemplatesCol, limit(4)));
        if (countSnap.size >= 3) {
          setError("Ya tienes 3 rutinas. Borra alguna para crear otra.");
          setLoading(false);
          return;
        }
      }

      const payload = {
        ownerUid: user.uid,
        name: name.trim(),
        description: description.trim(),
        days: days.map((d) => ({
          id: d.id,
          name: d.name.trim() || "Día",
          exercises: d.exercises.map((ex) => ({
            id: ex.id,
            exerciseId: ex.exerciseId,
            name: ex.name,
            imageUrl: ex.imageUrl ?? "",
            description: ex.description ?? "",
            sets: ex.sets.map((s) => ({
              reps: Number(s.reps) || 0,
              weightKg: Number(s.weightKg) || 0,
              restSec: Number(s.restSec) || 0,
            })),
          })),
        })),
        updatedAt: serverTimestamp(),
      };

      if (isEditing && templateId) {
        await setDoc(
          doc(db, "users", user.uid, "workoutTemplates", templateId),
          { ...payload, createdAt: serverTimestamp() },
          { merge: true }
        );
      } else {
        await addDoc(userTemplatesCol, {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }

      router.push("/routines");
    } catch (e) {
      console.error(e);
      setError("No se pudo guardar la rutina.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-black to-gray-900 text-white">
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 pb-20">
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
                {isEditing ? "Editar rutina" : "Crear rutina"}
              </h1>
              <p className="text-xs text-emerald-100/90">
                Define días, ejercicios y series.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard"
            className="rounded-full border border-emerald-500/50 bg-white/10 px-3 py-2 text-sm font-medium text-white shadow-lg shadow-emerald-900/40 hover:bg-white/20"
          >
            ← Volver
          </Link>
        </header>

        <div className="space-y-4">
          {error && (
            <p className="rounded-lg border border-red-500/50 bg-red-900/50 px-3 py-2 text-sm text-red-50">
              {error}
            </p>
          )}

          <div className="rounded-3xl border border-emerald-800/50 bg-white/90 p-4 text-emerald-950 shadow-2xl shadow-emerald-900/30 backdrop-blur">
            <label className="mb-2 block text-sm font-medium text-emerald-900">
              Nombre de la rutina
            </label>
            <input
              className="w-full rounded-xl border border-emerald-200 px-3 py-3 text-gray-900 placeholder:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="Ej: Push/Pull/Legs"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <label className="mb-2 mt-4 block text-sm font-medium text-emerald-900">
              Descripción (opcional)
            </label>
            <textarea
              className="w-full rounded-xl border border-emerald-200 px-3 py-3 text-gray-900 placeholder:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="Ej: Rutina push/pull/legs para 4 días, enfocada en progresión de fuerza."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={400}
            />
          </div>

          {days.map((day) => (
            <div
              key={day.id}
              className="rounded-3xl border border-emerald-800/50 bg-white/90 p-4 text-emerald-950 shadow-2xl shadow-emerald-900/30 backdrop-blur"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <label className="sr-only">Nombre del día</label>
                <input
                  aria-label="Nombre del día"
                  className="flex-1 rounded-xl border border-emerald-200 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={day.name}
                  onChange={(e) => updateDayName(day.id, e.target.value)}
                />
                {days.length > 1 && (
                  <button
                    onClick={() => removeDay(day.id)}
                    className="rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                    type="button"
                  >
                    Eliminar
                  </button>
                )}
              </div>

              <div className="mb-3">
                <button
                  type="button"
                  onClick={() => {
                    setPickerDayId(day.id);
                    setPickerOpen(true);
                    setDetailExercise(null);
                  }}
                  className="w-full rounded-xl border border-dashed border-emerald-300 px-4 py-3 text-center text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  + Añadir ejercicio
                </button>
              </div>

              <div className="space-y-3">
                {day.exercises.map((ex, i) => (
                  <div
                    key={ex.id}
                    className="rounded-2xl border border-emerald-100 bg-white p-3 shadow-sm"
                  >
                    <div className="mb-2 flex items-start justify-between">
                      <div>
                        <p className="text-sm text-emerald-700">
                          Ejercicio {i + 1}
                        </p>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {ex.name}
                        </h3>
                        {ex.description && (
                          <p className="text-sm text-gray-600">
                            {ex.description}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => removeExercise(day.id, ex.id)}
                        className="text-sm font-semibold text-red-600 hover:underline"
                        type="button"
                      >
                        Quitar
                      </button>
                    </div>

                    <div className="space-y-3">
                      {ex.sets.map((s, idxSet) => (
                        <div
                          key={s.id}
                          className="rounded-xl bg-gray-50 p-3 ring-1 ring-emerald-100"
                        >
                          <div className="mb-2 text-sm font-semibold text-emerald-900">
                            Serie {idxSet + 1}
                          </div>
                          <div className="mb-2 flex flex-wrap gap-3">
                            <label className="flex items-center gap-2 text-sm text-gray-700">
                              Reps
                              <input
                                type="number"
                                min={0}
                                className="w-16 rounded border border-emerald-200 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                value={s.reps}
                                onChange={(e) =>
                                  updateSet(
                                    day.id,
                                    ex.id,
                                    s.id,
                                    "reps",
                                    e.target.value
                                  )
                                }
                              />
                            </label>
                            <label className="flex items-center gap-2 text-sm text-gray-700">
                              Peso (kg)
                              <input
                                type="number"
                                min={0}
                                className="w-20 rounded border border-emerald-200 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                value={s.weightKg}
                                onChange={(e) =>
                                  updateSet(
                                    day.id,
                                    ex.id,
                                    s.id,
                                    "weightKg",
                                    e.target.value
                                  )
                                }
                              />
                            </label>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <label className="flex items-center gap-2 text-sm text-gray-700">
                              Descanso (s)
                              <input
                                type="number"
                                min={0}
                                className="w-20 rounded border border-emerald-200 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                value={s.restSec}
                                onChange={(e) =>
                                  updateSet(
                                    day.id,
                                    ex.id,
                                    s.id,
                                    "restSec",
                                    e.target.value
                                  )
                                }
                              />
                            </label>
                            {ex.sets.length > 1 && (
                              <button
                                onClick={() => removeSet(day.id, ex.id, s.id)}
                                className="text-xs font-semibold text-red-600 hover:underline"
                                type="button"
                              >
                                Eliminar
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={() => addSet(day.id, ex.id)}
                        className="text-sm font-semibold text-emerald-700 hover:underline"
                        type="button"
                      >
                        + Añadir serie
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="flex gap-3">
            <button
              onClick={addDay}
              type="button"
              className="flex-1 rounded-xl border border-dashed border-emerald-300 px-4 py-3 text-center text-sm font-semibold text-emerald-200 hover:bg-white/5"
            >
              + Añadir día
            </button>
          </div>

          <button
            onClick={handleSave}
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 py-3 text-center text-white font-semibold shadow-xl shadow-emerald-900/40 transition hover:from-emerald-500 hover:to-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            type="button"
          >
            {loading
              ? "Guardando..."
              : isEditing
              ? "Actualizar rutina"
              : "Guardar rutina"}
          </button>
        </div>
      </div>

      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-3 py-6">
          <div className="max-h-[86vh] w-full max-w-[620px] overflow-hidden rounded-3xl border border-emerald-700/50 bg-emerald-950/80 text-white shadow-2xl shadow-emerald-900/60 backdrop-blur">
            <div className="flex items-center justify-between border-b border-emerald-800/50 px-5 py-4">
              <p className="text-sm font-semibold text-emerald-50">
                {detailExercise ? "Detalle de ejercicio" : "Añadir ejercicio"}
              </p>
              <button
                onClick={() => {
                  setPickerOpen(false);
                  setDetailExercise(null);
                }}
                className="text-sm text-emerald-200 hover:text-white"
              >
                Cerrar
              </button>
            </div>

            {!detailExercise ? (
              <div className="p-5">
                <label className="sr-only" htmlFor="search-exercise">
                  Buscar ejercicio
                </label>
                <input
                  id="search-exercise"
                  className="w-full rounded-xl border border-emerald-700/60 bg-emerald-900/60 px-3 py-2 text-sm text-white placeholder:text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  placeholder="Buscar (nombre, músculo, equipo)"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <div className="mt-3 max-h-[55vh] space-y-2 overflow-y-auto pr-1">
                  {filteredExercises.length === 0 ? (
                    <p className="p-3 text-sm text-emerald-100/80">
                      Sin resultados
                    </p>
                  ) : (
                    filteredExercises.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between rounded-xl border border-emerald-800/60 bg-white/5 px-3 py-2 text-left text-sm text-white hover:border-emerald-500 hover:bg-emerald-900/50"
                        onClick={() => setDetailExercise(ex)}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">
                            {ex.name}
                          </p>
                          <p className="text-xs text-emerald-200">
                            {ex.type ?? "—"} · {ex.muscleGroup ?? "—"} ·{" "}
                            {ex.equipment ?? "—"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            if (pickerDayId) {
                              addExerciseToDay(pickerDayId, ex);
                            }
                          }}
                          className="rounded-full bg-emerald-500 px-3 py-2 text-white shadow hover:bg-emerald-400"
                        >
                          +
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="p-5">
                <p className="text-lg font-semibold text-white">
                  {detailExercise.name}
                </p>
                <div className="my-4 flex items-center justify-center gap-3 rounded-2xl bg-emerald-900/40 p-4 ring-1 ring-emerald-800/60">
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
                      <div className="flex gap-3">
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
                  {detailExercise.type ?? "—"} ·{" "}
                  {detailExercise.muscleGroup ?? "—"} ·{" "}
                  {detailExercise.equipment ?? "—"}
                </p>

                <p className="mt-2 text-sm text-emerald-50">
                  {detailExercise.notes?.trim() ||
                    detailExercise.description ||
                    "Ejercicio del catálogo. Añádelo para editar series, peso y descanso."}
                </p>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailExercise(null)}
                    className="flex-1 rounded-xl border border-emerald-700/60 bg-white/5 px-4 py-2 text-sm font-medium text-white hover:bg-white/10"
                  >
                    Volver al listado
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (pickerDayId)
                        addExerciseToDay(pickerDayId, detailExercise);
                    }}
                    className="flex-1 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-400"
                  >
                    Añadir a la rutina
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

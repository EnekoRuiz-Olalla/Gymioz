"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

type Session = {
  id: string;
  templateName?: string;
  dayName?: string;
  durationSec?: number;
  date?: { seconds: number; nanoseconds: number };
  exercises?: {
    exerciseId?: string;
    name?: string;
    sets?: { reps?: number; weightKg?: number; restSec?: number }[];
  }[];
};
type SessionDoc = Omit<Session, "id">;

type ChartPoint = { x: string; y: number };

export default function Workouts() {
  const router = useRouter();
  const { user } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [showCompare, setShowCompare] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<string>("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Cache ejercicios únicos con ids
  const exercisesList = useMemo(() => {
    const map = new Map<string, string>();
    sessions.forEach((s) => {
      (s.exercises ?? []).forEach((ex) => {
        if (ex.exerciseId) map.set(ex.exerciseId, ex.name ?? ex.exerciseId);
      });
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [sessions]);

  useEffect(() => {
    async function load() {
      if (!user?.uid) {
        setLoading(false);
        return;
      }
      try {
        const snap = await getDocs(
          query(
            collection(db, "users", user.uid, "workoutSessions"),
            orderBy("date", "desc")
          )
        );
        const list: Session[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as SessionDoc),
        }));
        setSessions(list);
      } catch (e) {
        console.error(e);
        setError("No se pudo cargar el historial.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  function formatDate(ts?: { seconds: number; nanoseconds: number }) {
    if (!ts) return "—";
    const d = new Date(ts.seconds * 1000);
    return (
      d.toLocaleDateString() +
      " " +
      d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
  }

  function formatDuration(sec?: number) {
    if (!sec && sec !== 0) return "—";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${s}s`;
  }

  async function handleDelete(id: string) {
    if (!user) return;
    if (!confirm("¿Eliminar este entrenamiento del historial?")) return;
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, "users", user.uid, "workoutSessions", id));
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } catch (e) {
      console.error(e);
      setError("No se pudo eliminar el entrenamiento.");
    } finally {
      setDeletingId("");
    }
  }

  // Dataset para gráfico: peso máximo por sesión para el ejercicio seleccionado
  const chartData = useMemo(() => {
    if (!selectedExercise) return null;
    const points: ChartPoint[] = [];
    sessions.forEach((s) => {
      const ex = s.exercises?.find((e) => e.exerciseId === selectedExercise);
      if (!ex) return;
      const maxWeight = Math.max(
        ...(ex.sets || []).map((st) => Number(st.weightKg) || 0)
      );
      points.push({
        x: formatDateShort(s.date),
        y: maxWeight,
      });
    });
    // ya vienen ordenadas desc; invertimos para ver cronológico
    points.reverse();
    return {
      labels: points.map((p) => p.x),
      datasets: [
        {
          label: "Peso (kg)",
          data: points.map((p) => p.y),
          borderColor: "rgba(16, 185, 129, 1)",
          backgroundColor: "rgba(16, 185, 129, 0.2)",
          tension: 0.3,
          pointRadius: 4,
        },
      ],
    };
  }, [selectedExercise, sessions]);

  function formatDateShort(ts?: { seconds: number; nanoseconds: number }) {
    if (!ts) return "";
    const d = new Date(ts.seconds * 1000);
    return (
      d.toLocaleDateString(undefined, { day: "2-digit", month: "2-digit" }) +
      " " +
      d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-black to-gray-900 text-white">
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 pb-24">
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
                Historial
              </p>
              <h1 className="text-xl font-extrabold text-white drop-shadow sm:text-2xl">
                Mis entrenamientos
              </h1>
              <p className="text-xs text-emerald-100/90">
                Revisa sesiones, tiempos y progreso.
              </p>
            </div>
          </div>
          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-full border border-emerald-500/50 bg-white/10 px-3 py-2 text-sm font-medium text-white shadow-lg shadow-emerald-900/40 hover:bg-white/20 sm:px-4 sm:py-2"
          >
            ← Volver
          </button>
        </header>

        {error && (
          <p className="rounded-lg border border-red-500/50 bg-red-900/50 px-3 py-2 text-sm text-red-50">
            {error}
          </p>
        )}

        {sessions.length > 0 && (
          <div className="rounded-3xl border border-emerald-800/50 bg-white/90 p-4 text-emerald-950 shadow-2xl shadow-emerald-900/30 backdrop-blur">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-emerald-700">Progreso</p>
                <h3 className="text-lg font-semibold text-emerald-950">
                  Comparar entrenamientos
                </h3>
              </div>
              <button
                onClick={() => setShowCompare((v) => !v)}
                className="text-sm font-semibold text-emerald-700 hover:underline"
                type="button"
              >
                {showCompare ? "Ocultar" : "Ver gráficas"}
              </button>
            </div>
            {showCompare && (
              <div className="mt-3 space-y-3">
                <label className="text-sm text-emerald-900">
                  Ejercicio
                  <select
                    className="mt-1 w-full rounded-xl border border-emerald-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    value={selectedExercise}
                    onChange={(e) => setSelectedExercise(e.target.value)}
                  >
                    <option value="">Selecciona un ejercicio</option>
                    {exercisesList.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name}
                      </option>
                    ))}
                  </select>
                </label>
                {selectedExercise &&
                chartData &&
                chartData.labels.length > 0 ? (
                  <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-100">
                    <Line
                      data={chartData}
                      options={{
                        responsive: true,
                        plugins: {
                          legend: { display: false },
                          tooltip: {
                            callbacks: {
                              label: (ctx) => ` ${ctx.parsed.y} kg`,
                            },
                          },
                        },
                        scales: {
                          y: {
                            beginAtZero: true,
                            title: { display: true, text: "Peso (kg)" },
                          },
                        },
                      }}
                    />
                  </div>
                ) : (
                  <p className="text-sm text-emerald-800">
                    Selecciona un ejercicio para ver la evolución de peso.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-emerald-100">Cargando...</p>
        ) : sessions.length === 0 ? (
          <p className="rounded-lg border border-dashed border-emerald-700/50 bg-white/80 px-3 py-3 text-sm text-emerald-900 shadow-emerald-900/20">
            Aún no has registrado entrenamientos.
          </p>
        ) : (
          <div className="space-y-4">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="rounded-3xl border border-emerald-800/50 bg-white/90 p-4 text-emerald-950 shadow-2xl shadow-emerald-900/30 backdrop-blur"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-emerald-700">
                      {s.templateName ?? "Entrenamiento"}
                    </p>
                    <h3 className="text-lg font-semibold text-emerald-950">
                      {s.dayName ?? "Día"}
                    </h3>
                    <p className="text-xs text-emerald-700/80">
                      {formatDate(s.date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700">
                      {formatDuration(s.durationSec)}
                    </div>
                    <button
                      onClick={() => handleDelete(s.id)}
                      disabled={deletingId === s.id}
                      className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-60"
                      type="button"
                    >
                      {deletingId === s.id ? "Borrando..." : "Eliminar"}
                    </button>
                  </div>
                </div>

                <div className="mt-2">
                  <button
                    onClick={() =>
                      setExpandedId(expandedId === s.id ? null : s.id)
                    }
                    className="text-sm font-semibold text-emerald-700 hover:underline"
                    type="button"
                  >
                    {expandedId === s.id ? "Ocultar detalles" : "Ver detalles"}
                  </button>
                </div>

                {expandedId === s.id && (
                  <div className="mt-3 space-y-2 rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-100">
                    {s.exercises && s.exercises.length > 0 ? (
                      s.exercises.map((ex, idx) => (
                        <div
                          key={`${ex.exerciseId ?? idx}`}
                          className="rounded-lg border border-emerald-100 bg-white px-3 py-2"
                        >
                          <p className="text-sm font-semibold text-emerald-900">
                            {ex.name ?? "Ejercicio"}
                          </p>
                          <div className="mt-1 space-y-1 text-xs text-emerald-800">
                            {(ex.sets ?? []).map((set, i) => (
                              <div key={i} className="flex items-center gap-2">
                                <span className="font-medium">
                                  Serie {i + 1}:
                                </span>
                                <span>{set.reps ?? 0} reps</span>
                                <span>· {set.weightKg ?? 0} kg</span>
                                {set.restSec != null && (
                                  <span>· {set.restSec}s</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-emerald-800">
                        Sin ejercicios registrados en esta sesión.
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

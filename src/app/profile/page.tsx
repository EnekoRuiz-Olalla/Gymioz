"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useAuth } from "@/components/AuthProvider";
import { signOut, updateProfile } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";

export default function Profile() {
  const { user } = useAuth();
  const router = useRouter();
  type UserDoc = {
    weightKg?: number | null;
    heightCm?: number | null;
    photoURL?: string | null;
  };
  const [photo, setPhoto] = useState("");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [editingMetrics, setEditingMetrics] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Cargar datos del usuario (peso/altura)
  useEffect(() => {
    if (!user) return;
    setPhoto(user.photoURL ?? "");
    const load = async () => {
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) {
          const data = snap.data() as UserDoc;
          setWeight(data.weightKg != null ? String(data.weightKg) : "");
          setHeight(data.heightCm != null ? String(data.heightCm) : "");
        }
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, [user]);

  async function handleSave() {
    if (!user) return;
    setSaving(true);
    setError("");
    try {
      if (photo !== user.photoURL) {
        await updateProfile(auth.currentUser!, { photoURL: photo });
      }
      await setDoc(
        doc(db, "users", user.uid),
        {
          weightKg: weight ? Number(weight) : null,
          heightCm: height ? Number(height) : null,
          photoURL: photo || null,
        },
        { merge: true }
      );
    } catch (e) {
      console.error(e);
      setError("No se pudo guardar el perfil.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    router.push("/signin");
  }

  function triggerFile() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setPhoto(result);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-black to-gray-900 text-white">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <header className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-12 overflow-hidden rounded-2xl border border-emerald-400/60 bg-emerald-800/50 shadow-lg shadow-emerald-900/50">
              <Image
                src="/logo1.png"
                alt="Gymioz"
                fill
                sizes="48px"
                className="object-contain"
                priority
              />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-emerald-200">
                Perfil
              </p>
              <h1 className="text-xl font-extrabold text-white sm:text-2xl">
                Gymioz
              </h1>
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
          <p className="mb-3 rounded-lg border border-red-400/40 bg-red-900/40 px-3 py-2 text-sm text-red-50">
            {error}
          </p>
        )}

        <div className="rounded-3xl border border-emerald-800/60 bg-white/90 p-6 text-emerald-950 shadow-2xl shadow-emerald-900/40 backdrop-blur-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-2xl">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo}
                      alt="Avatar"
                      className="h-16 w-16 object-cover"
                    />
                  ) : (
                    <span>👤</span>
                  )}
                </div>
                <button
                  onClick={triggerFile}
                  className="absolute -right-2 -bottom-2 rounded-full bg-white p-1 text-xs shadow ring-1 ring-gray-200 hover:bg-gray-50"
                  type="button"
                  aria-label="Cambiar foto"
                >
                  ✏️
                </button>
                <label className="hidden" htmlFor="avatar-upload">
                  Subir foto de perfil
                </label>
                <input
                  id="avatar-upload"
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                  aria-label="Subir foto de perfil"
                />
              </div>
              <div>
                <p className="text-lg font-semibold text-gray-900">
                  {user?.displayName ?? "Sin nombre"}
                </p>
                <p className="text-sm text-gray-600">
                  {user?.email ?? "Sin email"}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 text-xs text-gray-700">
            <span className="rounded-full bg-emerald-50 px-2 py-1 ring-1 ring-emerald-100">
              Peso: {weight || "—"} kg
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-1 ring-1 ring-emerald-100">
              Altura: {height || "—"} cm
            </span>
            <button
              type="button"
              onClick={() => setEditingMetrics((v) => !v)}
              className="text-emerald-700 underline"
            >
              {editingMetrics ? "Cerrar" : "Editar"}
            </button>
          </div>

          {editingMetrics && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Peso (kg)
                </label>
                <input
                  type="number"
                  min={0}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Ej: 72"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Altura (cm)
                </label>
                <input
                  type="number"
                  min={0}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Ej: 175"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:gap-4">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 rounded-lg bg-emerald-600 px-4 py-3 text-center text-white font-semibold shadow-lg shadow-emerald-900/40 transition hover:bg-emerald-700 disabled:opacity-60"
              type="button"
            >
              {saving ? "Guardando..." : "Guardar cambios"}
            </button>
            <button
              onClick={handleSignOut}
              className="flex-1 rounded-lg bg-red-50 px-4 py-3 text-center font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-100"
              type="button"
            >
              ⎋ Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

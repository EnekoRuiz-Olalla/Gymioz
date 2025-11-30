import fs from "fs";
import path from "path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

// Usa Admin SDK para escribir sin depender de reglas/usuario. Toma la clave
// de GOOGLE_APPLICATION_CREDENTIALS o service-account.json en la raíz.
const credsPath =
  process.env.GOOGLE_APPLICATION_CREDENTIALS ||
  path.join(process.cwd(), "service-account.json");

if (!fs.existsSync(credsPath)) {
  throw new Error(
    `No se encontró la clave de servicio en ${credsPath}. Define GOOGLE_APPLICATION_CREDENTIALS o coloca service-account.json en la raíz.`
  );
}

const serviceAccount = JSON.parse(fs.readFileSync(credsPath, "utf8"));

const app =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        credential: cert(serviceAccount),
      });
const db = getFirestore(app);

async function main() {
  const dataPath = path.join(process.cwd(), "data", "exercises.json");
  if (!fs.existsSync(dataPath)) {
    throw new Error(`No se encontró ${dataPath}`);
  }
  const raw = fs.readFileSync(dataPath, "utf8");
  const exercises = JSON.parse(raw);

  console.log(`Seeding ${exercises.length} ejercicios en exercisesCatalog...`);

  for (const ex of exercises) {
    const ref = db.doc(`exercisesCatalog/${ex.id}`);
    await ref.set(
      {
        ...ex,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    console.log(`✓ ${ex.id}`);
  }

  console.log("Listo.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

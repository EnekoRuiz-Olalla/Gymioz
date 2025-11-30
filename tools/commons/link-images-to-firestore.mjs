import fs from "node:fs";
import path from "node:path";
import admin from "firebase-admin";

const SERVICE_ACCOUNT_PATH = path.resolve("service-account.json"); // ajusta si es otra ruta
const MANIFEST_PATH = path.resolve("tools/commons/manifest.json");
const MAP_PATH = path.resolve("tools/commons/image-map.json");
const COLLECTION = "exercisesCatalog";
const PUBLIC_PREFIX = "/exercises/commons/";

const serviceAccount = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_PATH, "utf-8"));
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();
const now = admin.firestore.FieldValue.serverTimestamp();

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf-8"));
const map = JSON.parse(fs.readFileSync(MAP_PATH, "utf-8"));
const byFileName = new Map(manifest.map((m) => [m.fileName, m]));

async function main() {
  const writer = db.bulkWriter();
  let updated = 0,
    skipped = 0;

  for (const [exerciseId, fileValue] of Object.entries(map)) {
    const files = Array.isArray(fileValue) ? fileValue : [fileValue];
    const frames = [];

    for (const fname of files) {
      const meta = byFileName.get(fname);
      if (!meta) {
        console.log(`⚠️ No encuentro en manifest: ${fname} (para ${exerciseId})`);
        continue;
      }
      frames.push({
        fileName: fname,
        local: `${PUBLIC_PREFIX}${fname}`,
        sourceUrl: meta.sourceUrl,
        author: meta.author ?? null,
        credit: meta.credit ?? null,
        license: meta.license ?? null,
        licenseUrl: meta.licenseUrl ?? null,
      });
    }

    if (frames.length === 0) {
      skipped++;
      continue;
    }

    const primary = frames[0];
    const ref = db.collection(COLLECTION).doc(exerciseId);
    const image = {
      local: primary.local,
      sourceUrl: primary.sourceUrl,
      author: primary.author,
      credit: primary.credit,
      license: primary.license,
      licenseUrl: primary.licenseUrl,
      gallery: frames.map((f) => f.local),
    };

    writer.set(ref, { image, updatedAt: now }, { merge: true });
    updated++;
  }

  await writer.close();
  console.log(`✅ Enlazados ${updated} ejercicios (skipped=${skipped})`);
}

main().catch((e) => {
  console.error("❌ Fatal:", e);
  process.exit(1);
});

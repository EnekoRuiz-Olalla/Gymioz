import fs from "node:fs/promises";
import path from "node:path";

const API = "https://commons.wikimedia.org/w/api.php";
const CATEGORY = "Weight_training_diagrams"; // cambia si quieres otra
const OUT_DIR = path.resolve("public/exercises/commons");
const MANIFEST_PATH = path.resolve("tools/commons/manifest.json");
const MAX_FILES = Infinity; // pon 200 si quieres limitar
const CONCURRENCY = 6;

async function fetchJson(params) {
  const url = new URL(API);
  Object.entries({ format: "json", origin: "*", ...params }).forEach(([k, v]) =>
    url.searchParams.set(k, String(v))
  );
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} ${await res.text()}`);
  return res.json();
}
const cleanHtml = (s) => (s ? String(s).replace(/<[^>]*>/g, "").trim() || null : null);

async function listCategoryFiles() {
  const titles = [];
  let cmcontinue;
  while (true) {
    const data = await fetchJson({
      action: "query",
      list: "categorymembers",
      cmtitle: `Category:${CATEGORY}`,
      cmtype: "file",
      cmlimit: "500",
      ...(cmcontinue ? { cmcontinue } : {}),
    });
    (data?.query?.categorymembers ?? []).forEach((it) => titles.push(it.title));
    cmcontinue = data?.continue?.cmcontinue;
    if (!cmcontinue || titles.length >= MAX_FILES) break;
  }
  return titles.slice(0, MAX_FILES);
}

async function getFileInfo(fileTitle) {
  const data = await fetchJson({
    action: "query",
    titles: fileTitle,
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata",
  });
  const page = Object.values(data?.query?.pages ?? {})[0];
  const ii = page?.imageinfo?.[0];
  if (!ii?.url) return null;
  const meta = ii.extmetadata ?? {};
  return {
    fileTitle,
    url: ii.url,
    fileName: decodeURIComponent(new URL(ii.url).pathname.split("/").pop()),
    author: cleanHtml(meta.Artist?.value),
    credit: cleanHtml(meta.Credit?.value),
    license: cleanHtml(meta.LicenseShortName?.value),
    licenseUrl: cleanHtml(meta.LicenseUrl?.value),
    attribution: cleanHtml(meta.Attribution?.value),
  };
}

async function downloadToFile(url, filePath) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download HTTP ${res.status} ${url}`);
  await fs.writeFile(filePath, Buffer.from(await res.arrayBuffer()));
}

async function runPool(items, limit, worker) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (queue.length) await worker(queue.shift());
    })
  );
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(path.dirname(MANIFEST_PATH), { recursive: true });

  const files = await listCategoryFiles();
  console.log(`Encontrados ${files.length} archivos en Category:${CATEGORY}`);

  const manifest = [];
  let ok = 0,
    skipped = 0,
    failed = 0;

  await runPool(files, CONCURRENCY, async (title) => {
    try {
      const info = await getFileInfo(title);
      if (!info) return;
      // deja esto para sólo SVG
      if (!info.fileName.toLowerCase().endsWith(".svg")) return;

      const outPath = path.join(OUT_DIR, info.fileName);
      try {
        await fs.access(outPath);
        skipped++;
      } catch {
        await downloadToFile(info.url, outPath);
        ok++;
      }
      manifest.push({
        fileTitle: info.fileTitle,
        fileName: info.fileName,
        sourceUrl: info.url,
        author: info.author,
        credit: info.credit,
        license: info.license,
        licenseUrl: info.licenseUrl,
        attribution: info.attribution,
      });
      if ((ok + skipped) % 50 === 0) {
        console.log(`Progreso: ok=${ok} skipped=${skipped} failed=${failed}`);
      }
    } catch (e) {
      failed++;
      console.error("Fallo:", title, e.message);
    }
  });

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf-8");
  console.log(`✅ Descargadas: ${ok} | ya estaban: ${skipped} | fallos: ${failed}`);
  console.log(`🧾 Manifest: ${MANIFEST_PATH}`);
  console.log(`🖼️ Carpeta: ${OUT_DIR}`);
}

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});

import fs from "node:fs/promises";
import path from "node:path";

const EXERCISES_PATH = path.resolve("data/exercises.json");

// ✅ TU CARPETA REAL
const IMAGES_DIR = path.resolve("public/exercises/commons");

// Output
const OUT_SUGGESTIONS = path.resolve("tools/commons/image-suggestions.json");
const OUT_AUTO_MAP = path.resolve("tools/commons/image-map.auto.json");

const TOP_K = 5;
const AUTO_THRESHOLD = 18;

const stop = new Set(["with","and","the","a","to","of","on","in","at","for","from","by","using","exercise"]);

function normalize(s) {
  return (s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokens(s) {
  return normalize(s)
    .split(/\s+/)
    .filter(t => t.length >= 2 && !stop.has(t));
}

function equipmentTokens(equipment) {
  const e = normalize(equipment);
  if (e.includes("barra")) return ["barbell"];
  if (e.includes("mancuer")) return ["dumbbell"];
  if (e.includes("polea")) return ["cable"];
  if (e.includes("maquina")) return ["machine"];
  if (e.includes("peso corporal")) return ["bodyweight"];
  if (e.includes("rueda")) return ["wheel", "rollout"];
  return [];
}

function equipmentPenalty(fileTok, eqTok) {
  const has = (t) => fileTok.has(t);
  const wants = new Set(eqTok);

  const signals = ["barbell","dumbbell","cable","machine","bodyweight","wheel"];
  let penalty = 0;

  for (const sig of signals) {
    const inFile = has(sig);
    const inWant = wants.has(sig);
    if (inFile && !inWant && eqTok.length) penalty += 6;
  }
  return penalty;
}

function scoreMatch(ex, fileName) {
  const exTokArr = [
    ...tokens(ex.id),
    ...tokens(ex.name),
    ...(ex.aliases ?? []).flatMap(tokens),
    ...equipmentTokens(ex.equipment)
  ];

  const fileTokArr = tokens(fileName.replace(/\.svg$/i, ""));
  const exTok = new Set(exTokArr);
  const fileTok = new Set(fileTokArr);

  let score = 0;

  for (const t of exTok) {
    if (fileTok.has(t)) score += 3;
  }

  const idTok = tokens(ex.id);
  const idHit = idTok.filter(t => fileTok.has(t)).length;
  if (idTok.length && idHit === idTok.length) score += 12;
  else score += idHit * 2;

  const eqTok = equipmentTokens(ex.equipment);
  for (const t of eqTok) if (fileTok.has(t)) score += 6;

  score -= equipmentPenalty(fileTok, eqTok);

  return score;
}

function pairIfExists(fileName, allFilesSet) {
  const lower = fileName.toLowerCase();
  const m = lower.match(/_(\d+)\.svg$/);
  if (!m) return [fileName];

  const base = fileName.replace(/_\d+\.svg$/i, "");
  const f1 = `${base}_1.svg`;
  const f2 = `${base}_2.svg`;

  const out = [];
  if (allFilesSet.has(f1)) out.push(f1);
  if (allFilesSet.has(f2)) out.push(f2);
  return out.length ? out : [fileName];
}

async function main() {
  await fs.mkdir(path.dirname(OUT_SUGGESTIONS), { recursive: true });

  const exercises = JSON.parse(await fs.readFile(EXERCISES_PATH, "utf-8"));
  const allFiles = (await fs.readdir(IMAGES_DIR)).filter(f => f.toLowerCase().endsWith(".svg"));
  const allSet = new Set(allFiles);

  const suggestions = {};
  const autoMap = {};

  for (const ex of exercises) {
    const scored = allFiles
      .map(file => ({ file, score: scoreMatch(ex, file) }))
      .sort((a, b) => b.score - a.score);

    const top = scored.slice(0, TOP_K);

    suggestions[ex.id] = top.map(x => ({
      file: x.file,
      score: x.score,
      pair: pairIfExists(x.file, allSet)
    }));

    if (top[0] && top[0].score >= AUTO_THRESHOLD) {
      autoMap[ex.id] = pairIfExists(top[0].file, allSet);
    }
  }

  await fs.writeFile(OUT_SUGGESTIONS, JSON.stringify(suggestions, null, 2), "utf-8");
  await fs.writeFile(OUT_AUTO_MAP, JSON.stringify(autoMap, null, 2), "utf-8");

  console.log("✅ Generado:");
  console.log(" -", OUT_SUGGESTIONS);
  console.log(" -", OUT_AUTO_MAP);
  console.log(`📌 Auto-mapeados: ${Object.keys(autoMap).length}/${exercises.length}`);
}

main().catch((e) => {
  console.error("❌ Error:", e);
  process.exit(1);
});

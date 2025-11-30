import fs from "node:fs";
import path from "node:path";

const EXERCISES_PATH = path.resolve("data/exercises.json");
const MANIFEST_PATH = path.resolve("tools/commons/manifest.json");
const OUT_PATH = path.resolve("tools/commons/image-map.suggested.json");

function normalize(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

const exercises = JSON.parse(fs.readFileSync(EXERCISES_PATH, "utf-8"));
const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf-8"));

const files = manifest.map((m) => ({
  fileName: m.fileName,
  tokens: normalize(m.fileName.replace(/\.[^.]+$/, "")),
}));

function score(tokensEx, file) {
  const setFile = new Set(file.tokens);
  let points = 0;
  tokensEx.forEach((t) => {
    if (setFile.has(t)) points += 2; // strong match
    else if (Array.from(setFile).some((f) => f.startsWith(t) || t.startsWith(f))) points += 1;
  });
  return points;
}

const suggestions = {};

for (const ex of exercises) {
  const tokensEx = normalize(`${ex.id} ${ex.name} ${ex.equipment ?? ""} ${ex.muscleGroup ?? ""}`);
  const scored = files
    .map((f) => ({ fileName: f.fileName, points: score(tokensEx, f) }))
    .filter((s) => s.points > 0)
    .sort((a, b) => b.points - a.points);

  if (scored.length > 0) {
    const top = scored.slice(0, 2).map((s) => s.fileName);
    suggestions[ex.id] = top;
  }
}

fs.writeFileSync(OUT_PATH, JSON.stringify(suggestions, null, 2));
console.log(`✅ Sugerencias generadas en ${OUT_PATH}`);

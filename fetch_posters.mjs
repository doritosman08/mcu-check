import fs from "node:fs";
import vm from "node:vm";

const code = fs.readFileSync("data.js", "utf8");
const sandbox = {};
vm.createContext(sandbox);
const projects = vm.runInContext(code + "; MCU_PROJECTS", sandbox);

const SEARCH_OVERRIDE = {
  6: "The Avengers",
  9: "Marvel's Agents of S.H.I.E.L.D.",
  49: "The Guardians of the Galaxy Holiday Special",
  42: "Shang-Chi and the Legend of the Ten Rings"
};

const ACCEPT = {
  pelicula: ["movie", "feature", "video", "tvMovie"],
  serie: ["tvSeries", "tvMiniSeries"],
  especial: ["tvSpecial", "tvMovie", "movie", "video", "short"]
};

function norm(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

function titleSim(a, b) {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return 0;
  if (na === nb) return 100;
  if (na.includes(nb) || nb.includes(na)) return 70;
  return 0;
}

function inYear(p, c) {
  if (c.y == null) return null;
  if (p.tipo === "pelicula") return c.y === p.anio;
  if (p.anioFin) return c.y >= p.anio && c.y <= p.anioFin;
  return c.y === p.anio;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36",
      "Accept": "application/json"
    }
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

async function suggest(term) {
  const url = "https://v3.sg.media-imdb.com/suggestion/x/" + encodeURIComponent(term) + ".json";
  for (let i = 0; i < 3; i++) {
    try {
      return await fetchJson(url);
    } catch (e) {
      await sleep(400 * (i + 1));
    }
  }
  return { d: [] };
}

function pick(p, list) {
  const accepted = ACCEPT[p.tipo] || [];
  let best = null;
  let bestScore = -1;
  for (const c of list) {
    if (!c || !c.i || !c.i.imageUrl) continue;
    if (!accepted.includes(c.qid)) continue;
    const sim = titleSim(p.titulo, c.l);
    if (sim === 0) continue;
    const yr = inYear(p, c);
    let score = sim;
    if (yr === true) score += 30;
    else if (yr === null) score += 5;
    else score -= 40;
    if (c.qid === p.tipo) score += 0;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

const posters = {};
const report = [];

for (const p of projects) {
  const term = SEARCH_OVERRIDE[p.id] || p.titulo;
  const data = await suggest(term);
  const list = (data && data.d) || [];
  const c = pick(p, list);
  if (c) {
    posters[p.id] = c.i.imageUrl;
    report.push({ id: p.id, ok: true, titulo: p.titulo, tipo: p.tipo, anio: p.anio, got: c.l, gotYear: c.y, qid: c.qid });
  } else {
    report.push({ id: p.id, ok: false, titulo: p.titulo, tipo: p.tipo, anio: p.anio, candidates: list.slice(0, 5).map((x) => ({ l: x.l, y: x.y, qid: x.qid })) });
  }
  await sleep(180);
}

const out = "const MCU_POSTERS = " + JSON.stringify(posters, null, 2) + ";\n";
fs.writeFileSync("posters.js", out);

const ok = report.filter((r) => r.ok);
const fail = report.filter((r) => !r.ok);
console.log("TOTAL " + projects.length + " | OK " + ok.length + " | FAIL " + fail.length);
console.log("\n--- OK ---");
for (const r of ok) console.log(`#${r.id} ${r.titulo} -> "${r.got}" y=${r.gotYear} qid=${r.qid}`);
console.log("\n--- FALLIDOS ---");
for (const r of fail) {
  console.log(`#${r.id} ${r.titulo} (${r.tipo} ${r.anio})`);
  for (const c of r.candidates) console.log(`     -> "${c.l}" y=${c.y} qid=${c.qid}`);
}

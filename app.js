const STORAGE_KEY = "mcu-tracker";

const FASE_COLORS = {
  "Fase 1": "#e62429",
  "Fase 2": "#ff8c42",
  "Fase 3": "#f5c518",
  "Fase 4": "#4d7cff",
  "Fase 5": "#2dd4bf",
  "Fase 6": "#ff4d9d",
  "Legacy": "#9a97a8"
};

const TIPO_LABEL = {
  pelicula: "Película",
  serie: "Serie",
  especial: "Especial"
};

function normText(s) {
  return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function loadSeen() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch (e) {
    return new Set();
  }
}

let seen = loadSeen();

function saveSeen() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...seen]));
}

const grid = document.getElementById("grid");
const ring = document.getElementById("ring");
const ringValue = document.getElementById("ringValue");
const summaryNumbers = document.getElementById("summaryNumbers");
const summaryCat = document.getElementById("summaryCat");
const summaryFases = document.getElementById("summaryFases");
const missingChips = document.getElementById("missingChips");
const miniFill = document.getElementById("miniFill");
const miniCount = document.getElementById("miniCount");
const faseFilter = document.getElementById("faseFilter");
const tipoFilter = document.getElementById("tipoFilter");
const anioFilter = document.getElementById("anioFilter");
const estadoFilter = document.getElementById("estadoFilter");
const searchInput = document.getElementById("searchInput");
const resetBtn = document.getElementById("resetBtn");
const testBtn = document.getElementById("testBtn");
const quiz = document.getElementById("quiz");
const quizBody = document.getElementById("quizBody");
const quizFill = document.getElementById("quizFill");
const quizCount = document.getElementById("quizCount");
const quizClose = document.getElementById("quizClose");

const byId = Object.fromEntries(MCU_PROJECTS.map((p) => [p.id, p]));

function buildFilters() {
  const fases = MCU_FASES.filter((f) => MCU_PROJECTS.some((p) => p.fase === f));

  faseFilter.innerHTML = '<option value="all">Todas</option>' +
    fases.map((f) => `<option value="${f}">${f}</option>`).join("");

  tipoFilter.innerHTML = '<option value="all">Todos</option>' +
    MCU_TIPOS.map((t) => `<option value="${t}">${TIPO_LABEL[t]}</option>`).join("");

  const anios = [...new Set(MCU_PROJECTS.map((p) => p.anio))].sort((a, b) => a - b);
  anioFilter.innerHTML = '<option value="all">Todos</option>' +
    anios.map((y) => `<option value="${y}">${y}</option>`).join("");

  estadoFilter.innerHTML =
    '<option value="all">Todos</option>' +
    '<option value="seen">Vistos</option>' +
    '<option value="missing">Faltantes</option>';
}

function yearLabel(p) {
  return p.anioFin ? `${p.anio}–${p.anioFin}` : String(p.anio);
}

const IMDB_V1_RE = /\._V1_\.jpg$/;
let preferWebp = true;
(() => {
  const probe = new Image();
  probe.onload = () => { preferWebp = probe.width === 1; };
  probe.onerror = () => { preferWebp = false; };
  probe.src = "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=";
})();

/** Deriva URLs optimizadas (WebP y JPG redimensionado) a partir del póster base. */
function getPosterUrls(id) {
  const raw = MCU_POSTERS[id];
  if (!raw) return null;
  if (IMDB_V1_RE.test(raw)) {
    return {
      webp: raw.replace(IMDB_V1_RE, "._V1_FMwebp_UX400_.webp"),
      jpg: raw.replace(IMDB_V1_RE, "._V1_QL75_UX400_.jpg")
    };
  }
  return { webp: null, jpg: raw };
}

/** Genera el bloque <picture> optimizado para un póster. */
function posterHTML(id, { eager = false, highPriority = false } = {}) {
  const urls = getPosterUrls(id);
  if (!urls) return "";
  const source = urls.webp ? `<source type="image/webp" srcset="${urls.webp}">` : "";
  const loading = eager ? "eager" : "lazy";
  const priority = highPriority ? ' fetchpriority="high"' : "";
  return `
    <picture class="poster-media">
      ${source}
      <img class="poster-img" src="${urls.jpg}" alt="" width="400" height="600" loading="${loading}" decoding="async"${priority} onerror="this.parentElement.remove()">
    </picture>
  `;
}

const preloadedPosters = new Set();

/** Precarga un póster en caché del navegador con baja prioridad para no competir con el actual. */
function preloadPoster(id) {
  if (preloadedPosters.has(id)) return;
  const urls = getPosterUrls(id);
  if (!urls) return;
  preloadedPosters.add(id);
  const img = new Image();
  if ("fetchPriority" in img) img.fetchPriority = "low";
  img.decoding = "async";
  img.src = (preferWebp && urls.webp) ? urls.webp : urls.jpg;
}

/** Precarga los próximos pósters de la cola del test. */
function preloadQuizAhead(fromIndex, count = 4) {
  const end = Math.min(quizOrder.length, fromIndex + count);
  for (let i = fromIndex; i < end; i++) {
    preloadPoster(quizOrder[i]);
  }
}

function cardHTML(p, index) {
  const isSeen = seen.has(p.id);
  const accent = FASE_COLORS[p.fase] || FASE_COLORS["Legacy"];
  const longCls = p.titulo.length > 20 ? " long" : "";
  const stampCls = p.animada ? " stamp animada" : " stamp";
  const stampText = p.animada ? "Animada" : TIPO_LABEL[p.tipo];
  const sub = p.sub ? `<div class="card-sub">${p.sub}</div>` : "";
  const plataforma = p.categoria !== "peliculas"
    ? `<span class="tag">${p.plataforma}</span>`
    : "";
  const img = posterHTML(p.id, { eager: index < 6 });

  return `
    <button class="card ${isSeen ? "seen" : ""}" data-id="${p.id}"
      style="--accent:${accent}; animation-delay:${index * 0.03}s" type="button">
      <div class="visto-stamp">Visto</div>
      <div class="poster">
        ${img}
        <div class="poster-title${longCls}">${p.titulo}</div>
        <div class="${stampCls}">${stampText}</div>
      </div>
      <div class="card-info">
        ${sub}
        <div class="card-meta">
          <span class="tag fase">${p.fase}</span>
          <span class="tag tipo">${TIPO_LABEL[p.tipo]}</span>
          <span class="tag">${yearLabel(p)}</span>
          ${plataforma}
        </div>
        <div class="toggle-hint">${isSeen ? "Visto ✓" : "Marcar visto"}</div>
      </div>
    </button>
  `;
}

function renderGrid() {
  const fase = faseFilter.value;
  const tipo = tipoFilter.value;
  const anio = anioFilter.value;
  const estado = estadoFilter.value;
  const q = normText(searchInput.value.trim());

  const items = MCU_PROJECTS.filter((p) => {
    if (fase !== "all" && p.fase !== fase) return false;
    if (tipo !== "all" && p.tipo !== tipo) return false;
    if (anio !== "all" && String(p.anio) !== anio) return false;
    if (estado === "seen" && !seen.has(p.id)) return false;
    if (estado === "missing" && seen.has(p.id)) return false;
    if (q && !normText(p.titulo).includes(q) && !normText(p.tituloEs).includes(q)) return false;
    return true;
  });

  if (items.length === 0) {
    grid.innerHTML = '<div class="chip empty">No hay resultados</div>';
    return;
  }

  grid.innerHTML = items.map((p, i) => cardHTML(p, i)).join("");
}

function renderSummary() {
  const total = MCU_PROJECTS.length;
  const vistos = MCU_PROJECTS.filter((p) => seen.has(p.id)).length;
  const pct = total ? Math.round((vistos / total) * 100) : 0;

  ring.style.setProperty("--p", pct);
  ringValue.textContent = `${pct}%`;
  summaryNumbers.textContent = `${vistos} de ${total} vistos`;

  const porTipo = MCU_TIPOS.map((t) => {
    const all = MCU_PROJECTS.filter((p) => p.tipo === t).length;
    const done = MCU_PROJECTS.filter((p) => p.tipo === t && seen.has(p.id)).length;
    return `${TIPO_LABEL[t]} ${done}/${all}`;
  }).join(" · ");
  summaryCat.textContent = porTipo;

  miniFill.style.width = `${pct}%`;
  miniCount.textContent = `${vistos} / ${total}`;

  const fases = MCU_FASES.filter((f) => MCU_PROJECTS.some((p) => p.fase === f));
  summaryFases.innerHTML = fases.map((f) => {
    const all = MCU_PROJECTS.filter((p) => p.fase === f).length;
    const done = MCU_PROJECTS.filter((p) => p.fase === f && seen.has(p.id)).length;
    const fp = all ? Math.round((done / all) * 100) : 0;
    const color = FASE_COLORS[f];
    return `
      <div class="fase-row">
        <span class="fase-label" style="color:${color}">${f}</span>
        <div class="fase-bar">
          <div class="fase-bar-fill" style="width:${fp}%; background:${color}"></div>
        </div>
        <span class="fase-count">${done}/${all}</span>
      </div>
    `;
  }).join("");

  const missing = MCU_PROJECTS.filter((p) => !seen.has(p.id));
  missingChips.innerHTML = missing.length
    ? missing.map((p) => `<span class="chip">${p.titulo}${p.sub ? " · " + p.sub : ""}</span>`).join("")
    : '<span class="chip empty">¡Lo has visto todo!</span>';
}

function render() {
  renderGrid();
  renderSummary();
}

function updateCardDOM(card) {
  const id = Number(card.dataset.id);
  const isSeen = seen.has(id);
  card.classList.toggle("seen", isSeen);
  const hint = card.querySelector(".toggle-hint");
  if (hint) hint.textContent = isSeen ? "Visto ✓" : "Marcar visto";
}

grid.addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (!card) return;
  const id = Number(card.dataset.id);
  if (seen.has(id)) {
    seen.delete(id);
  } else {
    seen.add(id);
  }
  saveSeen();
  if (estadoFilter.value !== "all") {
    renderGrid();
  } else {
    updateCardDOM(card);
  }
  renderSummary();
});

resetBtn.addEventListener("click", () => {
  if (!confirm("¿Borrar todo el progreso?")) return;
  seen.clear();
  saveSeen();
  render();
});

faseFilter.addEventListener("change", renderGrid);
tipoFilter.addEventListener("change", renderGrid);
anioFilter.addEventListener("change", renderGrid);
estadoFilter.addEventListener("change", renderGrid);
searchInput.addEventListener("input", renderGrid);

const testProjects = MCU_PROJECTS.filter((p) => !p.excluirTest);
let quizOrder = testProjects.map((p) => p.id);
let quizIndex = 0;
let quizView = "start";

const mqDesktop = window.matchMedia("(hover: hover) and (pointer: fine)");
function syncDesktop() {
  document.body.classList.toggle("is-desktop", mqDesktop.matches);
}
mqDesktop.addEventListener("change", syncDesktop);
syncDesktop();

function openQuiz() {
  quiz.hidden = false;
  document.body.style.overflow = "hidden";
  renderQuizStart();
}

function renderQuizStart() {
  quizView = "start";
  const counts = {
    all: testProjects.length,
    pelicula: testProjects.filter((p) => p.tipo === "pelicula").length,
    serie: testProjects.filter((p) => p.tipo === "serie").length
  };
  quizBody.innerHTML = `
    <div class="quiz-start">
      <h2 class="quiz-start-title">¿Qué quieres repasar?</h2>
      <p class="quiz-start-sub">Elige el alcance del test</p>
      <button class="quiz-mode" data-mode="all" type="button">Todos <span>${counts.all}</span></button>
      <button class="quiz-mode" data-mode="pelicula" type="button">Solo películas <span>${counts.pelicula}</span></button>
      <button class="quiz-mode" data-mode="serie" type="button">Solo series <span>${counts.serie}</span></button>
    </div>
  `;
  quizCount.textContent = "—";
  quizFill.style.width = "0%";
  quizBody.scrollTop = 0;

  if (testProjects[0]) preloadPoster(testProjects[0].id);
  const firstSerie = testProjects.find((p) => p.tipo === "serie");
  if (firstSerie) preloadPoster(firstSerie.id);
}

function closeQuiz() {
  quiz.hidden = true;
  document.body.style.overflow = "";
  render();
}

function quizCardHTML(p) {
  const isSeen = seen.has(p.id);
  const accent = FASE_COLORS[p.fase] || FASE_COLORS["Legacy"];
  const longCls = p.titulo.length > 20 ? " long" : "";
  const sub = p.sub ? `<div class="card-sub">${p.sub}</div>` : "";
  const plataforma = p.categoria !== "peliculas"
    ? `<span class="tag">${p.plataforma}</span>`
    : "";
  const img = posterHTML(p.id, { eager: true, highPriority: true });
  const status = isSeen ? "Ya lo tienes marcado como visto" : "";
  const backDisabled = quizIndex === 0 ? " disabled" : "";

  return `
    <div class="quiz-card" style="--accent:${accent}">
      <div class="quiz-poster">
        ${img}
        <div class="poster-title${longCls}">${p.titulo}</div>
      </div>
      <div class="quiz-info">
        ${sub}
        <div class="quiz-meta">
          <span class="tag fase">${p.fase}</span>
          <span class="tag tipo">${TIPO_LABEL[p.tipo]}</span>
          <span class="tag">${yearLabel(p)}</span>
          ${plataforma}
        </div>
        <div class="quiz-status${isSeen ? " on" : ""}">${status}</div>
      </div>
      <div class="quiz-actions">
        <button class="quiz-btn back" data-action="back" type="button"${backDisabled}>Atrás</button>
        <button class="quiz-btn no" data-action="no" type="button">No visto</button>
        <button class="quiz-btn yes" data-action="yes" type="button">Visto</button>
      </div>
    </div>
  `;
}

function renderQuizCard() {
  quizView = "card";
  const p = byId[quizOrder[quizIndex]];
  quizBody.innerHTML = quizCardHTML(p);
  const total = quizOrder.length;
  quizCount.textContent = `${quizIndex + 1} / ${total}`;
  quizFill.style.width = `${((quizIndex) / total) * 100}%`;
  quizBody.scrollTop = 0;
  preloadQuizAhead(quizIndex + 1);
}

function renderQuizSummary() {
  quizView = "summary";
  const total = quizOrder.length;
  const vistos = quizOrder.filter((id) => seen.has(id)).length;
  const pct = total ? Math.round((vistos / total) * 100) : 0;

  const fases = MCU_FASES.filter((f) => testProjects.some((p) => p.fase === f));
  const fasesHTML = fases.map((f) => {
    const all = testProjects.filter((p) => p.fase === f).length;
    const done = testProjects.filter((p) => p.fase === f && seen.has(p.id)).length;
    const fp = all ? Math.round((done / all) * 100) : 0;
    const color = FASE_COLORS[f];
    return `
      <div class="fase-row">
        <span class="fase-label" style="color:${color}">${f}</span>
        <div class="fase-bar">
          <div class="fase-bar-fill" style="width:${fp}%; background:${color}"></div>
        </div>
        <span class="fase-count">${done}/${all}</span>
      </div>
    `;
  }).join("");

  const missing = testProjects.filter((p) => !seen.has(p.id));
  const missingHTML = missing.length
    ? missing.map((p) => `<span class="chip">${p.titulo}${p.sub ? " · " + p.sub : ""}</span>`).join("")
    : '<span class="chip empty">¡Lo has visto todo!</span>';

  quizBody.innerHTML = `
    <div class="quiz-summary">
      <div class="summary-main">
        <div class="ring" style="--p: ${pct}">
          <span class="ring-value">${pct}%</span>
        </div>
        <div class="summary-text">
          <div class="summary-numbers">${vistos} de ${total} vistos</div>
          <div class="summary-cat">¡Test completado!</div>
        </div>
      </div>
      <div class="summary-fases">
        <div class="summary-fases-title">Por fase</div>
        ${fasesHTML}
      </div>
      <div class="summary-missing">
        <div class="summary-missing-title">Te falta por ver</div>
        <div class="chips">${missingHTML}</div>
      </div>
      <div class="quiz-summary-actions">
        <button class="quiz-btn back" data-action="repeat" type="button">Repetir</button>
        <button class="quiz-btn yes" data-action="close" type="button">Cerrar</button>
      </div>
    </div>
  `;
  quizCount.textContent = `${total} / ${total}`;
  quizFill.style.width = "100%";
  quizBody.scrollTop = 0;
}

function answerQuiz(isSeen) {
  const id = quizOrder[quizIndex];
  if (isSeen) {
    seen.add(id);
  } else {
    seen.delete(id);
  }
  saveSeen();
  renderSummary();
  if (quizIndex < quizOrder.length - 1) {
    quizIndex++;
    renderQuizCard();
  } else {
    renderQuizSummary();
  }
}

quiz.addEventListener("click", (e) => {
  const action = e.target.closest("[data-action], [data-mode]");
  if (!action) return;
  const a = action.dataset.action;
  const mode = action.dataset.mode;
  if (mode) {
    quizOrder = testProjects.filter((p) => mode === "all" || p.tipo === mode).map((p) => p.id);
    quizIndex = 0;
    renderQuizCard();
    return;
  }
  if (a === "yes") answerQuiz(true);
  else if (a === "no") answerQuiz(false);
  else if (a === "back" && quizIndex > 0) {
    quizIndex--;
    renderQuizCard();
  } else if (a === "repeat") {
    renderQuizStart();
  } else if (a === "close") {
    closeQuiz();
  }
});

testBtn.addEventListener("click", openQuiz);
quizClose.addEventListener("click", closeQuiz);

document.addEventListener("keydown", (e) => {
  if (quiz.hidden || quizView !== "card") return;
  if (!document.body.classList.contains("is-desktop")) return;
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === "ArrowUp") {
    e.preventDefault();
    answerQuiz(true);
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    answerQuiz(false);
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    if (quizIndex > 0) {
      quizIndex--;
      renderQuizCard();
    }
  } else if (e.key === "Escape") {
    closeQuiz();
  }
});

buildFilters();
render();

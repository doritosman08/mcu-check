# MCU Tracker

Aplicación web estática e interactiva para llevar el seguimiento de todo lo que has visto del **Universo Cinematográfico de Marvel (MCU)** y sus series *Legacy*. Marca tus películas, series y especiales vistos, filtra por fase o plataforma y repasa tu progreso con un **Modo Test** integrado.

> [!NOTE]
> Todo el progreso se guarda localmente en tu navegador mediante `localStorage` (clave `mcu-tracker`). No requiere registro, base de datos ni servidor backend.

## Características

- **Catálogo completo de 74 proyectos**:
  - **40 películas**, **32 series** y **2 especiales** repartidos entre **Fase 1, Fase 2, Fase 3, Fase 4, Fase 5, Fase 6** y **Legacy** (ABC, Netflix, Hulu y Freeform).
- **Resumen visual en tiempo real**:
  - Porcentaje global con anillo de progreso, conteo por formato (`Película`, `Serie`, `Especial`), barras desglosadas por fase y listado rápido de títulos pendientes (*Te falta por ver*).
- **Búsqueda y filtros combinables**:
  - Búsqueda instantánea por título original o en español (insensible a tildes y mayúsculas).
  - Filtros por **Fase**, **Tipo** (`Película`, `Serie`, `Especial`) y **Estado** (`Todos`, `Vistos`, `Faltantes`).
- **Modo Test (`▶ Modo Test`)**:
  - Recorrido tarjeta a tarjeta en pantalla completa para responder `Visto` o `No visto` (con opción `Atrás` para corregir), filtrando entre `Todos`, `Solo películas` o `Solo series`.
  - Excluye automáticamente próximos estrenos marcados con `excluirTest: true` en `data.js`.
- **Diseño cómic / cartelera**:
  - Tema oscuro con acentos de color por fase, sellos de `Visto` y `Animada`, textura sutil de grano en SVG, diseño adaptable a móvil y pósters con respaldo tipográfico automático si falla la carga de imagen.

## Estructura del proyecto

```text
.
├── index.html          # Estructura HTML principal y carga de scripts
├── styles.css          # Estilos, variables de tema, anillo de progreso y modal de test
├── data.js             # Catálogo MCU_PROJECTS, MCU_FASES y MCU_TIPOS
├── posters.js          # Mapa MCU_POSTERS (id -> URL de imagen, generado automáticamente)
├── app.js              # Lógica de filtrado, persistencia en localStorage y Modo Test
├── fetch_posters.mjs   # Script de Node.js para actualizar posters.js desde IMDb
├── AGENTS.md           # Instrucciones para agentes de programación
└── README.md           # Documentación del repositorio
```

## Uso local

Al ser una aplicación 100 % estática (HTML, CSS y JavaScript vanilla), puedes usarla de dos formas:

1. **Abrir directamente**: haz doble clic en `index.html` o ábrelo en tu navegador (por ejemplo, Brave).
2. **Servidor local** (recomendado durante desarrollo):

   ```bash
   # Con Python
   python -m http.server 8080

   # O con Node.js
   npx serve .
   ```

   Luego abre `http://localhost:8080` (o el puerto indicado) en tu navegador.

### Despliegue en GitHub Pages

Puedes publicar el repositorio directamente en **GitHub Pages** apuntando a la rama principal (`/` root), sin necesidad de paso de compilación.

## Actualizar el catálogo o los pósters

### Añadir o editar proyectos

Edita el arreglo `MCU_PROJECTS` en [`data.js`](data.js). Cada proyecto sigue este formato:

```js
{
  id: 77,                                      // ID único (no reutilizar IDs existentes)
  titulo: "Título original",
  tituloEs: "Título en español",
  tipo: "pelicula",                            // "pelicula" | "serie" | "especial"
  categoria: "peliculas",                      // "peliculas" | "marvel-studios" | "marvel-television"
  fase: "Fase 6",                              // "Fase 1".."Fase 6" | "Legacy"
  plataforma: "Cine",                          // "Cine" | "Disney+" | "Netflix" | "ABC" | etc.
  anio: 2026,
  // Campos opcionales:
  // anioFin: 2027,
  // sub: "Temporada 1",
  // animada: true,
  // excluirTest: true
}
```

### Regenerar `posters.js`

El archivo [`posters.js`](posters.js) se genera con [`fetch_posters.mjs`](fetch_posters.mjs) usando Node.js (sin dependencias externas, aprovecha `node:fs`, `node:vm` y `fetch` nativo):

```bash
node fetch_posters.mjs
```

El script consulta la API pública de sugerencias de IMDb, selecciona la mejor coincidencia por título, año y tipo (`qid`), sobrescribe `posters.js` e imprime en consola el reporte de aciertos y fallos. Si algún título necesita un término de búsqueda específico, añádelo en `SEARCH_OVERRIDE` dentro de `fetch_posters.mjs`.

## Tecnologías

- **HTML5**, **CSS3** (CSS Grid, variables personalizadas, `conic-gradient`) y **JavaScript (ES6+)** vanilla
- **Web Storage API** (`localStorage`)
- **Google Fonts** (*Anton* y *Barlow Condensed*)
- **Node.js** para el script de obtención de pósters (`fetch_posters.mjs`)

## Aviso

Este proyecto es una herramienta personal de seguimiento sin fines comerciales. Los títulos y marcas pertenecen a sus respectivos propietarios; las URLs de los pósters referenciados en `posters.js` provienen de resultados públicos de IMDb.

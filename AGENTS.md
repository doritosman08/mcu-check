# AGENTS.md

Guía de contexto y reglas de trabajo para agentes de programación que operen en este repositorio (**MCU Tracker**).

## Descripción general

**MCU Tracker** es una aplicación web estática en español (HTML, CSS y JavaScript vanilla, sin bundler ni dependencias de ejecución) para registrar qué películas, series y especiales del Universo Cinematográfico de Marvel (MCU) y producciones *Legacy* ha visto el usuario. Incluye un modo interactivo tipo test/quiz y un script auxiliar de Node.js para actualizar las URLs de los pósters.

## Estructura del repositorio

| Archivo | Propósito |
| --- | --- |
| `index.html` | Documento principal: topbar, hero, panel de resumen (`#summary`), barra de búsqueda/filtros, grilla de tarjetas (`#grid`) y modal de Modo Test (`#quiz`). Carga los scripts globales en orden estricto. |
| `styles.css` | Estilos completos: tema oscuro con estética cómic, variables CSS (`:root`), efecto `.grain` (SVG inline), anillo de progreso con `conic-gradient` (`.ring`), tarjetas con póster `2 / 3`, modal `.quiz` y media queries (`900px`, `480px`). |
| `data.js` | Catálogo fuente. Define las constantes globales `MCU_PROJECTS`, `MCU_FASES` y `MCU_TIPOS`. |
| `posters.js` | Diccionario global `MCU_POSTERS` (`{ "<id>": "<url>" }`). Archivo generado automáticamente por `fetch_posters.mjs`. |
| `app.js` | Lógica de estado (`localStorage`), renderizado de la grilla y resumen, filtrado insensible a acentos (`normText`) y flujo completo del Modo Test. |
| `fetch_posters.mjs` | Script ESM de Node.js que lee `data.js`, consulta la API de sugerencias de IMDb y sobrescribe `posters.js`. |

## Reglas de arquitectura y código

1. **Sin paso de compilación ni módulos ES en el navegador**:
   - `index.html` carga `data.js`, `posters.js` y `app.js` mediante etiquetas `<script>` clásicas, en ese orden exacto.
   - No agregues `import`/`export` a `data.js`, `posters.js` ni `app.js`, ni introduzcas `package.json`, TypeScript o bundlers salvo que se solicite explícitamente.
   - `app.js` consume los identificadores globales `MCU_PROJECTS`, `MCU_FASES`, `MCU_TIPOS` y `MCU_POSTERS`.

2. **Integridad de `data.js` e IDs**:
   - Los `id` numéricos de `MCU_PROJECTS` se guardan en `localStorage` bajo la clave `mcu-tracker` (`STORAGE_KEY`) y funcionan como claves en `MCU_POSTERS`.
   - **Nunca renumeres ni reutilices IDs existentes** (actualmente los IDs no son estrictamente contiguos: por ejemplo, no existen `26` ni `35`, y el ID más alto es `76`). Al añadir un proyecto nuevo, asigna un `id` único superior al máximo actual.
   - Campos esperados en cada entrada de `MCU_PROJECTS`:
     - Obligatorios: `id`, `titulo`, `tituloEs`, `tipo`, `categoria`, `fase`, `plataforma`, `anio`.
     - Opcionales: `anioFin`, `sub` (temporada o subtítulo), `animada` (`true` cambia la etiqueta visual del sello a `"Animada"`), `excluirTest` (`true` omite el proyecto en `testProjects` dentro de `app.js`, útil para estrenos futuros).
   - Valores válidos:
     - `tipo`: `"pelicula"`, `"serie"` o `"especial"` (según `MCU_TIPOS` y `TIPO_LABEL`).
     - `fase`: `"Fase 1"` a `"Fase 6"` o `"Legacy"` (según `MCU_FASES` y `FASE_COLORS`).
     - `categoria`: `"peliculas"` (oculta la etiqueta de `plataforma` en la tarjeta), `"marvel-studios"` o `"marvel-television"` (muestran `plataforma`).

3. **Actualización de `posters.js`**:
   - Evita editar `posters.js` a mano si planeas volver a ejecutar `fetch_posters.mjs`, ya que el script sobrescribe todo el archivo.
   - Si un proyecto nuevo no encuentra póster o empareja con uno incorrecto al ejecutar `node fetch_posters.mjs`, agrega su ajuste en `SEARCH_OVERRIDE` dentro de `fetch_posters.mjs`.

4. **Idioma y convenciones visuales**:
   - Mantén toda la interfaz de usuario, etiquetas, mensajes y archivos `.md` en **español**.
   - Si se requieren nuevos recursos gráficos locales (iconos, decoraciones, fondos), utiliza **SVG** en lugar de imágenes raster generadas con IA.
   - Mantén el fallback de imágenes en las tarjetas (`onerror="this.remove()"`): si un póster externo falla al cargar, el título tipográfico sobre el degradado de fase debe seguir siendo legible.

## Verificación y pruebas

No existe suite de tests automatizados ni linter configurado en el proyecto. Al realizar cambios:

- **Validación de datos y sintaxis con Node.js**:
  Verifica que `data.js` y `posters.js` se evalúan sin errores, que no hay IDs duplicados y que todos los proyectos tienen póster o comportamiento esperado:
  ```powershell
  node -e "const fs=require('fs'), vm=require('vm'); const d=vm.runInNewContext(fs.readFileSync('data.js','utf8')+fs.readFileSync('posters.js','utf8')+';({MCU_PROJECTS,MCU_FASES,MCU_TIPOS,MCU_POSTERS})', {}); const ids=d.MCU_PROJECTS.map(p=>p.id); console.log('Proyectos:', d.MCU_PROJECTS.length, 'IDs únicos:', new Set(ids).size, 'Sin póster:', d.MCU_PROJECTS.filter(p=>!d.MCU_POSTERS[p.id]).map(p=>p.id));"
  ```
- **Regeneración de pósters** (requiere acceso a internet):
  ```powershell
  node fetch_posters.mjs
  ```
- **Prueba visual e interactiva en navegador**:
  Sirve la carpeta localmente (por ejemplo, `python -m http.server` o `npx serve .`) o abre `index.html` en **Brave Browser** (navegador preferido para pruebas locales) y comprueba:
  1. Consola sin errores de JavaScript.
  2. Marcado/desmarcado de tarjetas y persistencia tras recargar (`localStorage` clave `mcu-tracker`).
  3. Filtros por fase, tipo, año, estado y búsqueda por título en inglés y español (con y sin tildes).
  4. Flujo completo de `▶ Modo Test` (`Todos`, `Solo películas`, `Solo series`, `Atrás`, `Repetir`, `Cerrar`) y atajos de teclado en escritorio (`↑` Visto, `↓` No visto, `←` Atrás, `Esc` Cerrar).
  5. Botón `Reset` y adaptación responsive en escritorio y móvil.

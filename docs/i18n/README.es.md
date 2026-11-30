<!-- i18n-source: README.md @ 9617bab818fb -->

# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../../LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

[English](../../README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Español** · [Português (BR)](README.pt-BR.md) · [Français](README.fr.md) · [Deutsch](README.de.md)

> **Rachis** — *La columna vertebral ligera y viva para codebases impulsados por IA.*
>
> Una pluma no vuela por ser pesada, sino gracias a su raquis. Mantén tus specs finas como el papel, deja que el código y los tests guarden la verdad, y entrega sin que las specs se desvíen.

Rachis es un pequeño conjunto de **agent skills** (formato estándar `SKILL.md`, instalables con `npx skills`) más un **script de Node.js sin dependencias**. Juntos ofrecen a los equipos de ingeniería un flujo de desarrollo con IA ligero y consciente de las specs, que funciona sobre **codebases existentes y de larga vida (brownfield)**, no solo en demos greenfield.

Funciona con cualquier CLI de programación con IA que soporte agent skills: Claude Code, Codex, Gemini CLI, Kiro y otros.

---

## El nombre

**Rachis** (`/ˈreɪ.kɪs/`, *REI-kis*; en español, «raquis») significa tanto la **columna vertebral** en anatomía como el **eje central de una pluma**.

- **Como el raquis de una pluma**, es fino y ligero, pero es el eje que soporta la carga y mantiene unida toda la estructura. Compáralo con los documentos de especificación tradicionales, que no hacen más que engordar.
- **Como una columna vertebral**, es flexible (no está atada a ramas y crece de forma incremental) y tiene nervios: `git diff` le permite percibir cuándo el código y las specs dejan de estar sincronizados.

## ¿Por qué otro flujo de specs?

| Herramienta | Enfoque | Fortalezas | Lo que aborda Rachis |
| :--- | :--- | :--- | :--- |
| [`mattpocock/skills`](https://github.com/mattpocock/skills) | Hábitos de ingeniería como skills (p. ej. `grill-me`) | Costo de adopción muy bajo, eliges lo que quieras, excelente alineación de requisitos | Sin memoria a largo plazo a nivel de sistema; sin una fuente de verdad arquitectónica a medida que el proyecto crece |
| [`github/spec-kit`](https://github.com/github/spec-kit) | Pipeline de specs pesado (`specs/NNN-feature/` + gates estrictos) | Proceso 0→1 riguroso con gates de revisión explícitos | Mucha ceremonia incluso para cambios pequeños; `1 branch = 1 feature`; las carpetas de features se acumulan y se pudren una vez entregadas |
| [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) | Doble vía (`specs/` + `changes/` + `changes/archive/`) | Evolución de specs basada en deltas para brownfield | Depende de una comparación semántica puramente textual sin salvaguardas deterministas; las specs tienden a inflarse y a desviarse del código |

Rachis apunta a cuatro problemas concretos:

1. **Se acabaron las carpetas de features que se pudren.** Los tickets son de vida corta; las capacidades del sistema (dominios y flujos) son de vida larga. Las specs se organizan por capacidad y se actualizan en su lugar, nunca se acumulan por fecha o número.
2. **Nada de procesos pesados para cambios pequeños.** Un único punto de entrada clasifica el trabajo en solo dos niveles, `Small` y `Large`.
3. **Sin atarse a las ramas de git.** Una rama puede llevar varias tareas en curso; avanza cualquiera de ellas, en cualquier orden y en cualquier sesión.
4. **Menos desvío entre spec y código.** El código y los tests guardan la verdad de la implementación. El Markdown se reduce a una *Living Spec* fina como el papel, que se mantiene alineada mediante un script determinista más un paso de juicio del LLM.

## Cómo funciona: tres capas de verdad

```text
your-project/
├── specs/                  # PERMANENTE — Living Specs finas como el papel, crecen bajo demanda
│   ├── index.json          #   generado por el script, nunca se edita a mano
│   ├── domains/            #   límite de capacidades de un módulo
│   │   └── auth.md
│   └── flows/              #   flujos de negocio entre módulos
│       └── checkout.md
├── .ai/
│   └── wip/                # TEMPORAL — una card por tarea Large, se hace commit para el traspaso,
│       ├── fix-oauth-retry.md   se borra al terminar
│       └── add-export-csv.md
└── src/ & tests/           # DETALLE — algoritmos, esquemas, tipos, comportamiento
```

| Capa | Vive en | Contiene | Duración |
| :--- | :--- | :--- | :--- |
| **Verdad de detalle** | `src/`, `tests/` | Algoritmos, funciones internas, esquemas y tipos completos | Lo que dure el código |
| **Living Spec** | `specs/` | Límites actuales, invariantes, contratos externos, decisiones clave (el porqué) | Permanente, se actualiza en su lugar |
| **Memoria de trabajo** | `.ai/wip/<task-id>.md` | Requisitos → análisis técnico → diseño → tareas → notas de implementación | Hasta `rachis-finish` |

Decisiones de diseño clave:

- **Adopción perezosa.** No hay un escaneo inicial de todo el proyecto. Cuando tocas un módulo valioso sin spec, `rachis-sync` te pregunta con suavidad si merece su primera Living Spec.
- **Taxonomía plana, índice generado.** Solo existen `specs/domains/` y `specs/flows/`. Cada spec declara globs de `scope` y un `summary` en su frontmatter. `specs/index.json` se genera, así que la IA puede encontrar las 1–2 specs correctas a bajo costo.
- **Avisos suaves, no gates estrictos.** Cuando el código cambia pero su spec no, `rachis-sync` lee el diff real y te dice si la spec realmente necesita actualizarse. Nunca bloquea un commit.

## Inicio rápido

Requisitos: **Node.js 18+** y **git**. Nada más; el script no tiene dependencias de npm.

```bash
# Install all five skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

Luego, en tu CLI de programación con IA:

```text
> rachis start: agrega exportación a CSV en la página del informe mensual
```

No hay paso de inicialización ni configuración. `specs/` y `.ai/wip/` aparecen la primera vez que se necesitan.

## Las cinco skills

| Skill | Rol | ¿Incluye el script? |
| :--- | :--- | :---: |
| **`rachis-grill`** | Interrogador independiente de requisitos y diseño. Como máximo 2–3 preguntas críticas por ronda, investiga el código antes de preguntar, saca a la luz contradicciones y se detiene en cuanto todo queda claro. | — |
| **`rachis-start`** | Punto de entrada único. Evalúa el radio de impacto y propone **Small** (hazlo directamente, con tests) o **Large** (crea una WIP card y ejecuta el análisis de requisitos). Tú confirmas o cambias la decisión. | ✓ |
| **`rachis-next`** | Lista todas las WIP cards en curso (independientemente de la rama), de la más reciente a la más antigua, y propone la más probable: la card en la que se trabajó en la rama actual o, si no, la tocada más recientemente. Carga solo esa card y sus specs relacionadas, y la avanza una etapa. También puede pausar una card. | ✓ |
| **`rachis-sync`** | Regenera el índice, mapea los archivos modificados a specs y evalúa el desvío a partir del `git diff` real: o bien «no hace falta cambiar la spec», o bien una propuesta de edición mínima. Ofrece primeras specs para módulos valiosos sin cobertura. | ✓ |
| **`rachis-finish`** | Verifica el checklist y los tests, sincroniza las specs solo con los cambios de esta tarea (moviendo las decisiones duraderas de la card a la spec), borra la card y redacta el resumen del commit/PR. También puede abandonar una tarea. | ✓ |

Las tareas Large pasan por cinco etapas, cada una registrada en su WIP card:

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## Flujos de trabajo típicos

### Small: un hotfix

```text
you    > rachis start: la página de login muestra un error obsoleto tras un reintento exitoso
agent  > Triage: Small — un solo componente en src/auth/, sin cambios de contrato ni de invariantes. Responde "large" para cambiarlo.
you    > ok
agent  > (corrige el bug, agrega un test de regresión, ejecuta los tests)
         Listo. ¿Ejecuto rachis-sync para una revisión rápida de specs?
you    > rachis sync
agent  > auth: corrección de bug que restaura el comportamiento documentado — no hace falta cambiar la spec.
```

Sin WIP card, sin ceremonia.

### Large: una feature a lo largo de varias sesiones

```text
you    > rachis start: permitir a los usuarios exportar cualquier informe como CSV
agent  > Triage: Large — nueva capacidad que abarca reports/ y storage/, agrega un tipo de job.
you    > adelante
agent  > Creado .ai/wip/add-export-csv.md (etapa 1-requirements).
         Primero dos preguntas:
         1. ¿Tamaño máximo de exportación? Por encima de ~50k filas haría streaming a object storage y enviaría un enlace por correo (recomendado) …
         2. ¿Las exportaciones deben respetar los permisos por columna de quien las ve, o los del dueño del informe? …
         … (una o dos rondas) …
         Requisitos registrados. ¿Continúo con el análisis técnico?

  — al día siguiente, quizá un compañero, quizá otra rama —

you    > rachis next
agent  > En curso: ★ add-export-csv (2-tech, 0/0), fix-oauth-retry (5-implement, 3/5).
         ¿Sigo con add-export-csv (en esta rama, tocada ayer)? O nombra otra.
you    > sí
agent  > (analiza el código, registra puntos de impacto y riesgos) … ¿Avanzo a 3-design?
  …
you    > rachis finish
agent  > Las 6 tareas completas, tests en verde. Sincronización de specs contra origin/main:
           reports → actualizada: nuevo invariante "las exportaciones nunca incluyen columnas que quien las ve no puede ver"
           storage → no hace falta cambio (solo un helper interno)
         Borrado .ai/wip/add-export-csv.md.
         Commit sugerido: feat(reports): export reports as CSV …
```

### Varias tareas en una misma rama

`.ai/wip/` guarda un archivo por tarea, así que puedes ejecutar `rachis next` y elegir cualquiera de ellas. Una rama puede llevar una feature más un fix relacionado, y una tarea puede sobrevivir a la rama en la que empezó. Como se hace commit de las cards, el traspaso es simplemente `git pull`, y quienes revisan el PR pueden leer el contexto de diseño junto al código.

Cada card registra las ramas en las que se trabajó y, desde la etapa 2, un `scope` de globs de código. `rachis next` usa la lista de ramas solo para proponer una opción por defecto (tú sigues confirmando), y `rachis finish` usa `scope` para sincronizar las specs solo con los cambios de esta tarea, no con todos los cambios de la rama. Aparca una card con "pause `<task>`" o descártala con `rachis finish`. Las cards inactivas durante más de 14 días se marcan.

## Disciplina de la Living Spec

Una Living Spec es **fina como el papel a propósito**. Las reglas, aplicadas por `rachis-sync` y `rachis-finish`:

- **80–120 líneas, límite flexible.** Si es más larga, se filtraron detalles de implementación o el dominio debería dividirse.
- **Prohibido:** nombres de funciones/clases/métodos privados internos, algoritmos paso a paso o flujo de control, código pegado, esquemas completos de BD o definiciones de tipos completas. En su lugar, apunta a archivos (`src/auth/types.ts`).
- **Solo en presente.** Reescribe en su lugar; borra lo que ya no sea cierto. El historial vive en git.
- **Los invariantes deberían tener tests.** Idealmente, cada invariante nombra el test que lo protege.

```markdown
---
id: auth
type: domain          # domain | flow
summary: "Authenticates users and manages sessions and lockout."
scope:
  - "src/auth/**"
  - "src/middleware/require-auth.*"
---

# Auth

## 1. Purpose & Boundaries
- **Owns**: login, session lifecycle, lockout policy
- **Does NOT own**: authorization rules (→ `permissions`), user profiles (→ `users`)

## 2. Invariants
- 5 consecutive failed logins lock the account for 15 minutes. — `tests/auth/lockout.test.ts`

## 3. External Contracts
- **Code pointers**: `src/auth/routes.ts`, `src/auth/types.ts`
- **Events / Integration**: emits `user.locked`

## 4. Key Decisions (Why / ADR)
- **Server-side sessions over JWT**: instant revocation was required for lockout.
```

Los globs de `scope` están **anclados a la raíz del proyecto**: `src/auth/**` coincide con archivos a cualquier profundidad bajo `src/auth/`, `*.ts` solo coincide con archivos de la raíz, `**/*.ts` coincide en cualquier lugar, `?` coincide con un carácter, y una `/` final equivale a `/**`.

Los títulos de sección, las claves del frontmatter y los valores de enum se mantienen en inglés, porque el script los lee. Todo lo demás se escribe en el idioma de tu equipo; las skills responden en el idioma que uses.

## El script: `rachis-tool.mjs`

Las skills lo llaman por ti, pero también puedes ejecutarlo directamente. Necesita Node 18+, ESM y ninguna dependencia. La salida es siempre JSON por stdout; los errores van a stderr con un código de salida distinto de cero.

```bash
node rachis-tool.mjs index  [--root <dir>]                 # regenerate specs/index.json
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>] [--task <id>]  # map changes → specs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`** combina los cambios del working tree, los staged y los untracked, más `<ref>...HEAD` cuando se pasa `--base`. Maneja repos nuevos sin commits, renombres (cuentan ambas rutas), nombres de archivo no ASCII y `--root` apuntando a un paquete dentro de un monorepo. Siempre evalúa contra un índice nuevo en memoria y reporta `index_stale` si el archivo en disco está desactualizado. Con `--task <id>`, solo se mapean los cambios que coinciden con los globs de `scope` de esa WIP card; el resto se lista en `out_of_task_files`.

```json
{
  "base": "main",
  "task": null,
  "has_commits": true,
  "specs_exist": true,
  "index_stale": false,
  "changed_files": ["src/auth/login.ts", "src/utils/date.ts"],
  "drift_candidates": [
    { "id": "auth", "spec_path": "specs/domains/auth.md", "matched_files": ["src/auth/login.ts"] }
  ],
  "synced_specs": [],
  "uncovered_files": ["src/utils/date.ts"],
  "changed_specs": [],
  "out_of_task_files": []
}
```

**`status`** lee el frontmatter de `.ai/wip/*.md` y cuenta las casillas bajo `## 4. Task Breakdown`. Las cards se ordenan primero las activas y luego por `last_activity` (la hora del archivo si la card tiene cambios sin commit; si no, la hora de su último commit). `suggested` es la card activa en la rama actual o, si no, la activa más reciente. `--all-refs` añade `ids_elsewhere`: ids de cards que solo existen en otras ramas locales o remotas.

```json
{
  "count": 1,
  "current_branch": "feat/export",
  "suggested": "add-export-csv",
  "tasks": [
    {
      "id": "add-export-csv",
      "title": "Export report as CSV",
      "stage": "5-implement",
      "state": "active",
      "related_specs": ["reports"],
      "branches": ["feat/export"],
      "scope": ["src/reports/**", "src/storage/export.*"],
      "updated_at": "2026-11-30",
      "last_activity": "2026-11-30T09:12:44.000Z",
      "idle_days": 0,
      "stale": false,
      "on_current_branch": true,
      "path": ".ai/wip/add-export-csv.md",
      "tasks_done": 4,
      "tasks_total": 6
    }
  ]
}
```

**`index`** escribe `specs/index.json` ordenado por `id`, sin marcas de tiempo, y solo lo reescribe cuando cambia el contenido. Cuando tus compañeros lo ejecutan, nunca generan diffs ruidosos.

## Compromisos (por diseño)

- **Disciplina antes que imposición.** La detección de desvío es un aviso suave, no un gate de CI. Mantenerse sincronizado depende de ejecutar `rachis-sync` / `rachis-finish` antes de los PR. Más adelante podría llegar un modo opcional de gate en CI.
- **Mapeo a nivel de ruta.** `scope` usa globs de rutas de archivo, no análisis de AST: funciona con cualquier lenguaje y no necesita dependencias, pero por sí solo no distingue un refactor de un cambio de comportamiento. Ese juicio queda en manos del LLM, que lee el `git diff` real en `rachis-sync`.
- **Fino por diseño.** Rachis no genera documentación exhaustiva. Si necesitas referencias de API completas, genéralas a partir del código.

## Estructura del repositorio y desarrollo

```text
rachis/
├── src/rachis-tool.mjs          # única fuente de verdad del script
├── templates/                   # única fuente de verdad de las plantillas
├── scripts/sync-dist.mjs        # copia el script y las plantillas en cada skill
├── scripts/check-i18n.mjs       # mantiene los READMEs traducidos estructuralmente sincronizados
├── tests/                       # suites de node:test (repos git temporales reales)
├── docs/i18n/                   # READMEs traducidos
└── skills/rachis-*/             # skills autocontenidas (SKILL.md, scripts/, references/)
```

Cada skill debe funcionar cuando se instala sola, así que el script y las plantillas se **copian** en cada skill que los necesita, en lugar de referenciarse entre skills. Edita solo `src/` y `templates/`, y luego:

```bash
npm run sync         # copy into skills/*/scripts and skills/*/references
npm test             # full suite, including a byte-for-byte check that every copy matches its source
npm run i18n:check   # translated READMEs match the English structure; warns if one is outdated
```

## Contribuir

Las contribuciones son bienvenidas, incluidas nuevas traducciones. Lee [CONTRIBUTING.md](../../CONTRIBUTING.md) y nuestro [Código de conducta](../../CODE_OF_CONDUCT.md). Para reportar una vulnerabilidad, consulta [SECURITY.md](../../SECURITY.md). Las notas de versión están en [CHANGELOG.md](../../CHANGELOG.md).

## Licencia

[MIT](../../LICENSE)

<!-- i18n-source: README.md @ 9617bab818fb -->

# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../../LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

[English](../../README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português (BR)](README.pt-BR.md) · **Français** · [Deutsch](README.de.md)

> **Rachis** — *La colonne vertébrale vivante et légère des codebases pilotées par l'IA.*
>
> Une plume ne vole pas parce qu'elle est lourde, mais grâce à son rachis. Gardez vos specs fines comme du papier, laissez le code et les tests porter la vérité, et livrez sans dérive des specs.

Rachis est une petite suite d'**agent skills** (format standard `SKILL.md`, installables avec `npx skills`) accompagnée d'un **script Node.js sans aucune dépendance**. Ensemble, ils offrent aux équipes d'ingénierie un workflow de développement assisté par IA, léger et conscient des specs, qui fonctionne sur des **codebases existantes et de longue durée (brownfield)**, et pas seulement sur des démos greenfield.

Il fonctionne avec n'importe quelle CLI de code IA prenant en charge les agent skills : Claude Code, Codex, Gemini CLI, Kiro, et d'autres.

---

## Le nom

**Rachis** (`/ˈreɪ.kɪs/`, *RAY-kis*) désigne à la fois la **colonne vertébrale** en anatomie et l'**axe central d'une plume**.

- **Comme le rachis d'une plume**, il est fin et léger, et pourtant c'est l'axe porteur qui maintient toute la structure. À comparer avec les documents de spec traditionnels, qui ne font que s'épaissir.
- **Comme une colonne vertébrale**, il est souple (non lié aux branches, il grandit de façon incrémentale) et il a des nerfs : `git diff` lui permet de sentir quand le code et les specs se désynchronisent.

## Pourquoi encore un workflow de spec ?

| Outil | Approche | Points forts | Ce que Rachis résout |
| :--- | :--- | :--- | :--- |
| [`mattpocock/skills`](https://github.com/mattpocock/skills) | Des habitudes d'ingénierie sous forme de skills (par ex. `grill-me`) | Coût d'adoption très faible, à la carte, excellent alignement sur les besoins | Aucune mémoire à long terme au niveau système ; aucune source de vérité architecturale à mesure que le projet grandit |
| [`github/spec-kit`](https://github.com/github/spec-kit) | Pipeline de spec lourd (`specs/NNN-feature/` + gates stricts) | Processus 0→1 rigoureux avec des étapes de revue explicites | Cérémonial lourd même pour de petits changements ; `1 branch = 1 feature` ; les dossiers de feature s'accumulent et pourrissent une fois livrés |
| [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) | Double piste (`specs/` + `changes/` + `changes/archive/`) | Évolution des specs par deltas, adaptée au brownfield | Repose uniquement sur une comparaison sémantique textuelle sans garde-fous déterministes ; les specs ont tendance à gonfler et à s'éloigner du code |

Rachis s'attaque à quatre problèmes concrets :

1. **Fini les dossiers de feature qui pourrissent.** Les tickets sont éphémères ; les capacités du système (domaines et flux) sont durables. Les specs sont organisées par capacité et mises à jour sur place, jamais empilées par date ou par numéro.
2. **Pas de processus lourd pour les petits changements.** Un point d'entrée unique trie le travail en seulement deux niveaux, `Small` et `Large`.
3. **Pas lié aux branches git.** Une branche peut porter plusieurs tâches en cours ; faites avancer n'importe laquelle, dans n'importe quel ordre, dans n'importe quelle session.
4. **Moins de dérive entre spec et code.** Le code et les tests portent la vérité de l'implémentation. Le Markdown se réduit à une *Living Spec* fine comme du papier, maintenue alignée par un script déterministe complété d'une étape de jugement par LLM.

## Fonctionnement : trois couches de vérité

```text
your-project/
├── specs/                  # PERMANENT — Living Specs fines comme du papier, créées à la demande
│   ├── index.json          #   généré par le script, jamais édité à la main
│   ├── domains/            #   le périmètre de capacités d'un module
│   │   └── auth.md
│   └── flows/              #   flux métier transverses aux modules
│       └── checkout.md
├── .ai/
│   └── wip/                # TEMPORAIRE — une carte par tâche Large, commitée pour la passation,
│       ├── fix-oauth-retry.md   supprimée à la fin
│       └── add-export-csv.md
└── src/ & tests/           # DÉTAIL — algorithmes, schémas, types, comportement
```

| Couche | Emplacement | Contenu | Durée de vie |
| :--- | :--- | :--- | :--- |
| **Vérité de détail** | `src/`, `tests/` | Algorithmes, fonctions internes, schémas et types complets | Aussi longtemps que le code |
| **Living Spec** | `specs/` | Périmètres actuels, invariants, contrats externes, décisions clés (le pourquoi) | Permanente, mise à jour sur place |
| **Mémoire de travail** | `.ai/wip/<task-id>.md` | Besoins → analyse technique → conception → tâches → notes d'implémentation | Jusqu'à `rachis-finish` |

Choix de conception clés :

- **Adoption progressive.** Aucun scan préalable de tout le projet. Quand vous touchez un module important sans spec, `rachis-sync` vous demande gentiment s'il mérite sa première Living Spec.
- **Taxonomie plate, index généré.** Il n'y a que `specs/domains/` et `specs/flows/`. Chaque spec déclare des globs `scope` et un `summary` dans son frontmatter. `specs/index.json` est généré, ce qui permet à l'IA de trouver à moindre coût la ou les 1–2 specs pertinentes.
- **Avertissements souples, pas de blocages.** Quand le code change mais pas sa spec, `rachis-sync` lit le vrai diff et vous dit si la spec a réellement besoin d'une mise à jour. Il ne bloque jamais un commit.

## Démarrage rapide

Prérequis : **Node.js 18+** et **git**. Rien d'autre ; le script n'a aucune dépendance npm.

```bash
# Install all five skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

Ensuite, dans votre CLI de code IA :

```text
> rachis start: ajouter l'export CSV à la page du rapport mensuel
```

Pas d'étape d'initialisation ni de configuration. `specs/` et `.ai/wip/` apparaissent la première fois qu'on en a besoin.

## Les cinq skills

| Skill | Rôle | Embarque le script ? |
| :--- | :--- | :---: |
| **`rachis-grill`** | Interrogateur autonome des besoins et de la conception. Au plus 2–3 questions critiques par tour, examine le code avant de demander, fait ressortir les contradictions, s'arrête dès que tout est clair. | — |
| **`rachis-start`** | Point d'entrée unique. Évalue le rayon d'impact et propose **Small** (on le fait directement, avec des tests) ou **Large** (création d'une WIP card, analyse des besoins). Vous confirmez ou corrigez. | ✓ |
| **`rachis-next`** | Liste toutes les WIP cards en cours (indépendamment de la branche), de la plus récente à la plus ancienne, et propose la plus probable : la carte travaillée sur la branche courante, sinon la dernière modifiée. Ne charge que cette carte et ses specs associées, et la fait avancer d'une étape. Peut aussi mettre une carte en pause. | ✓ |
| **`rachis-sync`** | Régénère l'index, associe les fichiers modifiés aux specs et évalue la dérive à partir du vrai `git diff` : soit « aucun changement de spec nécessaire », soit une proposition de modification minimale. Propose des premières specs pour les modules importants non couverts. | ✓ |
| **`rachis-finish`** | Vérifie la checklist et les tests, synchronise les specs avec les seuls changements de cette tâche (en déplaçant les décisions durables de la carte vers la spec), supprime la carte et rédige le résumé de commit/PR. Peut aussi abandonner une tâche. | ✓ |

Les tâches Large passent par cinq étapes, chacune consignée dans sa WIP card :

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## Workflows types

### Small : un hotfix

```text
you    > rachis start: la page de connexion affiche une erreur périmée après une nouvelle tentative réussie
agent  > Tri : Small — un seul composant dans src/auth/, aucun changement de contrat ni d'invariant. Répondez « large » pour forcer.
you    > ok
agent  > (corrige le bug, ajoute un test de non-régression, lance les tests)
         Terminé. Lancer rachis-sync pour une vérification rapide des specs ?
you    > rachis sync
agent  > auth : correctif rétablissant le comportement documenté — aucun changement de spec nécessaire.
```

Pas de WIP card, pas de cérémonial.

### Large : une feature sur plusieurs sessions

```text
you    > rachis start: permettre aux utilisateurs d'exporter n'importe quel rapport en CSV
agent  > Tri : Large — nouvelle capacité couvrant reports/ et storage/, ajoute un type de job.
you    > vas-y
agent  > Création de .ai/wip/add-export-csv.md (étape 1-requirements).
         D'abord deux questions :
         1. Taille maximale d'export ? Au-delà de ~50k lignes, je streamerais vers un object storage et enverrais un lien par e-mail (recommandé) …
         2. Les exports doivent-ils respecter les permissions par colonne de la personne qui consulte, ou celles du propriétaire du rapport ? …
         … (un ou deux tours) …
         Besoins consignés. Passer à l'analyse technique ?

  — le lendemain, peut-être un collègue, peut-être une autre branche —

you    > rachis next
agent  > En cours : ★ add-export-csv (2-tech, 0/0), fix-oauth-retry (5-implement, 3/5).
         Continuer add-export-csv (sur cette branche, modifiée hier) ? Ou nommez-en une autre.
you    > oui
agent  > (analyse le code, consigne les points d'impact et les risques) … Passer à 3-design ?
  …
you    > rachis finish
agent  > Les 6 tâches sont terminées, tests au vert. Synchronisation des specs par rapport à origin/main :
           reports → mise à jour : nouvel invariant « les exports n'incluent jamais de colonnes que la personne qui consulte ne peut pas voir »
           storage → aucun changement nécessaire (helper interne uniquement)
         Suppression de .ai/wip/add-export-csv.md.
         Commit suggéré : feat(reports): export reports as CSV …
```

### Plusieurs tâches sur une même branche

`.ai/wip/` contient un fichier par tâche : vous pouvez donc lancer `rachis next` et choisir n'importe laquelle. Une branche peut porter une feature plus un correctif associé, et une tâche peut survivre à la branche sur laquelle elle a commencé. Comme les cartes sont commitées, la passation se résume à un `git pull`, et les reviewers de PR peuvent lire le contexte de conception à côté du code.

Chaque carte enregistre les branches sur lesquelles elle a été travaillée et, à partir de l'étape 2, un `scope` de globs de code. `rachis next` n'utilise la liste des branches que pour proposer un choix par défaut (vous confirmez toujours), et `rachis finish` utilise `scope` pour ne synchroniser les specs qu'avec les changements de cette tâche, et non avec tous les changements de la branche. Mettez une carte de côté avec « pause `<task>` », ou abandonnez-la avec `rachis finish`. Les cartes inactives depuis plus de 14 jours sont signalées.

## La discipline Living Spec

Une Living Spec est **volontairement fine comme du papier**. Les règles, appliquées par `rachis-sync` et `rachis-finish` :

- **80–120 lignes, limite souple.** Au-delà, c'est que des détails d'implémentation se sont glissés, ou que le domaine devrait être découpé.
- **Interdit :** noms de fonctions/classes internes ou de méthodes privées, algorithmes pas à pas ou flot de contrôle, code collé, schémas de base de données complets ou définitions de types complètes. Pointez plutôt vers les fichiers (`src/auth/types.ts`).
- **Présent uniquement.** Réécrivez sur place ; supprimez ce qui n'est plus vrai. L'historique vit dans git.
- **Les invariants devraient être testés.** Idéalement, chaque invariant nomme le test qui le garantit.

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

Les globs `scope` sont **ancrés à la racine du projet** : `src/auth/**` correspond aux fichiers à n'importe quelle profondeur sous `src/auth/`, `*.ts` uniquement aux fichiers à la racine, `**/*.ts` à n'importe quel endroit, `?` correspond à un seul caractère, et un `/` final signifie `/**`.

Les titres de section, les clés du frontmatter et les valeurs d'énumération restent en anglais, car le script les lit. Tout le reste est rédigé dans la langue de votre équipe ; les skills répondent dans la langue que vous utilisez.

## Le script : `rachis-tool.mjs`

Les skills l'appellent pour vous, mais vous pouvez aussi l'exécuter directement. Il nécessite Node 18+, est en ESM et n'a aucune dépendance. La sortie est toujours du JSON sur stdout ; les erreurs vont sur stderr avec un code de sortie non nul.

```bash
node rachis-tool.mjs index  [--root <dir>]                 # regenerate specs/index.json
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>] [--task <id>]  # map changes → specs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`** combine les changements de l'arbre de travail, indexés (staged) et non suivis, plus `<ref>...HEAD` lorsque `--base` est fourni. Il gère les dépôts neufs sans commit, les renommages (les deux chemins comptent), les noms de fichiers non ASCII, et un `--root` pointant vers un package au sein d'un monorepo. Il évalue toujours par rapport à un index en mémoire tout frais et signale `index_stale` si le fichier sur disque est obsolète. Avec `--task <id>`, seuls les changements correspondant aux globs `scope` de cette WIP card sont mappés ; les autres sont listés dans `out_of_task_files`.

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

**`status`** lit le frontmatter de `.ai/wip/*.md` et compte les cases à cocher sous `## 4. Task Breakdown`. Les cartes sont triées actives d'abord, puis par `last_activity` (date du fichier si la carte a des changements non commités, sinon date de son dernier commit). `suggested` est la carte active sur la branche courante, sinon la carte active la plus récente. `--all-refs` ajoute `ids_elsewhere` : les ids de cartes qui n'existent que sur d'autres branches locales ou distantes.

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

**`index`** écrit `specs/index.json` trié par `id`, sans horodatage, et ne le réécrit que si le contenu change. Les membres de l'équipe qui l'exécutent ne produisent jamais de diffs parasites.

## Compromis (assumés)

- **La discipline plutôt que la contrainte.** La détection de dérive est un avertissement souple, pas un gate de CI. Rester synchronisé suppose de lancer `rachis-sync` / `rachis-finish` avant les PR. Un mode gate de CI optionnel pourrait arriver plus tard.
- **Association au niveau des chemins.** `scope` utilise des globs de chemins de fichiers, pas d'analyse d'AST : cela fonctionne avec n'importe quel langage et ne nécessite aucune dépendance, mais ne permet pas à lui seul de distinguer un refactoring d'un changement de comportement. Ce jugement est laissé au LLM qui lit le vrai `git diff` dans `rachis-sync`.
- **Fin par conception.** Rachis ne générera pas de documentation exhaustive. Si vous avez besoin de références d'API complètes, générez-les à partir du code.

## Organisation du dépôt et développement

```text
rachis/
├── src/rachis-tool.mjs          # source de vérité unique du script
├── templates/                   # source de vérité unique des templates
├── scripts/sync-dist.mjs        # copie le script et les templates dans chaque skill
├── scripts/check-i18n.mjs       # garde les README traduits structurellement synchronisés
├── tests/                       # suites node:test (vrais dépôts git temporaires)
├── docs/i18n/                   # README traduits
└── skills/rachis-*/             # skills autonomes (SKILL.md, scripts/, references/)
```

Chaque skill doit fonctionner lorsqu'il est installé seul : le script et les templates sont donc **copiés** dans chaque skill qui en a besoin, plutôt que référencés d'un skill à l'autre. Ne modifiez que `src/` et `templates/`, puis :

```bash
npm run sync         # copy into skills/*/scripts and skills/*/references
npm test             # full suite, including a byte-for-byte check that every copy matches its source
npm run i18n:check   # translated READMEs match the English structure; warns if one is outdated
```

## Contribuer

Les contributions sont les bienvenues, y compris de nouvelles traductions. Merci de lire [CONTRIBUTING.md](../../CONTRIBUTING.md) et notre [Code de conduite](../../CODE_OF_CONDUCT.md). Pour signaler une vulnérabilité, consultez [SECURITY.md](../../SECURITY.md). Les notes de version se trouvent dans [CHANGELOG.md](../../CHANGELOG.md).

## Licence

[MIT](../../LICENSE)

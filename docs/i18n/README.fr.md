<!-- i18n-source: README.md @ 262f1c635822 -->

# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../../LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

[English](../../README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português (BR)](README.pt-BR.md) · **Français** · [Deutsch](README.de.md)

> **Rachis** — *La colonne vertébrale vivante et légère des codebases pilotées par l'IA.*
>
> Une plume ne vole pas parce qu'elle est lourde, mais grâce à son rachis. Gardez vos specs fines comme du papier, laissez le code et les tests porter la vérité, et livrez sans dérive des specs.

Rachis est une petite suite d'**agent skills** (format standard `SKILL.md`, installables avec `npx skills`) accompagnée d'un **script Node.js sans aucune dépendance**. Ensemble, ils offrent aux équipes d'ingénierie un workflow de développement assisté par IA, léger et conscient des specs, qui fonctionne sur des **codebases existantes et de longue durée (brownfield)**, et pas seulement sur des démos greenfield.

Il fonctionne avec n'importe quelle CLI de code IA prenant en charge les agent skills : Claude Code, Codex, Gemini CLI, Kiro, et d'autres.

---

## Démarrage rapide

Prérequis : **Node.js 18+** et **git**. Rien d'autre ; le script n'a aucune dépendance npm.

```bash
# Install all six skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Non-interactive (CI, or an agent running the install): accept the defaults
npx -y skills add nickhuangcyh/rachis -y

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

Ensuite, dans votre CLI de code IA :

```text
> rachis start: ajouter l'export CSV à la page du rapport mensuel
```

Après l'installation, redémarrez (ou rechargez) la session de votre CLI IA pour qu'elle prenne en compte les nouveaux skills. Une installation au niveau du projet écrit `.agents/skills/rachis-*` et `skills-lock.json` : commitez les deux pour que vos coéquipiers disposent des mêmes skills. Impossible d'exécuter `npx`, ou le sandbox de votre agent ne peut pas écrire à cet endroit ? Chaque dossier `skills/rachis-*` de ce dépôt est autonome : copier ceux que vous voulez dans le répertoire de skills de votre agent fonctionne aussi.

Pas d'étape d'initialisation ni de configuration. `specs/` et `.ai/wip/` apparaissent la première fois qu'on en a besoin. Vous ne savez pas si votre changement est Small ou Large ? Pas besoin de trancher : `rachis start` propose un niveau, que vous confirmez ou modifiez.

## Commandes du quotidien

Parlez simplement à votre agent. Ces phrases déclenchent les skills :

| Vous voulez… | Dites |
| :--- | :--- |
| Démarrer un nouveau travail | `rachis start: <what you want>` |
| Reprendre une tâche en cours | `rachis next` (ou `rachis next <task>`) |
| Mettre une tâche de côté | `pause <task>` |
| Vérifier si les specs ont dérivé du code | `rachis sync` |
| Boucler une tâche et préparer la PR | `rachis finish` |
| Abandonner une tâche que vous ne ferez pas | `rachis finish`, puis indiquez que vous l'abandonnez |
| Repérer les specs qui ont dérivé sans que personne ne s'en aperçoive | `audit specs` |
| Comprendre un module sans tout lire | `rachis explain <module or question>` |
| Clarifier une idée ou un ticket flou | `grill me: <idea>` |

## Workflows types

### Small : un hotfix

```text
you    > rachis start: la page de connexion affiche une erreur périmée après une nouvelle tentative réussie
agent  > Tri : Small — un seul composant dans src/auth/, aucun changement de contrat ni d'invariant. Dites « large » à tout moment pour basculer.
         (corrige le bug, ajoute un test de non-régression, lance les tests)
         Vérification des specs : auth — correctif rétablissant le comportement documenté, aucun changement de spec (reviewed → 2026-12-01).
```

Pas de WIP card, pas de cérémonial, pas de seconde commande. La vérification des specs se fait dans la foulée, et la mise à jour de `reviewed` atteste que quelqu'un a regardé.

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
           storage → aucun changement nécessaire (helper interne uniquement ; reviewed → 2026-12-01)
         Suppression de .ai/wip/add-export-csv.md.
         Commit suggéré : feat(reports): export reports as CSV …
```

### Rattraper la dérive passée entre les mailles du filet

Tous les changements ne passent pas par Rachis. Quelqu'un corrige un bug directement, un collègue modifie à la main, un autre outil touche au code. `audit` retrouve ces changements après coup :

```text
you    > audit specs
agent  > 2 specs sur 9 demandent votre attention :
           billing  stale   6 commits non revus depuis le 2026-09-14
           auth     broken  le glob scope src/session/** ne correspond à rien (code déplacé vers src/identity/)
         Revoir billing d'abord ?
you    > oui
agent  > (lit les 6 commits) billing → mise à jour : les remboursements passent désormais par l'API ledger (nouveau pointeur de contrat).
         reviewed → 2026-12-01. Commitez-le avec votre prochain changement, ou séparément.
```

### Plusieurs tâches sur une même branche

`.ai/wip/` contient un fichier par tâche : vous pouvez donc lancer `rachis next` et choisir n'importe laquelle. Une branche peut porter une feature plus un correctif associé, et une tâche peut survivre à la branche sur laquelle elle a commencé. Comme les cartes sont commitées, la passation se résume à un `git pull`, et les reviewers de PR peuvent lire le contexte de conception à côté du code.

Chaque carte enregistre les branches sur lesquelles elle a été travaillée et, à partir de l'étape 2, un `scope` de globs de code. `rachis next` n'utilise la liste des branches que pour proposer un choix par défaut (vous confirmez toujours), et `rachis finish` utilise `scope` pour ne synchroniser les specs qu'avec les changements de cette tâche, et non avec tous les changements de la branche. Mettez une carte de côté avec « pause `<task>` », ou abandonnez-la avec `rachis finish`. Les cartes inactives depuis plus de 14 jours sont signalées.

## Fonctionnement : trois couches de vérité

```text
your-project/
├── specs/                  # PERMANENT — Living Specs fines comme du papier, créées à la demande
│   ├── index.json          #   généré pour les agents, jamais édité à la main
│   ├── README.md           #   vue d'ensemble générée pour les humains, jamais éditée à la main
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
- **Taxonomie plate, index généré.** Il n'y a que `specs/domains/` et `specs/flows/`. Chaque spec déclare des globs `scope` et un `summary` dans son frontmatter. `specs/index.json` est généré, ce qui permet à l'IA de trouver à moindre coût la ou les 1–2 specs pertinentes, et `specs/README.md` est généré à côté comme vue d'ensemble d'une page destinée aux humains.
- **Avertissements souples, pas de blocages.** Quand le code change mais pas sa spec, `rachis-sync` lit le vrai diff et vous dit si la spec a réellement besoin d'une mise à jour. Il ne bloque jamais un commit.
- **Les revues laissent une trace.** Chaque verdict de sync, même « aucun changement nécessaire », met à jour la date `reviewed` de la spec. Le commit qui la porte devient le point de revue de la spec, et `audit` liste chaque commit ultérieur ayant modifié le `scope` de la spec. La dérive qui a contourné Rachis réapparaît plus tard au lieu de disparaître, et l'agent sait quand une spec est obsolète et doit être confrontée au code avant qu'on s'y fie.
- **Ne stocker que ce que le code ne peut pas dire ; dériver le reste à la demande.** Les specs contiennent les périmètres, les invariants, les contrats et les décisions. Quand un humain a besoin du *comment*, `rachis-explain` génère une explication pas à pas à partir de la spec et du code actuel, sans jamais l'enregistrer : elle ne peut donc pas devenir obsolète.

## Les six skills

| Skill | Rôle | Embarque le script ? |
| :--- | :--- | :---: |
| **`rachis-grill`** | Interrogateur autonome des besoins et de la conception. Au plus 2–3 questions critiques par tour, examine le code avant de demander, fait ressortir les contradictions, n'adopte jamais ses propres valeurs par défaut sans demander, et s'arrête dès que vous avez confirmé. | — |
| **`rachis-start`** | Point d'entrée unique. Évalue le rayon d'impact. **Small** démarre immédiatement (avec des tests) et se termine par une vérification des specs intégrée. **Large** attend votre feu vert, puis crée une WIP card et lance l'analyse des besoins. Un mot suffit pour forcer l'un ou l'autre. | ✓ |
| **`rachis-next`** | Liste toutes les WIP cards en cours (indépendamment de la branche), de la plus récente à la plus ancienne, et propose la plus probable : la carte travaillée sur la branche courante, sinon la dernière modifiée. Ne charge que cette carte et ses specs associées, et la fait avancer d'une étape. Peut aussi mettre une carte en pause. | ✓ |
| **`rachis-sync`** | Régénère l'index et la vue d'ensemble, associe les fichiers modifiés aux specs et évalue la dérive à partir du vrai `git diff` et des commits intervenus depuis la dernière revue de la spec : soit « aucun changement de spec nécessaire », soit une proposition de modification minimale, consignée dans la date `reviewed` de la spec. Répare les globs et pointeurs morts. Propose des premières specs pour les modules importants non couverts. Avec `audit specs`, liste chaque spec obsolète ou cassée et les remet à niveau une par une. | ✓ |
| **`rachis-finish`** | Vérifie la checklist et les tests, synchronise les specs avec les seuls changements de cette tâche (en déplaçant les décisions durables de la carte vers la spec), supprime la carte et rédige le résumé de commit/PR. Peut aussi abandonner une tâche. | ✓ |
| **`rachis-explain`** | Explication pas à pas en lecture seule, pour les humains. Part de la spec du module, vérifie avec `audit` si la spec est fiable, lit le code, puis explique le rôle, les points d'entrée, le flux principal, les invariants avec leurs tests et les décisions clés. Se termine par une **vérification des specs** listant tout écart entre spec et code. N'écrit jamais de fichiers. | ✓ |

Les tâches Large passent par cinq étapes, chacune consignée dans sa WIP card :

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## La discipline Living Spec

Une Living Spec est **volontairement fine comme du papier**. Les règles, appliquées par `rachis-sync` et `rachis-finish` :

- **80–120 lignes, limite souple.** Au-delà, c'est que des détails d'implémentation se sont glissés, ou que le domaine devrait être découpé.
- **Interdit :** noms de fonctions/classes internes ou de méthodes privées, algorithmes pas à pas ou flot de contrôle, code collé, schémas de base de données complets ou définitions de types complètes. Pointez plutôt vers les fichiers (`src/auth/types.ts`).
- **Présent uniquement.** Réécrivez sur place ; supprimez ce qui n'est plus vrai. L'historique vit dans git.
- **Les invariants devraient être testés.** Idéalement, chaque invariant nomme le test qui le garantit.
- **Les pointeurs sont vérifiables.** Écrivez les pointeurs de fichiers en code inline, relatifs à la racine du projet. `audit` signale les pointeurs et les globs `scope` qui ne correspondent plus à aucun fichier.
- **`reviewed` enregistre la dernière vérification.** Les skills y inscrivent l'heure locale (`YYYY-MM-DDTHH:MM`) à chaque verdict de sync, si bien qu'une seconde revue le même jour reste une vraie modification. Une valeur contenant seulement la date est toujours acceptée. Ne le modifiez pas à la main sans avoir réellement vérifié le code.

```markdown
---
id: auth
type: domain          # domain | flow
summary: "Authenticates users and manages sessions and lockout."
scope:
  - "src/auth/**"
  - "src/middleware/require-auth.*"
reviewed: 2026-11-30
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
4. **Moins de dérive entre spec et code.** Le code et les tests portent la vérité de l'implémentation. Le Markdown se réduit à une *Living Spec* fine comme du papier, maintenue alignée par un script déterministe complété d'une étape de jugement par LLM, avec une piste de revue qui rend visible après coup une sync oubliée.

## Compromis (assumés)

- **La discipline plutôt que la contrainte.** La détection de dérive est un avertissement souple, pas un gate de CI. Rester synchronisé suppose de lancer `rachis-sync` / `rachis-finish` (ou un `rachis-start` Small, qui synchronise dans la foulée) avant les PR. Ce qui est sauté ne disparaît pas pour autant : `audit` le liste dès que vous regardez, et `rachis-start` / `rachis-next` signalent une spec obsolète quand ils la chargent. Un mode gate de CI optionnel pourrait arriver plus tard.
- **Association au niveau des chemins.** `scope` utilise des globs de chemins de fichiers, pas d'analyse d'AST : cela fonctionne avec n'importe quel langage et ne nécessite aucune dépendance, mais ne permet pas à lui seul de distinguer un refactoring d'un changement de comportement. Ce jugement est laissé au LLM qui lit le vrai `git diff` dans `rachis-sync`.
- **Fin par conception.** Rachis ne générera pas de documentation exhaustive. Si vous avez besoin de références d'API complètes, générez-les à partir du code.

## Le script : `rachis-tool.mjs`

Les skills l'appellent pour vous, mais vous pouvez aussi l'exécuter directement : il n'y en a aucune copie à la racine de votre projet, utilisez donc celui qui se trouve dans n'importe quel dossier de skill installé. Il nécessite Node 18+, est en ESM et n'a aucune dépendance. La sortie est toujours du JSON sur stdout ; les erreurs vont sur stderr avec un code de sortie non nul.

```bash
# rachis-tool.mjs ships in every skill folder, e.g. .agents/skills/rachis-sync/scripts/rachis-tool.mjs
node rachis-tool.mjs index  [--root <dir>]                              # regenerate specs/index.json + specs/README.md
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>|auto] [--task <id>]  # map changes → specs
node rachis-tool.mjs audit  [--root <dir>] [--spec <id>[,<id>...]]       # spec health: unreviewed commits, dead refs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`** combine les changements de l'arbre de travail, indexés (staged) et non suivis, plus `<ref>...HEAD` lorsque `--base` est fourni. `--base auto` choisit la branche par défaut (`origin/HEAD`, puis `main`, puis `master`) et émet un avertissement s'il n'y en a aucune. Il gère les dépôts neufs sans commit, les renommages (les deux chemins comptent), les noms de fichiers non ASCII, et un `--root` pointant vers un package au sein d'un monorepo. Il évalue toujours par rapport à un index en mémoire tout frais et signale `index_stale` si le fichier sur disque est obsolète. Avec `--task <id>`, seuls les changements correspondant aux globs `scope` de cette WIP card sont mappés ; les autres sont listés dans `out_of_task_files`, et `task_card_changed` indique si la card elle-même a été modifiée (un changement d'exigences sans changement de code pour l'instant).
Les options qu'une sous-commande n'utilise pas (par ex. `status --base`) et les valeurs vides (`--base=`) sont rejetées avec le code de sortie 2.

<details>
<summary>Exemple de sortie</summary>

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

</details>

**`audit`** vérifie la santé de chaque spec. Le point de revue d'une spec est le dernier commit ayant touché le fichier de la spec (une modification non commitée est signalée par `anchor_state: "uncommitted"`, mais le point de revue reste sur la dernière version commitée jusqu'à ce qu'elle soit commitée, de sorte que les commits non revus ne disparaissent jamais). `unreviewed_commits` liste les commits ultérieurs ayant modifié un fichier du `scope` de la spec, du plus récent au plus ancien, avec un maximum de 30 (`truncated` indique s'il y en a davantage). Cela fonctionne sur n'importe quelle branche, y compris `main` après un merge. `dead_globs` désigne les globs `scope` qui ne correspondent à aucun fichier, suivi ou non, et `dead_pointers` les chemins de fichiers en code inline du corps de la spec qui n'existent pas. Chaque spec reçoit un `health` valant `ok`, `stale` (commits non revus) ou `broken` (références mortes). `--spec` limite la vérification aux ids indiqués.

<details>
<summary>Exemple de sortie</summary>

```json
{
  "has_commits": true,
  "specs_exist": true,
  "counts": { "ok": 0, "stale": 1, "broken": 0 },
  "specs": [
    {
      "id": "auth",
      "spec_path": "specs/domains/auth.md",
      "health": "stale",
      "reviewed": "2026-10-02",
      "anchor": "c14e5c11f4a5",
      "anchor_date": "2026-10-02T09:12:44+08:00",
      "anchor_state": "committed",
      "unreviewed_count": 1,
      "unreviewed_commits": [
        {
          "sha": "c0efe7b0972b",
          "date": "2026-11-18T14:05:40+08:00",
          "subject": "fix: unlock after password reset",
          "files": ["src/auth/lockout.ts"]
        }
      ],
      "truncated": false,
      "dead_globs": [],
      "dead_pointers": []
    }
  ]
}
```

</details>

**`status`** lit le frontmatter de `.ai/wip/*.md` et compte les cases à cocher sous `## 4. Task Breakdown`. Les cartes sont triées actives d'abord, puis par `last_activity` (date du fichier si la carte a des changements non commités, sinon date de son dernier commit). `suggested` est la carte active sur la branche courante, sinon la carte active la plus récente. `--all-refs` ajoute `ids_elsewhere` : les ids de cartes qui n'existent que sur d'autres branches locales ou distantes.

<details>
<summary>Exemple de sortie</summary>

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

</details>

**`index`** écrit `specs/index.json` trié par `id`, sans horodatage, et ne le réécrit que si le contenu change. Les membres de l'équipe qui l'exécutent ne produisent jamais de diffs parasites. Il écrit aussi `specs/README.md`, une vue d'ensemble de toutes les specs regroupées en domaines et flux, que GitHub affiche quand vous ouvrez `specs/`. Aucun des deux fichiers n'inclut `reviewed` : confirmer une spec ne touche donc que la spec elle-même. Un `specs/README.md` écrit à la main est laissé intact, avec un avertissement.

## Le nom

**Rachis** (`/ˈreɪ.kɪs/`, *RAY-kis*) désigne à la fois la **colonne vertébrale** en anatomie et l'**axe central d'une plume**.

- **Comme le rachis d'une plume**, il est fin et léger, et pourtant c'est l'axe porteur qui maintient toute la structure. À comparer avec les documents de spec traditionnels, qui ne font que s'épaissir.
- **Comme une colonne vertébrale**, il est souple (non lié aux branches, il grandit de façon incrémentale) et il a des nerfs : `git diff` lui permet de sentir quand le code et les specs se désynchronisent.

## Contribuer

Les contributions sont les bienvenues, y compris de nouvelles traductions. Merci de lire [CONTRIBUTING.md](../../CONTRIBUTING.md) et notre [Code de conduite](../../CODE_OF_CONDUCT.md). La mise en place de l'environnement de développement, les tests et l'organisation du dépôt y sont également décrits. Pour signaler une vulnérabilité, consultez [SECURITY.md](../../SECURITY.md). Les notes de version se trouvent dans [CHANGELOG.md](../../CHANGELOG.md).

## Licence

[MIT](../../LICENSE)

<!-- i18n-source: README.md @ 9617bab818fb -->

# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../../LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

[English](../../README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português (BR)](README.pt-BR.md) · [Français](README.fr.md) · **Deutsch**

> **Rachis** — *Das leichtgewichtige, lebendige Rückgrat für KI-getriebene Codebases.*
>
> Eine Feder fliegt nicht, weil sie schwer ist, sondern dank ihres Schafts. Halte deine Specs hauchdünn, lass Code und Tests die Wahrheit tragen, und liefere aus, ohne dass Specs abdriften.

Rachis ist eine kleine Sammlung von **Agent Skills** (Standardformat `SKILL.md`, installierbar mit `npx skills`) plus ein **Node.js-Skript ohne jede Abhängigkeit**. Zusammen bieten sie Engineering-Teams einen leichtgewichtigen, spec-bewussten KI-Entwicklungsworkflow, der auf **bestehenden, langlebigen Codebases (Brownfield)** funktioniert – nicht nur in Greenfield-Demos.

Es funktioniert mit jeder KI-Coding-CLI, die Agent Skills unterstützt: Claude Code, Codex, Gemini CLI, Kiro und weiteren.

---

## Der Name

**Rachis** (`/ˈreɪ.kɪs/`, *RAY-kis*) bezeichnet sowohl die **Wirbelsäule** in der Anatomie als auch den **Schaft einer Feder**.

- **Wie der Schaft einer Feder** ist es dünn und leicht und trotzdem die tragende Achse, die die gesamte Struktur zusammenhält. Ganz im Gegensatz zu klassischen Spec-Dokumenten, die immer nur dicker werden.
- **Wie eine Wirbelsäule** ist es flexibel (nicht an Branches gebunden, wächst inkrementell) und hat Nerven: Über `git diff` spürt es, wenn Code und Specs auseinanderlaufen.

## Warum noch ein Spec-Workflow?

| Tool | Ansatz | Stärken | Was Rachis angeht |
| :--- | :--- | :--- | :--- |
| [`mattpocock/skills`](https://github.com/mattpocock/skills) | Engineering-Gewohnheiten als Skills (z. B. `grill-me`) | Sehr geringe Einstiegskosten, frei kombinierbar, hervorragende Klärung von Anforderungen | Kein Langzeitgedächtnis auf Systemebene; keine architektonische Source of Truth, wenn das Projekt wächst |
| [`github/spec-kit`](https://github.com/github/spec-kit) | Schwergewichtige Spec-Pipeline (`specs/NNN-feature/` + strikte Gates) | Rigoroser 0→1-Prozess mit expliziten Review-Gates | Viel Zeremonie selbst bei kleinen Änderungen; `1 branch = 1 feature`; Feature-Ordner stapeln sich und verrotten nach dem Release |
| [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) | Zwei Spuren (`specs/` + `changes/` + `changes/archive/`) | Delta-basierte Spec-Evolution für Brownfield | Verlässt sich rein auf textuellen semantischen Vergleich ohne deterministische Leitplanken; Specs neigen dazu, aufzublähen und vom Code abzudriften |

Rachis löst vier konkrete Probleme:

1. **Keine verrottenden Feature-Ordner mehr.** Tickets sind kurzlebig; Systemfähigkeiten (Domains und Flows) sind langlebig. Specs werden nach Fähigkeit organisiert und direkt aktualisiert, nie nach Datum oder Nummer gestapelt.
2. **Kein schwerer Prozess für kleine Änderungen.** Ein einziger Einstiegspunkt sortiert Arbeit in nur zwei Stufen ein: `Small` und `Large`.
3. **Nicht an Git-Branches gebunden.** Ein Branch kann mehrere laufende Aufgaben tragen; treib jede davon voran, in beliebiger Reihenfolge, in jeder Session.
4. **Weniger Drift zwischen Spec und Code.** Code und Tests tragen die Implementierungswahrheit. Markdown schrumpft zu einer hauchdünnen *Living Spec*, die von einem deterministischen Skript plus einem LLM-Bewertungsschritt synchron gehalten wird.

## So funktioniert es: drei Ebenen der Wahrheit

```text
your-project/
├── specs/                  # DAUERHAFT — hauchdünne Living Specs, entstehen erst bei Bedarf
│   ├── index.json          #   vom Skript generiert, nie von Hand bearbeitet
│   ├── domains/            #   die Fähigkeitsgrenze eines Moduls
│   │   └── auth.md
│   └── flows/              #   modulübergreifende Geschäftsabläufe
│       └── checkout.md
├── .ai/
│   └── wip/                # TEMPORÄR — eine Karte pro Large-Aufgabe, für die Übergabe committet,
│       ├── fix-oauth-retry.md   beim Abschluss gelöscht
│       └── add-export-csv.md
└── src/ & tests/           # DETAIL — Algorithmen, Schemas, Typen, Verhalten
```

| Ebene | Ort | Inhalt | Lebensdauer |
| :--- | :--- | :--- | :--- |
| **Detailwahrheit** | `src/`, `tests/` | Algorithmen, interne Funktionen, vollständige Schemas und Typen | So lange wie der Code |
| **Living Spec** | `specs/` | Aktuelle Grenzen, Invarianten, externe Verträge, Schlüsselentscheidungen (das Warum) | Dauerhaft, direkt aktualisiert |
| **Arbeitsgedächtnis** | `.ai/wip/<task-id>.md` | Anforderungen → technische Analyse → Design → Aufgaben → Implementierungsnotizen | Bis `rachis-finish` |

Zentrale Designentscheidungen:

- **Schrittweise Einführung.** Kein vorgelagerter Scan des gesamten Projekts. Wenn du ein wichtiges Modul ohne Spec anfasst, fragt `rachis-sync` behutsam, ob es seine erste Living Spec verdient.
- **Flache Taxonomie, generierter Index.** Es gibt nur `specs/domains/` und `specs/flows/`. Jede Spec deklariert `scope`-Globs und eine `summary` in ihrem Frontmatter. `specs/index.json` wird generiert, sodass die KI die passenden 1–2 Specs günstig findet.
- **Sanfte Warnungen statt harter Gates.** Wenn sich Code ändert, seine Spec aber nicht, liest `rachis-sync` den echten Diff und sagt dir, ob die Spec tatsächlich aktualisiert werden muss. Es blockiert nie einen Commit.

## Schnellstart

Voraussetzungen: **Node.js 18+** und **git**. Sonst nichts; das Skript hat keinerlei npm-Abhängigkeiten.

```bash
# Install all five skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

Dann in deiner KI-Coding-CLI:

```text
> rachis start: CSV-Export zur Seite mit dem Monatsbericht hinzufügen
```

Es gibt keinen Init-Schritt und keine Konfiguration. `specs/` und `.ai/wip/` entstehen, sobald sie zum ersten Mal gebraucht werden.

## Die fünf Skills

| Skill | Rolle | Liefert das Skript mit? |
| :--- | :--- | :---: |
| **`rachis-grill`** | Eigenständiger Befrager für Anforderungen und Design. Höchstens 2–3 kritische Fragen pro Runde, untersucht den Code, bevor er fragt, deckt Widersprüche auf und hört auf, sobald alles klar ist. | — |
| **`rachis-start`** | Einziger Einstiegspunkt. Schätzt den Wirkungsradius ab und schlägt **Small** (einfach umsetzen, mit Tests) oder **Large** (WIP Card anlegen, Anforderungsanalyse durchführen) vor. Du bestätigst oder überstimmst. | ✓ |
| **`rachis-next`** | Listet alle laufenden WIP Cards auf (unabhängig vom Branch), die jüngste zuerst, und schlägt die wahrscheinlichste vor: die Karte, an der auf dem aktuellen Branch gearbeitet wurde, sonst die zuletzt angefasste. Lädt nur diese Karte plus die zugehörigen Specs und bringt sie eine Stufe weiter. Kann eine Karte auch pausieren. | ✓ |
| **`rachis-sync`** | Generiert den Index neu, ordnet geänderte Dateien den Specs zu und bewertet Drift anhand des echten `git diff`: entweder „keine Spec-Änderung nötig“ oder ein minimaler Änderungsvorschlag. Bietet erste Specs für wichtige, noch nicht abgedeckte Module an. | ✓ |
| **`rachis-finish`** | Prüft Checkliste und Tests, synchronisiert die Specs nur mit den Änderungen dieser Aufgabe (überführt dauerhafte Entscheidungen von der Karte in die Spec), löscht die Karte und entwirft die Commit-/PR-Zusammenfassung. Kann eine Aufgabe auch verwerfen. | ✓ |

Large-Aufgaben durchlaufen fünf Stufen, die jeweils in ihrer WIP Card festgehalten werden:

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## Typische Workflows

### Small: ein Hotfix

```text
you    > rachis start: Login-Seite zeigt nach einem erfolgreichen erneuten Versuch einen veralteten Fehler
agent  > Einstufung: Small — eine Komponente in src/auth/, keine Vertrags- oder Invariantenänderung. Antworte „large“, um zu überstimmen.
you    > ok
agent  > (behebt den Bug, ergänzt einen Regressionstest, führt die Tests aus)
         Fertig. rachis-sync für einen schnellen Spec-Check ausführen?
you    > rachis sync
agent  > auth: Bugfix stellt dokumentiertes Verhalten wieder her — keine Spec-Änderung nötig.
```

Keine WIP Card, keine Zeremonie.

### Large: ein Feature über mehrere Sessions

```text
you    > rachis start: Nutzer sollen jeden Bericht als CSV exportieren können
agent  > Einstufung: Large — neue Fähigkeit über reports/ und storage/ hinweg, fügt einen Job-Typ hinzu.
you    > los
agent  > .ai/wip/add-export-csv.md angelegt (Stufe 1-requirements).
         Zuerst zwei Fragen:
         1. Maximale Exportgröße? Ab ~50k Zeilen würde ich in einen Object Storage streamen und einen Link per E-Mail senden (empfohlen) …
         2. Sollen Exporte die spaltenbasierten Berechtigungen des Betrachters oder die des Berichtseigentümers berücksichtigen? …
         … (ein oder zwei Runden) …
         Anforderungen festgehalten. Weiter mit der technischen Analyse?

  — am nächsten Tag, vielleicht ein Teammitglied, vielleicht ein anderer Branch —

you    > rachis next
agent  > In Arbeit: ★ add-export-csv (2-tech, 0/0), fix-oauth-retry (5-implement, 3/5).
         Mit add-export-csv weitermachen (auf diesem Branch, gestern bearbeitet)? Oder nenn eine andere.
you    > ja
agent  > (analysiert den Code, hält Berührungspunkte und Risiken fest) … Weiter zu 3-design?
  …
you    > rachis finish
agent  > Alle 6 Aufgaben erledigt, Tests grün. Spec-Sync gegen origin/main:
           reports → aktualisiert: neue Invariante „Exporte enthalten nie Spalten, die der Betrachter nicht sehen darf“
           storage → keine Änderung nötig (nur interner Helper)
         .ai/wip/add-export-csv.md gelöscht.
         Vorgeschlagener Commit: feat(reports): export reports as CSV …
```

### Mehrere Aufgaben auf einem Branch

`.ai/wip/` enthält eine Datei pro Aufgabe, du kannst also `rachis next` ausführen und eine beliebige auswählen. Ein Branch kann ein Feature plus einen zugehörigen Fix tragen, und eine Aufgabe kann den Branch überdauern, auf dem sie begonnen wurde. Da die Karten committet werden, ist die Übergabe nur ein `git pull`, und PR-Reviewer können den Designkontext direkt neben dem Code lesen.

Jede Karte hält fest, auf welchen Branches an ihr gearbeitet wurde, und ab Stufe 2 einen `scope` aus Code-Globs. `rachis next` nutzt die Branch-Liste nur, um einen Standard vorzuschlagen (du bestätigst trotzdem), und `rachis finish` nutzt `scope`, damit es die Specs nur mit den Änderungen dieser Aufgabe synchronisiert, nicht mit jeder Änderung auf dem Branch. Leg eine Karte mit „pause `<task>`“ auf Eis oder verwirf sie mit `rachis finish`. Karten, die länger als 14 Tage ruhen, werden markiert.

## Living-Spec-Disziplin

Eine Living Spec ist **bewusst hauchdünn**. Die Regeln, durchgesetzt von `rachis-sync` und `rachis-finish`:

- **80–120 Zeilen, weiches Limit.** Mehr bedeutet, dass Implementierungsdetails hineingerutscht sind oder die Domain aufgeteilt werden sollte.
- **Verboten:** Namen interner Funktionen/Klassen/privater Methoden, Schritt-für-Schritt-Algorithmen oder Kontrollfluss, eingefügter Code, vollständige DB-Schemas oder vollständige Typdefinitionen. Verweise stattdessen auf Dateien (`src/auth/types.ts`).
- **Nur Präsens.** Direkt umschreiben; löschen, was nicht mehr stimmt. Die Historie lebt in git.
- **Invarianten sollten getestet sein.** Jede Invariante nennt idealerweise den Test, der sie absichert.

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

`scope`-Globs sind **am Projektstamm verankert**: `src/auth/**` trifft Dateien in beliebiger Tiefe unter `src/auth/`, `*.ts` nur Dateien im Stammverzeichnis, `**/*.ts` überall, `?` trifft genau ein Zeichen, und ein abschließendes `/` bedeutet `/**`.

Abschnittsüberschriften, Frontmatter-Keys und Enum-Werte bleiben auf Englisch, weil das Skript sie ausliest. Alles andere schreibst du in der Sprache deines Teams; die Skills antworten in der Sprache, die du verwendest.

## Das Skript: `rachis-tool.mjs`

Die Skills rufen es für dich auf, du kannst es aber auch direkt ausführen. Es braucht Node 18+, ist ESM und hat keine Abhängigkeiten. Die Ausgabe ist immer JSON auf stdout; Fehler gehen mit einem Exit-Code ungleich null auf stderr.

```bash
node rachis-tool.mjs index  [--root <dir>]                 # regenerate specs/index.json
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>] [--task <id>]  # map changes → specs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`** kombiniert Änderungen im Arbeitsverzeichnis, gestagte und ungetrackte Änderungen sowie `<ref>...HEAD`, wenn `--base` angegeben ist. Es kommt mit frischen Repos ohne Commits zurecht, mit Umbenennungen (beide Pfade zählen), Dateinamen außerhalb von ASCII und einem `--root`, das auf ein Package innerhalb eines Monorepos zeigt. Es wertet immer gegen einen frisch im Speicher erzeugten Index aus und meldet `index_stale`, wenn die Datei auf der Festplatte veraltet ist. Mit `--task <id>` werden nur Änderungen zugeordnet, die zu den `scope`-Globs dieser WIP Card passen; der Rest landet in `out_of_task_files`.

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

**`status`** liest das Frontmatter von `.ai/wip/*.md` und zählt die Checkboxen unter `## 4. Task Breakdown`. Die Karten werden zuerst nach aktiv sortiert, dann nach `last_activity` (Dateizeit, wenn die Karte uncommittete Änderungen hat, sonst die Zeit ihres letzten Commits). `suggested` ist die aktive Karte auf dem aktuellen Branch, sonst die jüngste aktive. `--all-refs` ergänzt `ids_elsewhere`: Karten-IDs, die nur auf anderen lokalen oder Remote-Branches existieren.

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

**`index`** schreibt `specs/index.json` sortiert nach `id`, ohne Zeitstempel, und überschreibt die Datei nur, wenn sich der Inhalt ändert. Teammitglieder, die es ausführen, erzeugen so nie störende Diffs.

## Kompromisse (bewusst gewählt)

- **Disziplin statt Zwang.** Die Drift-Erkennung ist eine sanfte Warnung, kein CI-Gate. Synchron zu bleiben setzt voraus, dass vor PRs `rachis-sync` / `rachis-finish` ausgeführt wird. Ein optionaler CI-Gate-Modus kommt eventuell später.
- **Zuordnung auf Pfadebene.** `scope` nutzt Globs auf Dateipfade, keine AST-Analyse: Das funktioniert mit jeder Sprache und braucht keine Abhängigkeiten, kann aber allein kein Refactoring von einer Verhaltensänderung unterscheiden. Diese Bewertung übernimmt das LLM, das in `rachis-sync` den echten `git diff` liest.
- **Bewusst schlank.** Rachis erzeugt keine erschöpfende Dokumentation. Wenn du vollständige API-Referenzen brauchst, generiere sie aus dem Code.

## Repository-Aufbau & Entwicklung

```text
rachis/
├── src/rachis-tool.mjs          # einzige Source of Truth für das Skript
├── templates/                   # einzige Source of Truth für die Templates
├── scripts/sync-dist.mjs        # kopiert Skript + Templates in jeden Skill
├── scripts/check-i18n.mjs       # hält übersetzte READMEs strukturell synchron
├── tests/                       # node:test-Suites (echte temporäre Git-Repos)
├── docs/i18n/                   # übersetzte READMEs
└── skills/rachis-*/             # eigenständige Skills (SKILL.md, scripts/, references/)
```

Jeder Skill muss auch allein installiert funktionieren, deshalb werden Skript und Templates in jeden Skill, der sie braucht, **kopiert**, statt skillübergreifend referenziert zu werden. Bearbeite nur `src/` und `templates/` und führe dann aus:

```bash
npm run sync         # copy into skills/*/scripts and skills/*/references
npm test             # full suite, including a byte-for-byte check that every copy matches its source
npm run i18n:check   # translated READMEs match the English structure; warns if one is outdated
```

## Mitwirken

Beiträge sind willkommen, auch neue Übersetzungen. Bitte lies [CONTRIBUTING.md](../../CONTRIBUTING.md) und unseren [Verhaltenskodex](../../CODE_OF_CONDUCT.md). Um eine Sicherheitslücke zu melden, siehe [SECURITY.md](../../SECURITY.md). Release Notes findest du in [CHANGELOG.md](../../CHANGELOG.md).

## Lizenz

[MIT](../../LICENSE)

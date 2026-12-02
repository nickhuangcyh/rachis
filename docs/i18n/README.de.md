<!-- i18n-source: README.md @ 262f1c635822 -->

# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../../LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

[English](../../README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português (BR)](README.pt-BR.md) · [Français](README.fr.md) · **Deutsch**

> **Rachis** — *Das leichtgewichtige, lebendige Rückgrat für KI-getriebene Codebases.*
>
> Eine Feder fliegt nicht, weil sie schwer ist, sondern dank ihres Schafts. Halte deine Specs hauchdünn, lass Code und Tests die Wahrheit tragen, und liefere aus, ohne dass Specs abdriften.

Rachis ist eine kleine Sammlung von **Agent Skills** (Standardformat `SKILL.md`, installierbar mit `npx skills`) plus ein **Node.js-Skript ohne jede Abhängigkeit**. Zusammen bieten sie Engineering-Teams einen leichtgewichtigen, spec-bewussten KI-Entwicklungsworkflow, der auf **bestehenden, langlebigen Codebases (Brownfield)** funktioniert – nicht nur in Greenfield-Demos.

Es funktioniert mit jeder KI-Coding-CLI, die Agent Skills unterstützt: Claude Code, Codex, Gemini CLI, Kiro und weiteren.

---

## Schnellstart

Voraussetzungen: **Node.js 18+** und **git**. Sonst nichts; das Skript hat keinerlei npm-Abhängigkeiten.

```bash
# Install all six skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Non-interactive (CI, or an agent running the install): accept the defaults
npx -y skills add nickhuangcyh/rachis -y

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

Dann in deiner KI-Coding-CLI:

```text
> rachis start: CSV-Export zur Seite mit dem Monatsbericht hinzufügen
```

Starte nach der Installation die Sitzung deiner KI-CLI neu (oder lade sie neu), damit sie die neuen Skills übernimmt. Eine Projektinstallation schreibt `.agents/skills/rachis-*` und `skills-lock.json`: Committe beides, damit dein Team dieselben Skills bekommt. Kannst du `npx` nicht ausführen, oder darf die Sandbox deines Agents dort nicht schreiben? Jeder `skills/rachis-*`-Ordner in diesem Repo ist in sich abgeschlossen, du kannst also auch einfach die gewünschten Ordner in das Skills-Verzeichnis deines Agents kopieren.

Es gibt keinen Init-Schritt und keine Konfiguration. `specs/` und `.ai/wip/` entstehen, sobald sie zum ersten Mal gebraucht werden. Nicht sicher, ob deine Änderung Small oder Large ist? Du musst das nicht entscheiden: `rachis start` schlägt eine Stufe vor, und du bestätigst oder änderst sie.

## Alltägliche Befehle

Sprich einfach mit deinem Agent. Diese Formulierungen lösen die Skills aus:

| Du willst … | Sag |
| :--- | :--- |
| Neue Arbeit beginnen | `rachis start: <what you want>` |
| Eine laufende Aufgabe fortsetzen | `rachis next` (oder `rachis next <task>`) |
| Eine Aufgabe für später parken | `pause <task>` |
| Prüfen, ob Specs vom Code abgewichen sind | `rachis sync` |
| Eine Aufgabe abschließen und den PR vorbereiten | `rachis finish` |
| Eine Aufgabe verwerfen, die du nicht machst | `rachis finish`, dann sagen, dass du sie verwirfst |
| Specs finden, die unbemerkt abgedriftet sind | `audit specs` |
| Ein Modul verstehen, ohne alles zu lesen | `rachis explain <module or question>` |
| Eine vage Idee oder ein Ticket schärfen | `grill me: <idea>` |

## Typische Workflows

### Small: ein Hotfix

```text
you    > rachis start: Login-Seite zeigt nach einem erfolgreichen erneuten Versuch einen veralteten Fehler
agent  > Einstufung: Small — eine Komponente in src/auth/, keine Vertrags- oder Invariantenänderung. Sag jederzeit „large“, um umzuschalten.
         (behebt den Bug, ergänzt einen Regressionstest, führt die Tests aus)
         Spec-Check: auth — Bugfix stellt dokumentiertes Verhalten wieder her, keine Spec-Änderung (reviewed → 2026-12-01).
```

Keine WIP Card, keine Zeremonie, kein zweiter Befehl. Der Spec-Check läuft direkt mit, und das Hochsetzen von `reviewed` hält fest, dass jemand hingeschaut hat.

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
           storage → keine Änderung nötig (nur interner Helper; reviewed → 2026-12-01)
         .ai/wip/add-export-csv.md gelöscht.
         Vorgeschlagener Commit: feat(reports): export reports as CSV …
```

### Durchgerutschte Drift aufspüren

Nicht jede Änderung läuft über Rachis. Jemand behebt einen Bug direkt, ein Teammitglied bearbeitet etwas von Hand, ein anderes Tool fasst den Code an. `audit` findet diese Änderungen später:

```text
you    > audit specs
agent  > 2 von 9 Specs brauchen Aufmerksamkeit:
           billing  stale   6 ungeprüfte Commits seit 2026-09-14
           auth     broken  Scope-Glob src/session/** trifft nichts (Code nach src/identity/ verschoben)
         Zuerst billing prüfen?
you    > ja
agent  > (liest die 6 Commits) billing → aktualisiert: Erstattungen laufen jetzt über die Ledger-API (neuer Vertragsverweis).
         reviewed → 2026-12-01. Committe es mit deiner nächsten Änderung oder separat.
```

### Mehrere Aufgaben auf einem Branch

`.ai/wip/` enthält eine Datei pro Aufgabe, du kannst also `rachis next` ausführen und eine beliebige auswählen. Ein Branch kann ein Feature plus einen zugehörigen Fix tragen, und eine Aufgabe kann den Branch überdauern, auf dem sie begonnen wurde. Da die Karten committet werden, ist die Übergabe nur ein `git pull`, und PR-Reviewer können den Designkontext direkt neben dem Code lesen.

Jede Karte hält fest, auf welchen Branches an ihr gearbeitet wurde, und ab Stufe 2 einen `scope` aus Code-Globs. `rachis next` nutzt die Branch-Liste nur, um einen Standard vorzuschlagen (du bestätigst trotzdem), und `rachis finish` nutzt `scope`, damit es die Specs nur mit den Änderungen dieser Aufgabe synchronisiert, nicht mit jeder Änderung auf dem Branch. Leg eine Karte mit „pause `<task>`“ auf Eis oder verwirf sie mit `rachis finish`. Karten, die länger als 14 Tage ruhen, werden markiert.

## So funktioniert es: drei Ebenen der Wahrheit

```text
your-project/
├── specs/                  # DAUERHAFT — hauchdünne Living Specs, entstehen erst bei Bedarf
│   ├── index.json          #   für Agents generiert, nie von Hand bearbeitet
│   ├── README.md           #   generierte Übersicht für Menschen, nie von Hand bearbeitet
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
- **Flache Taxonomie, generierter Index.** Es gibt nur `specs/domains/` und `specs/flows/`. Jede Spec deklariert `scope`-Globs und eine `summary` in ihrem Frontmatter. `specs/index.json` wird generiert, sodass die KI die passenden 1–2 Specs günstig findet, und daneben wird `specs/README.md` als einseitige Übersicht für Menschen generiert.
- **Sanfte Warnungen statt harter Gates.** Wenn sich Code ändert, seine Spec aber nicht, liest `rachis-sync` den echten Diff und sagt dir, ob die Spec tatsächlich aktualisiert werden muss. Es blockiert nie einen Commit.
- **Reviews hinterlassen Spuren.** Jedes Sync-Urteil, auch „keine Änderung nötig“, aktualisiert das `reviewed`-Datum der Spec. Der Commit, der es enthält, wird zum Review-Punkt der Spec, und `audit` listet jeden späteren Commit auf, der den `scope` der Spec geändert hat. Drift, die an Rachis vorbeiging, taucht später auf, statt zu verschwinden, und der Agent weiß, wann eine Spec veraltet ist und gegen den Code geprüft werden muss, bevor man ihr vertraut.
- **Nur speichern, was der Code nicht sagen kann; den Rest bei Bedarf ableiten.** Specs enthalten Grenzen, Invarianten, Verträge und Entscheidungen. Wenn ein Mensch das *Wie* braucht, erzeugt `rachis-explain` aus der Spec und dem aktuellen Code eine Erklärung und speichert sie nie, sodass sie nicht veralten kann.

## Die sechs Skills

| Skill | Rolle | Liefert das Skript mit? |
| :--- | :--- | :---: |
| **`rachis-grill`** | Eigenständiger Befrager für Anforderungen und Design. Höchstens 2–3 kritische Fragen pro Runde, untersucht den Code, bevor er fragt, deckt Widersprüche auf und übernimmt nie ungefragt eigene Standardwerte und hört auf, sobald du bestätigt hast. | — |
| **`rachis-start`** | Einziger Einstiegspunkt. Schätzt den Wirkungsradius ab. **Small** legt sofort los (mit Tests) und endet mit einem integrierten Spec-Check. **Large** wartet auf dein OK, legt dann eine WIP Card an und führt die Anforderungsanalyse durch. Beides lässt sich mit einem Wort überstimmen. | ✓ |
| **`rachis-next`** | Listet alle laufenden WIP Cards auf (unabhängig vom Branch), die jüngste zuerst, und schlägt die wahrscheinlichste vor: die Karte, an der auf dem aktuellen Branch gearbeitet wurde, sonst die zuletzt angefasste. Lädt nur diese Karte plus die zugehörigen Specs und bringt sie eine Stufe weiter. Kann eine Karte auch pausieren. | ✓ |
| **`rachis-sync`** | Generiert Index und Übersicht neu, ordnet geänderte Dateien den Specs zu und bewertet Drift anhand des echten `git diff` plus aller Commits seit dem letzten Review der Spec: entweder „keine Spec-Änderung nötig“ oder ein minimaler Änderungsvorschlag, festgehalten im `reviewed`-Datum der Spec. Repariert tote Globs und Verweise. Bietet erste Specs für wichtige, noch nicht abgedeckte Module an. Bei `audit specs` listet es jede veraltete oder kaputte Spec auf und bringt sie nacheinander auf den aktuellen Stand. | ✓ |
| **`rachis-finish`** | Prüft Checkliste und Tests, synchronisiert die Specs nur mit den Änderungen dieser Aufgabe (überführt dauerhafte Entscheidungen von der Karte in die Spec), löscht die Karte und entwirft die Commit-/PR-Zusammenfassung. Kann eine Aufgabe auch verwerfen. | ✓ |
| **`rachis-explain`** | Rein lesende Erklärung für Menschen. Startet bei der Spec des Moduls, prüft mit `audit`, ob der Spec zu trauen ist, liest den Code und erklärt Zweck, Einstiegspunkte, Hauptablauf, Invarianten samt ihrer Tests und Schlüsselentscheidungen. Endet mit einem **Spec-Check**, der jede Abweichung zwischen Spec und Code auflistet. Schreibt nie Dateien. | ✓ |

Large-Aufgaben durchlaufen fünf Stufen, die jeweils in ihrer WIP Card festgehalten werden:

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## Living-Spec-Disziplin

Eine Living Spec ist **bewusst hauchdünn**. Die Regeln, durchgesetzt von `rachis-sync` und `rachis-finish`:

- **80–120 Zeilen, weiches Limit.** Mehr bedeutet, dass Implementierungsdetails hineingerutscht sind oder die Domain aufgeteilt werden sollte.
- **Verboten:** Namen interner Funktionen/Klassen/privater Methoden, Schritt-für-Schritt-Algorithmen oder Kontrollfluss, eingefügter Code, vollständige DB-Schemas oder vollständige Typdefinitionen. Verweise stattdessen auf Dateien (`src/auth/types.ts`).
- **Nur Präsens.** Direkt umschreiben; löschen, was nicht mehr stimmt. Die Historie lebt in git.
- **Invarianten sollten getestet sein.** Jede Invariante nennt idealerweise den Test, der sie absichert.
- **Verweise sind prüfbar.** Schreib Dateiverweise als Inline-Code relativ zum Projektstamm. `audit` markiert Verweise und `scope`-Globs, die keine Datei mehr treffen.
- **`reviewed` hält die letzte Prüfung fest.** Die Skills setzen es bei jedem Sync-Urteil auf die lokale Zeit (`YYYY-MM-DDTHH:MM`), sodass auch ein zweites Review am selben Tag eine echte Änderung ist. Ein reiner Datumswert wird weiterhin akzeptiert. Setz es nicht von Hand hoch, ohne den Code tatsächlich geprüft zu haben.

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

`scope`-Globs sind **am Projektstamm verankert**: `src/auth/**` trifft Dateien in beliebiger Tiefe unter `src/auth/`, `*.ts` nur Dateien im Stammverzeichnis, `**/*.ts` überall, `?` trifft genau ein Zeichen, und ein abschließendes `/` bedeutet `/**`.

Abschnittsüberschriften, Frontmatter-Keys und Enum-Werte bleiben auf Englisch, weil das Skript sie ausliest. Alles andere schreibst du in der Sprache deines Teams; die Skills antworten in der Sprache, die du verwendest.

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
4. **Weniger Drift zwischen Spec und Code.** Code und Tests tragen die Implementierungswahrheit. Markdown schrumpft zu einer hauchdünnen *Living Spec*, die von einem deterministischen Skript plus einem LLM-Bewertungsschritt synchron gehalten wird, mit einer Review-Spur, die einen ausgelassenen Sync später sichtbar macht.

## Kompromisse (bewusst gewählt)

- **Disziplin statt Zwang.** Die Drift-Erkennung ist eine sanfte Warnung, kein CI-Gate. Synchron zu bleiben setzt voraus, dass vor PRs `rachis-sync` / `rachis-finish` ausgeführt wird (oder ein Small-`rachis-start`, das direkt mitsynchronisiert). Was ausgelassen wird, verschwindet aber nicht: `audit` listet es auf, sobald du nachsiehst, und `rachis-start` / `rachis-next` markieren eine veraltete Spec, wenn sie sie laden. Ein optionaler CI-Gate-Modus kommt eventuell später.
- **Zuordnung auf Pfadebene.** `scope` nutzt Globs auf Dateipfade, keine AST-Analyse: Das funktioniert mit jeder Sprache und braucht keine Abhängigkeiten, kann aber allein kein Refactoring von einer Verhaltensänderung unterscheiden. Diese Bewertung übernimmt das LLM, das in `rachis-sync` den echten `git diff` liest.
- **Bewusst schlank.** Rachis erzeugt keine erschöpfende Dokumentation. Wenn du vollständige API-Referenzen brauchst, generiere sie aus dem Code.

## Das Skript: `rachis-tool.mjs`

Die Skills rufen es für dich auf, du kannst es aber auch direkt ausführen: Im Projekt-Root gibt es keine Kopie, nimm also die aus einem beliebigen installierten Skill-Ordner. Es braucht Node 18+, ist ESM und hat keine Abhängigkeiten. Die Ausgabe ist immer JSON auf stdout; Fehler gehen mit einem Exit-Code ungleich null auf stderr.

```bash
# rachis-tool.mjs ships in every skill folder, e.g. .agents/skills/rachis-sync/scripts/rachis-tool.mjs
node rachis-tool.mjs index  [--root <dir>]                              # regenerate specs/index.json + specs/README.md
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>|auto] [--task <id>]  # map changes → specs
node rachis-tool.mjs audit  [--root <dir>] [--spec <id>[,<id>...]]       # spec health: unreviewed commits, dead refs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`** kombiniert Änderungen im Arbeitsverzeichnis, gestagte und ungetrackte Änderungen sowie `<ref>...HEAD`, wenn `--base` angegeben ist. `--base auto` wählt den Default-Branch (`origin/HEAD`, dann `main`, dann `master`) und warnt, wenn es keinen gibt. Es kommt mit frischen Repos ohne Commits zurecht, mit Umbenennungen (beide Pfade zählen), Dateinamen außerhalb von ASCII und einem `--root`, das auf ein Package innerhalb eines Monorepos zeigt. Es wertet immer gegen einen frisch im Speicher erzeugten Index aus und meldet `index_stale`, wenn die Datei auf der Festplatte veraltet ist. Mit `--task <id>` werden nur Änderungen zugeordnet, die zu den `scope`-Globs dieser WIP Card passen; der Rest landet in `out_of_task_files`, und `task_card_changed` zeigt an, ob die Card selbst bearbeitet wurde (eine Anforderungsänderung, noch ohne Codeänderung).
Optionen, die ein Unterbefehl nicht verwendet (z. B. `status --base`), und leere Werte (`--base=`) werden mit Exit-Code 2 abgelehnt.

<details>
<summary>Beispielausgabe</summary>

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

**`audit`** prüft den Zustand jeder Spec. Der Review-Punkt einer Spec ist der letzte Commit, der die Spec-Datei angefasst hat (eine uncommittete Änderung wird als `anchor_state: "uncommitted"` gemeldet, der Review-Punkt bleibt aber bei der zuletzt committeten Version, bis sie committet ist, sodass ungeprüfte Commits nie verschwinden). `unreviewed_commits` listet die späteren Commits auf, die eine Datei im `scope` der Spec geändert haben, die neuesten zuerst und auf 30 begrenzt (`truncated` zeigt an, ob es mehr gibt). Das funktioniert auf jedem Branch, auch auf `main` nach einem Merge. `dead_globs` sind `scope`-Globs, die keine getrackte oder ungetrackte Datei treffen, und `dead_pointers` sind Dateipfade als Inline-Code im Spec-Text, die nicht existieren. Jede Spec erhält einen `health`-Wert: `ok`, `stale` (ungeprüfte Commits) oder `broken` (tote Verweise). `--spec` beschränkt die Prüfung auf die angegebenen IDs.

<details>
<summary>Beispielausgabe</summary>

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

**`status`** liest das Frontmatter von `.ai/wip/*.md` und zählt die Checkboxen unter `## 4. Task Breakdown`. Die Karten werden zuerst nach aktiv sortiert, dann nach `last_activity` (Dateizeit, wenn die Karte uncommittete Änderungen hat, sonst die Zeit ihres letzten Commits). `suggested` ist die aktive Karte auf dem aktuellen Branch, sonst die jüngste aktive. `--all-refs` ergänzt `ids_elsewhere`: Karten-IDs, die nur auf anderen lokalen oder Remote-Branches existieren.

<details>
<summary>Beispielausgabe</summary>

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

**`index`** schreibt `specs/index.json` sortiert nach `id`, ohne Zeitstempel, und überschreibt die Datei nur, wenn sich der Inhalt ändert. Teammitglieder, die es ausführen, erzeugen so nie störende Diffs. Außerdem schreibt es `specs/README.md`, eine Übersicht aller Specs, gruppiert nach Domains und Flows, die GitHub anzeigt, wenn du `specs/` öffnest. Keine der beiden Dateien enthält `reviewed`, sodass das Bestätigen einer Spec nur die Spec selbst ändert. Eine von Hand geschriebene `specs/README.md` bleibt unangetastet, mit einer Warnung.

## Der Name

**Rachis** (`/ˈreɪ.kɪs/`, *RAY-kis*) bezeichnet sowohl die **Wirbelsäule** in der Anatomie als auch den **Schaft einer Feder**.

- **Wie der Schaft einer Feder** ist es dünn und leicht und trotzdem die tragende Achse, die die gesamte Struktur zusammenhält. Ganz im Gegensatz zu klassischen Spec-Dokumenten, die immer nur dicker werden.
- **Wie eine Wirbelsäule** ist es flexibel (nicht an Branches gebunden, wächst inkrementell) und hat Nerven: Über `git diff` spürt es, wenn Code und Specs auseinanderlaufen.

## Mitwirken

Beiträge sind willkommen, auch neue Übersetzungen. Bitte lies [CONTRIBUTING.md](../../CONTRIBUTING.md) und unseren [Verhaltenskodex](../../CODE_OF_CONDUCT.md). Entwicklungs-Setup, Tests und der Repository-Aufbau sind dort ebenfalls beschrieben. Um eine Sicherheitslücke zu melden, siehe [SECURITY.md](../../SECURITY.md). Release Notes findest du in [CHANGELOG.md](../../CHANGELOG.md).

## Lizenz

[MIT](../../LICENSE)

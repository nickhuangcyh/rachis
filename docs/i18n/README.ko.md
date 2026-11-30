<!-- i18n-source: README.md @ 9617bab818fb -->

# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../../LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

[English](../../README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · **한국어** · [Español](README.es.md) · [Português (BR)](README.pt-BR.md) · [Français](README.fr.md) · [Deutsch](README.de.md)

> **Rachis** — *AI 기반 코드베이스를 위한 가볍고 살아 있는 척추.*
>
> 깃털이 나는 것은 무거워서가 아니라 깃대(rachis) 덕분입니다. spec은 종이처럼 얇게 유지하고, 진실은 코드와 테스트가 갖게 하고, spec 드리프트 없이 출시하세요.

Rachis는 소수의 **agent skill**(표준 `SKILL.md` 형식, `npx skills`로 설치 가능)과 **의존성 없는 Node.js 스크립트**로 구성된 작은 도구 모음입니다. 이 둘을 함께 사용하면 엔지니어링 팀은 가볍고 spec을 인식하는 AI 개발 워크플로를 얻을 수 있으며, 그린필드 데모뿐 아니라 **오래 운영된 기존 코드베이스(브라운필드)**에서도 잘 동작합니다.

agent skill을 지원하는 AI 코딩 CLI라면 Claude Code, Codex, Gemini CLI, Kiro 등 어디서든 사용할 수 있습니다.

---

## 이름의 의미

**Rachis**(`/ˈreɪ.kɪs/`, *레이키스*)는 해부학에서의 **척추**와 **깃털의 중심 깃대** 두 가지를 모두 뜻합니다.

- **깃털의 깃대처럼** 가늘고 가볍지만, 전체 구조를 지탱하는 하중 축입니다. 갈수록 두꺼워지기만 하는 전통적인 spec 문서와 대조적이죠.
- **척추처럼** 유연하며(브랜치에 묶이지 않고 점진적으로 자람) 신경도 있습니다. `git diff`를 통해 코드와 spec이 어긋나는 순간을 감지합니다.

## 왜 또 다른 spec 워크플로인가?

| 도구 | 접근 방식 | 강점 | Rachis가 해결하는 부분 |
| :--- | :--- | :--- | :--- |
| [`mattpocock/skills`](https://github.com/mattpocock/skills) | 엔지니어링 습관을 skill로 제공(예: `grill-me`) | 도입 비용이 매우 낮고, 골라 쓸 수 있으며, 요구사항 정렬에 탁월 | 시스템 수준의 장기 기억이 없음. 프로젝트가 커져도 아키텍처의 신뢰할 수 있는 기준(source of truth)이 없음 |
| [`github/spec-kit`](https://github.com/github/spec-kit) | 무거운 spec 파이프라인(`specs/NNN-feature/` + 엄격한 게이트) | 명시적인 리뷰 게이트를 갖춘 엄격한 0→1 프로세스 | 작은 변경에도 절차가 무거움. `1 branch = 1 feature`. 기능 폴더가 쌓이고 출시 후 방치되어 썩어감 |
| [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) | 이중 트랙(`specs/` + `changes/` + `changes/archive/`) | 브라운필드를 위한 델타 기반 spec 진화 | 결정론적 가드레일 없이 순수한 텍스트 의미 비교에 의존. spec이 비대해지고 코드와 어긋나기 쉬움 |

Rachis는 네 가지 구체적인 문제를 겨냥합니다.

1. **썩어가는 기능 폴더는 이제 그만.** 티켓은 수명이 짧고, 시스템 역량(domain과 flow)은 수명이 깁니다. spec은 역량 단위로 정리되어 제자리에서 갱신되며, 날짜나 번호별로 쌓이지 않습니다.
2. **작은 변경에 무거운 프로세스는 없다.** 하나의 진입점이 작업을 `Small`과 `Large` 두 단계로만 분류합니다.
3. **git 브랜치에 묶이지 않는다.** 하나의 브랜치에 진행 중인 작업을 여러 개 둘 수 있고, 어느 작업이든, 어떤 순서로든, 어느 세션에서든 진행할 수 있습니다.
4. **spec과 코드의 어긋남을 줄인다.** 구현의 진실은 코드와 테스트가 담습니다. Markdown은 종이처럼 얇은 *Living Spec*으로 줄어들고, 결정론적 스크립트와 LLM 판단 단계로 정합성이 유지됩니다.

## 동작 방식: 진실의 세 가지 레이어

```text
your-project/
├── specs/                  # 영구 — 종이처럼 얇은 Living Spec, 필요할 때 점진적으로 작성
│   ├── index.json          #   스크립트가 생성, 직접 편집하지 않음
│   ├── domains/            #   한 모듈의 역량 경계
│   │   └── auth.md
│   └── flows/              #   모듈을 가로지르는 비즈니스 흐름
│       └── checkout.md
├── .ai/
│   └── wip/                # 임시 — Large 작업당 카드 하나, 인수인계를 위해 커밋하며,
│       ├── fix-oauth-retry.md   완료 시 삭제
│       └── add-export-csv.md
└── src/ & tests/           # 세부 — 알고리즘, 스키마, 타입, 동작
```

| 레이어 | 위치 | 담는 내용 | 수명 |
| :--- | :--- | :--- | :--- |
| **세부 진실** | `src/`, `tests/` | 알고리즘, 내부 함수, 전체 스키마와 타입 | 코드가 존재하는 동안 |
| **Living Spec** | `specs/` | 현재의 경계, 불변 조건, 외부 계약, 핵심 결정(이유) | 영구, 제자리에서 갱신 |
| **작업 메모리** | `.ai/wip/<task-id>.md` | 요구사항 → 기술 분석 → 설계 → 작업 → 구현 노트 | `rachis-finish`까지 |

핵심 설계 선택:

- **점진적 도입.** 프로젝트 전체를 미리 스캔하지 않습니다. spec이 없는 중요한 모듈을 건드리면 `rachis-sync`가 첫 Living Spec을 만들 만한지 조심스럽게 물어봅니다.
- **얕은 분류 체계, 생성되는 인덱스.** `specs/domains/`와 `specs/flows/`만 있습니다. 각 spec은 frontmatter에 `scope` glob과 `summary`를 선언합니다. `specs/index.json`은 자동 생성되므로 AI가 적절한 spec 1~2개를 저렴하게 찾을 수 있습니다.
- **하드 게이트 대신 소프트 경고.** 코드는 바뀌었는데 spec이 그대로라면, `rachis-sync`가 실제 diff를 읽고 spec을 정말 갱신해야 하는지 알려줍니다. 커밋을 막는 일은 절대 없습니다.

## 빠른 시작

요구 사항: **Node.js 18+**와 **git**. 그 외에는 없습니다. 스크립트는 npm 의존성이 전혀 없습니다.

```bash
# Install all five skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

그런 다음 AI 코딩 CLI에서 이렇게 입력합니다.

```text
> rachis start: 월간 보고서 페이지에 CSV 내보내기 추가
```

초기화 단계도, 설정도 없습니다. `specs/`와 `.ai/wip/`는 처음 필요할 때 생성됩니다.

## 다섯 가지 skill

| Skill | 역할 | 스크립트 포함? |
| :--- | :--- | :---: |
| **`rachis-grill`** | 독립적으로 쓰는 요구사항/설계 심문관. 라운드당 핵심 질문은 최대 2~3개, 질문 전에 코드를 먼저 조사하고, 모순을 드러내며, 명확해지는 즉시 멈춥니다. | — |
| **`rachis-start`** | 단일 진입점. 영향 범위를 평가해 **Small**(테스트와 함께 바로 처리) 또는 **Large**(WIP 카드를 만들고 요구사항 분석 진행)를 제안합니다. 확정하거나 뒤집는 것은 사용자의 몫입니다. | ✓ |
| **`rachis-next`** | 진행 중인 모든 WIP 카드를 (브랜치와 무관하게) 최근 순으로 나열하고, 가장 유력한 카드를 제안합니다. 현재 브랜치에서 작업하던 카드, 없으면 가장 최근에 건드린 카드입니다. 해당 카드와 관련 spec만 불러와 한 단계 진행합니다. 카드를 일시 중지할 수도 있습니다. | ✓ |
| **`rachis-sync`** | 인덱스를 재생성하고, 변경된 파일을 spec에 매핑하며, 실제 `git diff`를 바탕으로 드리프트를 판단합니다. 결과는 "spec 변경 불필요" 또는 최소한의 수정 제안입니다. spec이 없는 중요한 모듈에는 첫 spec을 제안합니다. | ✓ |
| **`rachis-finish`** | 체크리스트와 테스트를 검증하고, 이 작업의 변경분만을 기준으로 spec을 동기화하며(오래 유지할 결정을 카드에서 spec으로 옮김), 카드를 삭제하고, commit/PR 요약 초안을 작성합니다. 작업을 포기할 수도 있습니다. | ✓ |

Large 작업은 다섯 단계를 거치며, 각 단계는 WIP 카드에 기록됩니다.

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## 대표적인 워크플로

### Small: 핫픽스

```text
you    > rachis start: 재시도 성공 후에도 로그인 페이지에 이전 오류가 표시됨
agent  > 분류: Small — src/auth/ 안의 컴포넌트 하나, 계약이나 불변 조건 변경 없음. 바꾸려면 "large"라고 답해 주세요.
you    > ok
agent  > (버그를 수정하고, 회귀 테스트를 추가하고, 테스트를 실행)
         완료했습니다. rachis-sync로 spec을 빠르게 확인할까요?
you    > rachis sync
agent  > auth: 문서화된 동작을 복원하는 버그 수정 — spec 변경은 필요 없습니다.
```

WIP 카드도, 번거로운 절차도 없습니다.

### Large: 여러 세션에 걸친 기능 개발

```text
you    > rachis start: 모든 보고서를 CSV로 내보낼 수 있게 하기
agent  > 분류: Large — reports/와 storage/에 걸친 새로운 역량이며, 작업(job) 유형이 추가됩니다.
you    > go
agent  > .ai/wip/add-export-csv.md를 생성했습니다(단계 1-requirements).
         먼저 질문 두 가지:
         1. 최대 내보내기 크기는요? 약 5만 행을 넘으면 오브젝트 스토리지로 스트리밍하고 링크를 이메일로 보내는 방식을 권장합니다 …
         2. 내보내기가 보는 사람의 열 단위 권한을 따라야 하나요, 아니면 보고서 소유자의 권한을 따라야 하나요? …
         … (한두 라운드) …
         요구사항을 기록했습니다. 기술 분석으로 넘어갈까요?

  — 다음 날, 어쩌면 팀원이, 어쩌면 다른 브랜치에서 —

you    > rachis next
agent  > 진행 중: ★ add-export-csv (2-tech, 0/0), fix-oauth-retry (5-implement, 3/5).
         add-export-csv를 계속할까요 (이 브랜치, 어제 작업)? 아니면 다른 것을 지정하세요.
you    > yes
agent  > (코드를 분석하고, 영향 지점과 위험 요소를 기록) … 3-design으로 진행할까요?
  …
you    > rachis finish
agent  > 작업 6개 모두 완료, 테스트 통과. origin/main 기준 spec 동기화:
           reports → 갱신됨: 새 불변 조건 "내보내기에는 보는 사람이 볼 수 없는 열을 절대 포함하지 않는다"
           storage → 변경 불필요 (내부 헬퍼만 변경)
         .ai/wip/add-export-csv.md를 삭제했습니다.
         추천 커밋 메시지: feat(reports): export reports as CSV …
```

### 한 브랜치에서 여러 작업

`.ai/wip/`에는 작업마다 파일이 하나씩 있으므로, `rachis next`를 실행해 아무 작업이나 고를 수 있습니다. 한 브랜치에 기능과 관련 수정을 함께 담을 수 있고, 작업이 시작된 브랜치보다 오래 살아남을 수도 있습니다. 카드가 커밋되기 때문에 인수인계는 `git pull` 한 번이면 되고, PR 리뷰어는 코드 바로 옆에서 설계 맥락을 읽을 수 있습니다.

각 카드에는 작업했던 브랜치가 기록되고, 2단계부터는 코드 glob으로 된 `scope`도 기록됩니다. `rachis next`는 브랜치 목록을 기본값을 제안하는 데만 쓰고(확정은 여전히 사용자가 합니다), `rachis finish`는 `scope`를 사용해 브랜치의 모든 변경이 아니라 이 작업의 변경분에 대해서만 spec을 동기화합니다. 카드는 "pause `<task>`"로 보류하거나 `rachis finish`로 폐기할 수 있습니다. 14일 넘게 방치된 카드는 표시됩니다.

## Living Spec 원칙

Living Spec은 **의도적으로 종이처럼 얇게** 유지됩니다. `rachis-sync`와 `rachis-finish`가 적용하는 규칙은 다음과 같습니다.

- **80~120줄, 소프트 제한.** 이보다 길다면 구현 세부 사항이 새어 들어왔거나 domain을 나눠야 한다는 뜻입니다.
- **금지 사항:** 내부 함수/클래스/private 메서드 이름, 단계별 알고리즘이나 제어 흐름, 붙여 넣은 코드, 전체 DB 스키마나 전체 타입 정의. 대신 파일을 가리키세요(`src/auth/types.ts`).
- **현재 시제만 사용.** 제자리에서 다시 쓰고, 더 이상 사실이 아닌 내용은 삭제합니다. 이력은 git에 남아 있습니다.
- **불변 조건은 테스트되어야 한다.** 각 불변 조건에는 이를 지키는 테스트를 명시하는 것이 이상적입니다.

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

`scope` glob은 **프로젝트 루트를 기준**으로 합니다. `src/auth/**`는 `src/auth/` 아래 모든 깊이의 파일에, `*.ts`는 루트 수준의 파일에만, `**/*.ts`는 어디에서나 매칭됩니다. `?`는 한 글자에 매칭되고, 끝에 붙은 `/`는 `/**`를 의미합니다.

섹션 제목, frontmatter 키, 열거형 값은 스크립트가 읽기 때문에 영어로 유지합니다. 그 외의 내용은 팀의 언어로 작성하면 되며, skill은 사용자가 쓰는 언어로 답합니다.

## 스크립트: `rachis-tool.mjs`

skill이 대신 호출해 주지만, 직접 실행할 수도 있습니다. Node 18+와 ESM만 있으면 되고 의존성은 없습니다. 출력은 항상 stdout의 JSON이며, 오류는 stderr로 출력되고 0이 아닌 종료 코드를 반환합니다.

```bash
node rachis-tool.mjs index  [--root <dir>]                 # regenerate specs/index.json
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>] [--task <id>]  # map changes → specs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`**는 워킹 트리, 스테이징된 변경, 추적되지 않은 변경을 합치고, `--base`가 주어지면 `<ref>...HEAD`도 포함합니다. 커밋이 없는 새 저장소, 이름 변경(두 경로 모두 집계), ASCII가 아닌 파일 이름, monorepo 안의 패키지를 가리키는 `--root`도 처리합니다. 항상 메모리에서 새로 만든 인덱스를 기준으로 평가하며, 디스크의 파일이 오래되었으면 `index_stale`을 보고합니다. `--task <id>`를 주면 해당 WIP 카드의 `scope` glob에 맞는 변경만 매핑되고, 나머지는 `out_of_task_files`에 나열됩니다.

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

**`status`**는 `.ai/wip/*.md`의 frontmatter를 읽고 `## 4. Task Breakdown` 아래의 체크박스를 셉니다. 카드는 활성 카드가 먼저 오고, 그다음 `last_activity`(카드에 커밋되지 않은 변경이 있으면 파일 시간, 없으면 마지막 커밋 시간) 순으로 정렬됩니다. `suggested`는 현재 브랜치의 활성 카드이며, 없으면 가장 최근의 활성 카드입니다. `--all-refs`를 주면 `ids_elsewhere`가 추가됩니다. 다른 로컬 또는 원격 브랜치에만 있는 카드 id 목록입니다.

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

**`index`**는 `specs/index.json`을 `id` 순으로 정렬해 타임스탬프 없이 기록하며, 내용이 바뀔 때만 다시 씁니다. 팀원이 실행해도 불필요한 diff가 생기지 않습니다.

## 트레이드오프 (의도된 설계)

- **강제보다 규율.** 드리프트 감지는 CI 게이트가 아닌 소프트 경고입니다. 동기화 상태를 유지하려면 PR 전에 `rachis-sync` / `rachis-finish`를 실행해야 합니다. 선택적인 CI 게이트 모드는 추후 추가될 수 있습니다.
- **경로 수준 매핑.** `scope`는 AST 분석이 아니라 파일 경로 glob을 사용합니다. 어떤 언어에서든 동작하고 의존성도 필요 없지만, 그것만으로는 리팩터링과 동작 변경을 구분할 수 없습니다. 그 판단은 `rachis-sync`에서 실제 `git diff`를 읽는 LLM에게 맡깁니다.
- **의도적으로 얇게.** Rachis는 빠짐없는 문서를 생성하지 않습니다. 완전한 API 레퍼런스가 필요하다면 코드에서 생성하세요.

## 저장소 구조와 개발

```text
rachis/
├── src/rachis-tool.mjs          # 스크립트의 단일 기준 소스
├── templates/                   # 템플릿의 단일 기준 소스
├── scripts/sync-dist.mjs        # 스크립트와 템플릿을 각 skill로 복사
├── scripts/check-i18n.mjs       # 번역된 README의 구조를 동기화 상태로 유지
├── tests/                       # node:test 테스트 스위트 (실제 임시 git 저장소 사용)
├── docs/i18n/                   # 번역된 README
└── skills/rachis-*/             # 독립적인 skill (SKILL.md, scripts/, references/)
```

각 skill은 단독으로 설치해도 동작해야 하므로, 스크립트와 템플릿은 skill 간에 참조하지 않고 필요한 모든 skill에 **복사**됩니다. `src/`와 `templates/`만 편집한 뒤 다음을 실행하세요.

```bash
npm run sync         # copy into skills/*/scripts and skills/*/references
npm test             # full suite, including a byte-for-byte check that every copy matches its source
npm run i18n:check   # translated READMEs match the English structure; warns if one is outdated
```

## 기여하기

새로운 번역을 포함해 모든 기여를 환영합니다. [CONTRIBUTING.md](../../CONTRIBUTING.md)와 [행동 강령](../../CODE_OF_CONDUCT.md)을 읽어 주세요. 취약점을 신고하려면 [SECURITY.md](../../SECURITY.md)를 참고하세요. 릴리스 노트는 [CHANGELOG.md](../../CHANGELOG.md)에 있습니다.

## 라이선스

[MIT](../../LICENSE)

<!-- i18n-source: README.md @ 9617bab818fb -->

# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../../LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

[English](../../README.md) · **繁體中文** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português (BR)](README.pt-BR.md) · [Français](README.fr.md) · [Deutsch](README.de.md)

> **Rachis** — *為 AI 驅動的程式碼庫打造的輕量活脊椎。*
>
> 羽毛能飛，不是因為它重，而是因為它有羽軸。讓 spec 薄如紙，讓程式碼與測試承載真相，交付時不再有 spec 漂移。

Rachis 是一組精簡的 **agent skills**（標準 `SKILL.md` 格式，可用 `npx skills` 安裝），再加上一支**零相依的 Node.js 腳本**。兩者搭配，為工程團隊提供一套輕量、具 spec 意識的 AI 開發流程，不只適用於全新專案的 demo，更能用在**既有、長期維護的程式碼庫（brownfield）**上。

任何支援 agent skills 的 AI coding CLI 都能使用：Claude Code、Codex、Gemini CLI、Kiro 等。

---

## 名稱由來

**Rachis**（`/ˈreɪ.kɪs/`，*RAY-kis*）在解剖學上指**脊柱**，同時也是**羽毛的中軸（羽軸）**。

- **就像羽軸**，它又細又輕，卻是撐起整個結構的承重主軸。相較之下，傳統 spec 文件只會越寫越厚。
- **就像脊椎**，它很靈活（不綁定分支、可漸進成長），而且有神經：`git diff` 讓它能察覺程式碼與 spec 何時脫節。

## 為什麼還需要另一套 spec 流程？

| 工具 | 做法 | 優點 | Rachis 想解決的問題 |
| :--- | :--- | :--- | :--- |
| [`mattpocock/skills`](https://github.com/mattpocock/skills) | 把工程習慣做成 skill（例如 `grill-me`） | 導入成本極低、可自由挑選、需求對齊效果很好 | 缺乏系統層級的長期記憶；專案變大後沒有架構上的單一事實來源 |
| [`github/spec-kit`](https://github.com/github/spec-kit) | 重量級 spec 管線（`specs/NNN-feature/` + 嚴格關卡） | 嚴謹的 0→1 流程，審查關卡明確 | 連小改動都要走繁重儀式；`1 branch = 1 feature`；功能資料夾不斷堆積，上線後就開始腐爛 |
| [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) | 雙軌制（`specs/` + `changes/` + `changes/archive/`） | 以 delta 方式演進 spec，適合 brownfield | 完全仰賴文字語意比對，缺乏確定性的護欄；spec 容易膨脹並與程式碼脫節 |

Rachis 鎖定四個具體痛點：

1. **不再有腐爛的功能資料夾。** Ticket 是短命的，系統能力（domain 與 flow）才是長存的。Spec 依能力組織並就地更新，絕不按日期或編號堆疊。
2. **小改動不必走重流程。** 單一入口只把工作分成兩級：`Small` 與 `Large`。
3. **不綁定 git 分支。** 一個分支可以同時承載多個進行中的任務；任何任務都能以任意順序、在任意 session 中推進。
4. **減少 spec 與程式碼的漂移。** 程式碼與測試承載實作真相。Markdown 縮減成薄如紙的 *Living Spec*，由確定性的腳本加上 LLM 判斷步驟維持一致。

## 運作方式：三層真相

```text
your-project/
├── specs/                  # 永久 — 薄如紙的 Living Spec，按需逐步長出
│   ├── index.json          #   由腳本產生，絕不手動編輯
│   ├── domains/            #   單一模組的能力邊界
│   │   └── auth.md
│   └── flows/              #   跨模組的業務流程
│       └── checkout.md
├── .ai/
│   └── wip/                # 暫時 — 每個 Large 任務一張卡，commit 進版控以便交接，
│       ├── fix-oauth-retry.md   完成後刪除
│       └── add-export-csv.md
└── src/ & tests/           # 細節 — 演算法、schema、型別、行為
```

| 層級 | 位置 | 內容 | 生命週期 |
| :--- | :--- | :--- | :--- |
| **細節真相** | `src/`、`tests/` | 演算法、內部函式、完整 schema 與型別 | 與程式碼同壽 |
| **Living Spec** | `specs/` | 目前的邊界、不變量、對外契約、關鍵決策（為什麼） | 永久，就地更新 |
| **工作記憶** | `.ai/wip/<task-id>.md` | 需求 → 技術分析 → 設計 → 任務 → 實作筆記 | 直到 `rachis-finish` |

關鍵設計取捨：

- **漸進導入。** 不需要事先掃描整個專案。當你碰到一個有價值但還沒有 spec 的模組時，`rachis-sync` 會溫和地詢問它是否值得擁有第一份 Living Spec。
- **淺層分類、自動產生索引。** 只有 `specs/domains/` 與 `specs/flows/` 兩類。每份 spec 在 frontmatter 中宣告 `scope` glob 與 `summary`。`specs/index.json` 由腳本產生，讓 AI 能以很低的成本找到對的 1–2 份 spec。
- **軟性提醒，而非硬性關卡。** 當程式碼變了但 spec 沒變，`rachis-sync` 會閱讀真實的 diff，告訴你 spec 是否真的需要更新。它從不阻擋 commit。

## 快速開始

需求：**Node.js 18+** 與 **git**。僅此而已；腳本沒有任何 npm 相依套件。

```bash
# Install all five skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

接著在你的 AI coding CLI 中輸入：

```text
> rachis start: 在月報頁面加入 CSV 匯出
```

不需要 init 步驟，也不需要設定檔。`specs/` 與 `.ai/wip/` 會在第一次需要時自動出現。

## 五個 skill

| Skill | 角色 | 附帶腳本？ |
| :--- | :--- | :---: |
| **`rachis-grill`** | 獨立的需求／設計拷問者。每輪最多問 2–3 個關鍵問題，提問前先查程式碼，揪出矛盾，一旦釐清就停止。 | — |
| **`rachis-start`** | 單一入口。評估影響範圍後建議 **Small**（直接做，附測試）或 **Large**（建立 WIP card，進行需求分析）。由你確認或推翻。 | ✓ |
| **`rachis-next`** | 列出所有進行中的 WIP card（與分支無關），依最近活動排序，並建議最可能的一張：目前分支上正在處理的卡，否則是最近動過的那張。只載入該卡與相關 spec，並將它推進一個階段。也可以暫停某張卡。 | ✓ |
| **`rachis-sync`** | 重新產生索引、把變更檔案對應到 spec，並根據真實的 `git diff` 判斷漂移：結論不是「不需要改 spec」，就是一份最小修改提案。也會為有價值但未涵蓋的模組提議建立第一份 spec。 | ✓ |
| **`rachis-finish`** | 檢查清單與測試、只針對這個任務的變更同步 spec（把卡片中長期有效的決策搬進 spec）、刪除卡片，並草擬 commit／PR 摘要。也可以放棄一個任務。 | ✓ |

Large 任務會經歷五個階段，每個階段都記錄在它的 WIP card 中：

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## 典型工作流程

### Small：一個 hotfix

```text
you    > rachis start: 重試成功後，登入頁仍顯示過期的錯誤訊息
agent  > 分級：Small — 只動到 src/auth/ 裡的一個元件，沒有契約或不變量變更。回覆「large」可改判。
you    > ok
agent  > （修正 bug、補上回歸測試、執行測試）
         完成。要跑一下 rachis-sync 快速檢查 spec 嗎？
you    > rachis sync
agent  > auth：修 bug 以恢復文件記載的行為 — 不需要改 spec。
```

沒有 WIP card，沒有繁文縟節。

### Large：跨多個 session 的功能

```text
you    > rachis start: 讓使用者能把任何報表匯出成 CSV
agent  > 分級：Large — 橫跨 reports/ 與 storage/ 的新能力，新增一種 job 類型。
you    > go
agent  > 已建立 .ai/wip/add-export-csv.md（階段 1-requirements）。
         先問兩個問題：
         1. 匯出上限多大？超過約 5 萬列時，我會串流到 object storage 並寄出連結（建議）…
         2. 匯出應該套用檢視者的欄位層級權限，還是報表擁有者的？…
         …（一兩輪問答）…
         需求已記錄。要繼續進行技術分析嗎？

  — 隔天，也許是隊友，也許在另一個分支 —

you    > rachis next
agent  > 進行中：★ add-export-csv（2-tech，0/0）、fix-oauth-retry（5-implement，3/5）。
         要繼續 add-export-csv 嗎（在這個分支上，昨天動過）？或指定其他張。
you    > yes
agent  > （分析程式碼，記錄影響點與風險）… 要推進到 3-design 嗎？
  …
you    > rachis finish
agent  > 6 個任務全部完成，測試全綠。對照 origin/main 同步 spec：
           reports → 已更新：新增不變量「匯出絕不包含檢視者看不到的欄位」
           storage → 不需變更（只是內部 helper）
         已刪除 .ai/wip/add-export-csv.md。
         建議的 commit：feat(reports): export reports as CSV …
```

### 一個分支上的多個任務

`.ai/wip/` 中每個任務一個檔案，所以你可以執行 `rachis next` 並挑選其中任何一個。一個分支可以同時承載一個功能與一個相關修正，任務也可以比它起始的分支活得更久。由於卡片會被 commit，交接只需要 `git pull`，PR 審查者也能在程式碼旁邊讀到設計脈絡。

每張卡片會記錄它曾在哪些分支上被處理，並從第 2 階段起記錄一組程式碼 glob 作為 `scope`。`rachis next` 只用分支清單來建議預設選項（仍由你確認），`rachis finish` 則用 `scope` 只針對這個任務的變更同步 spec，而不是分支上的所有變更。用「pause `<task>`」暫停一張卡，或用 `rachis finish` 放棄它。閒置超過 14 天的卡片會被標記出來。

## Living Spec 守則

Living Spec **刻意保持薄如紙**。以下規則由 `rachis-sync` 與 `rachis-finish` 執行：

- **80–120 行，軟性上限。** 超過代表混入了實作細節，或是這個 domain 該拆分了。
- **禁止：** 內部函式／類別／私有方法名稱、逐步演算法或控制流程、貼上的程式碼、完整的 DB schema 或完整型別定義。請改為指向檔案（`src/auth/types.ts`）。
- **只用現在式。** 就地改寫；不再成立的內容就刪掉。歷史留給 git。
- **不變量應有測試。** 每條不變量最好註明守護它的測試。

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

`scope` glob **以專案根目錄為錨點**：`src/auth/**` 會比對 `src/auth/` 底下任意深度的檔案，`*.ts` 只比對根目錄的檔案，`**/*.ts` 比對任何位置，`?` 比對單一字元，結尾的 `/` 等同 `/**`。

章節標題、frontmatter 鍵與列舉值都維持英文，因為腳本會讀取它們。其餘內容都可以用你團隊的語言撰寫；skill 也會用你使用的語言回覆。

## 腳本：`rachis-tool.mjs`

Skill 會替你呼叫它，但你也可以直接執行。它需要 Node 18+、ESM，且零相依。輸出一律是 stdout 上的 JSON；錯誤則輸出到 stderr 並以非零結束碼結束。

```bash
node rachis-tool.mjs index  [--root <dir>]                 # regenerate specs/index.json
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>] [--task <id>]  # map changes → specs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`** 會合併工作目錄、已 staged 與未追蹤的變更，若提供 `--base` 則再加上 `<ref>...HEAD`。它能處理尚無 commit 的全新 repo、重新命名（新舊路徑都算）、非 ASCII 檔名，以及 `--root` 指向 monorepo 內某個 package 的情況。它一律以記憶體中重新產生的索引進行比對，若磁碟上的檔案已過時則回報 `index_stale`。加上 `--task <id>` 時，只有符合該 WIP card `scope` glob 的變更會被對應，其餘則列在 `out_of_task_files`。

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

**`status`** 讀取 `.ai/wip/*.md` 的 frontmatter，並計算 `## 4. Task Breakdown` 底下的核取方塊。卡片先依進行中排在前面，再依 `last_activity` 排序（卡片有未 commit 的變更時取檔案時間，否則取它最後一次 commit 的時間）。`suggested` 是目前分支上進行中的卡，否則是最近一張進行中的卡。`--all-refs` 會加上 `ids_elsewhere`：只存在於其他本地或遠端分支上的卡片 id。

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

**`index`** 會寫出依 `id` 排序、不含時間戳記的 `specs/index.json`，且只在內容變動時才改寫。隊友執行它也絕不會產生雜訊 diff。

## 取捨（刻意的設計）

- **靠紀律，而非強制。** 漂移偵測是軟性提醒，不是 CI 關卡。能否保持同步，取決於發 PR 前是否執行 `rachis-sync`／`rachis-finish`。未來可能會加入選用的 CI 關卡模式。
- **路徑層級的對應。** `scope` 使用檔案路徑 glob 而非 AST 分析：它適用於任何語言且不需相依套件，但無法自行分辨重構與行為變更。這個判斷交給 `rachis-sync` 中閱讀真實 `git diff` 的 LLM。
- **刻意保持精簡。** Rachis 不會產生鉅細靡遺的文件。如果你需要完整的 API 參考，請從程式碼產生。

## Repo 結構與開發

```text
rachis/
├── src/rachis-tool.mjs          # 腳本的單一事實來源
├── templates/                   # 範本的單一事實來源
├── scripts/sync-dist.mjs        # 把腳本與範本複製到各個 skill
├── scripts/check-i18n.mjs       # 讓翻譯版 README 的結構保持同步
├── tests/                       # node:test 測試套件（使用真實的暫存 git repo）
├── docs/i18n/                   # 翻譯版 README
└── skills/rachis-*/             # 自成一體的 skill（SKILL.md、scripts/、references/）
```

每個 skill 都必須能單獨安裝使用，所以腳本與範本會被**複製**到每個需要它們的 skill 中，而不是跨 skill 引用。只編輯 `src/` 與 `templates/`，然後：

```bash
npm run sync         # copy into skills/*/scripts and skills/*/references
npm test             # full suite, including a byte-for-byte check that every copy matches its source
npm run i18n:check   # translated READMEs match the English structure; warns if one is outdated
```

## 參與貢獻

歡迎各種貢獻，包括新的翻譯。請先閱讀 [CONTRIBUTING.md](../../CONTRIBUTING.md) 與我們的[行為準則](../../CODE_OF_CONDUCT.md)。若要回報安全漏洞，請參閱 [SECURITY.md](../../SECURITY.md)。版本說明位於 [CHANGELOG.md](../../CHANGELOG.md)。

## 授權

[MIT](../../LICENSE)

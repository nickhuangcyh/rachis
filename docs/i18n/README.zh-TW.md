<!-- i18n-source: README.md @ 262f1c635822 -->

# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../../LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

[English](../../README.md) · **繁體中文** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português (BR)](README.pt-BR.md) · [Français](README.fr.md) · [Deutsch](README.de.md)

> **Rachis** — *為 AI 驅動的程式碼庫打造的輕量活脊椎。*
>
> 羽毛能飛，不是因為它重，而是因為它有羽軸。讓 spec 薄如紙，讓程式碼與測試承載真相，交付時不再有 spec 漂移。

Rachis 是一組精簡的 **agent skills**（標準 `SKILL.md` 格式，可用 `npx skills` 安裝），再加上一支**零相依的 Node.js 腳本**。兩者搭配，為工程團隊提供一套輕量、具 spec 意識的 AI 開發流程，不只適用於全新專案的 demo，更能用在**既有、長期維護的程式碼庫（brownfield）**上。

任何支援 agent skills 的 AI coding CLI 都能使用：Claude Code、Codex、Gemini CLI、Kiro 等。

---

## 快速開始

需求：**Node.js 18+** 與 **git**。僅此而已；腳本沒有任何 npm 相依套件。

```bash
# Install all six skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Non-interactive (CI, or an agent running the install): accept the defaults
npx -y skills add nickhuangcyh/rachis -y

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

接著在你的 AI coding CLI 中輸入：

```text
> rachis start: 在月報頁面加入 CSV 匯出
```

安裝後請重新啟動（或重新載入）你的 AI CLI 工作階段，讓它載入新的 skill。專案層級的安裝會寫出 `.agents/skills/rachis-*` 與 `skills-lock.json`：兩者都要 commit，隊友才會拿到相同的 skill。無法執行 `npx`，或你的 agent 的 sandbox 無法寫入那裡？本 repo 中每個 `skills/rachis-*` 資料夾都是自給自足的，直接把你要的資料夾複製到 agent 的 skills 目錄也可以。

不需要 init 步驟，也不需要設定檔。`specs/` 與 `.ai/wip/` 會在第一次需要時自動出現。不確定你的變更是 Small 還是 Large？不必自己決定：`rachis start` 會提出建議的等級，由你確認或改選。

## 日常指令

直接跟你的 agent 說話就好。以下說法會觸發對應的 skill：

| 你想要… | 這樣說 |
| :--- | :--- |
| 開始新工作 | `rachis start: <what you want>` |
| 繼續進行中的任務 | `rachis next`（或 `rachis next <task>`） |
| 暫時擱置某個任務 | `pause <task>` |
| 檢查 spec 是否與程式碼脫節 | `rachis sync` |
| 收尾任務並準備 PR | `rachis finish` |
| 放棄一個不打算做的任務 | `rachis finish`，然後說明你要放棄它 |
| 找出在沒人注意時已經漂移的 spec | `audit specs` |
| 不必讀完整個模組也能理解它 | `rachis explain <module or question>` |
| 把模糊的想法或 ticket 釐清 | `grill me: <idea>` |

## 典型工作流程

### Small：一個 hotfix

```text
you    > rachis start: 重試成功後，登入頁仍顯示過期的錯誤訊息
agent  > 分級：Small — 只動到 src/auth/ 裡的一個元件，沒有契約或不變量變更。隨時說「large」即可切換。
         （修正 bug、補上回歸測試、執行測試）
         Spec 檢查：auth — 修 bug 以恢復文件記載的行為，不需要改 spec（reviewed → 2026-12-01）。
```

沒有 WIP card，沒有繁文縟節，也不必再下第二個指令。Spec 檢查會在同一個流程中直接完成，而 `reviewed` 日期的更新記下了確實有人檢查過。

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
           storage → 不需變更（只是內部 helper；reviewed → 2026-12-01）
         已刪除 .ai/wip/add-export-csv.md。
         建議的 commit：feat(reports): export reports as CSV …
```

### 抓出漏網的漂移

不是每個變更都會經過 Rachis。有人直接修了 bug、隊友手動改了檔案、其他工具動了程式碼。`audit` 會在事後把這些變更找出來：

```text
you    > audit specs
agent  > 9 份 spec 中有 2 份需要注意：
           billing  stale   自 2026-09-14 以來有 6 個未審查的 commit
           auth     broken  scope glob src/session/** 比對不到任何檔案（程式碼已搬到 src/identity/）
         要先審查 billing 嗎？
you    > yes
agent  > （讀過這 6 個 commit）billing → 已更新：退款現在改走 ledger API（新增一個契約指標）。
         reviewed → 2026-12-01。可以跟你的下一個變更一起 commit，或單獨 commit。
```

### 一個分支上的多個任務

`.ai/wip/` 中每個任務一個檔案，所以你可以執行 `rachis next` 並挑選其中任何一個。一個分支可以同時承載一個功能與一個相關修正，任務也可以比它起始的分支活得更久。由於卡片會被 commit，交接只需要 `git pull`，PR 審查者也能在程式碼旁邊讀到設計脈絡。

每張卡片會記錄它曾在哪些分支上被處理，並從第 2 階段起記錄一組程式碼 glob 作為 `scope`。`rachis next` 只用分支清單來建議預設選項（仍由你確認），`rachis finish` 則用 `scope` 只針對這個任務的變更同步 spec，而不是分支上的所有變更。用「pause `<task>`」暫停一張卡，或用 `rachis finish` 放棄它。閒置超過 14 天的卡片會被標記出來。

## 運作方式：三層真相

```text
your-project/
├── specs/                  # 永久 — 薄如紙的 Living Spec，按需逐步長出
│   ├── index.json          #   為 agent 產生，絕不手動編輯
│   ├── README.md           #   為人類產生的地圖，絕不手動編輯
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
- **淺層分類、自動產生索引。** 只有 `specs/domains/` 與 `specs/flows/` 兩類。每份 spec 在 frontmatter 中宣告 `scope` glob 與 `summary`。`specs/index.json` 由腳本產生，讓 AI 能以很低的成本找到對的 1–2 份 spec；同時也會產生 `specs/README.md`，作為給人看的一頁式地圖。
- **軟性提醒，而非硬性關卡。** 當程式碼變了但 spec 沒變，`rachis-sync` 會閱讀真實的 diff，告訴你 spec 是否真的需要更新。它從不阻擋 commit。
- **審查會留下痕跡。** 每一次 sync 的結論，即使是「不需要改 spec」，都會更新 spec 的 `reviewed` 日期。帶著這次更新的 commit 就成為該 spec 的審查點，`audit` 會列出之後所有改動過該 spec scope 的 commit。繞過 Rachis 的漂移不會就此消失，而是會在事後浮現；agent 也會知道哪份 spec 已經過時，必須先對照程式碼確認才能信任。
- **只存程式碼說不出的東西，其餘按需推導。** Spec 只記錄邊界、不變量、契約與決策。當人需要了解*怎麼做*時，`rachis-explain` 會根據 spec 與當下的程式碼產生一份導覽，而且從不存檔，所以它不會過時。

## 六個 skill

| Skill | 角色 | 附帶腳本？ |
| :--- | :--- | :---: |
| **`rachis-grill`** | 獨立的需求／設計拷問者。每輪最多問 2–3 個關鍵問題，提問前先查程式碼，揪出矛盾，不擅自採用自己的預設值，經你確認後就停止。 | — |
| **`rachis-start`** | 單一入口。評估影響範圍。**Small** 會立刻開始（附測試），最後直接做一次 spec 檢查。**Large** 會等你同意，才建立 WIP card 並進行需求分析。兩者都只要一句話就能改判。 | ✓ |
| **`rachis-next`** | 列出所有進行中的 WIP card（與分支無關），依最近活動排序，並建議最可能的一張：目前分支上正在處理的卡，否則是最近動過的那張。只載入該卡與相關 spec，並將它推進一個階段。也可以暫停某張卡。 | ✓ |
| **`rachis-sync`** | 重新產生索引與地圖、把變更檔案對應到 spec，並根據真實的 `git diff` 加上 spec 上次審查以來的所有 commit 判斷漂移：結論不是「不需要改 spec」，就是一份最小修改提案，並記錄在 spec 的 `reviewed` 日期中。會修復失效的 glob 與指標。也會為有價值但未涵蓋的模組提議建立第一份 spec。收到 `audit specs` 時，會列出所有過時或損壞的 spec，並一份一份補上審查。 | ✓ |
| **`rachis-finish`** | 檢查清單與測試、只針對這個任務的變更同步 spec（把卡片中長期有效的決策搬進 spec）、刪除卡片，並草擬 commit／PR 摘要。也可以放棄一個任務。 | ✓ |
| **`rachis-explain`** | 給人看的唯讀導覽。從模組的 spec 出發，用 `audit` 確認這份 spec 是否可信，再閱讀程式碼，說明用途、進入點、主要流程、不變量及守護它們的測試，以及關鍵決策。最後附上一段 **Spec 檢查**，列出 spec 與程式碼之間的任何不一致。從不寫入檔案。 | ✓ |

Large 任務會經歷五個階段，每個階段都記錄在它的 WIP card 中：

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## Living Spec 守則

Living Spec **刻意保持薄如紙**。以下規則由 `rachis-sync` 與 `rachis-finish` 執行：

- **80–120 行，軟性上限。** 超過代表混入了實作細節，或是這個 domain 該拆分了。
- **禁止：** 內部函式／類別／私有方法名稱、逐步演算法或控制流程、貼上的程式碼、完整的 DB schema 或完整型別定義。請改為指向檔案（`src/auth/types.ts`）。
- **只用現在式。** 就地改寫；不再成立的內容就刪掉。歷史留給 git。
- **不變量應有測試。** 每條不變量最好註明守護它的測試。
- **指標要可檢查。** 檔案指標請用行內程式碼寫成相對於專案根目錄的路徑。`audit` 會標出不再對應到任何檔案的指標與 `scope` glob。
- **`reviewed` 記錄最後一次檢查。** Skill 在每次 sync 得出結論時都會把它設為當地時間（`YYYY-MM-DDTHH:MM`），因此同一天的第二次審查仍是一次真正的修改。只有日期的值依然接受。沒有真的檢查過程式碼，就不要手動更新它。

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

`scope` glob **以專案根目錄為錨點**：`src/auth/**` 會比對 `src/auth/` 底下任意深度的檔案，`*.ts` 只比對根目錄的檔案，`**/*.ts` 比對任何位置，`?` 比對單一字元，結尾的 `/` 等同 `/**`。

章節標題、frontmatter 鍵與列舉值都維持英文，因為腳本會讀取它們。其餘內容都可以用你團隊的語言撰寫；skill 也會用你使用的語言回覆。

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
4. **減少 spec 與程式碼的漂移。** 程式碼與測試承載實作真相。Markdown 縮減成薄如紙的 *Living Spec*，由確定性的腳本加上 LLM 判斷步驟維持一致，並留下審查軌跡，讓被跳過的 sync 事後也看得見。

## 取捨（刻意的設計）

- **靠紀律，而非強制。** 漂移偵測是軟性提醒，不是 CI 關卡。能否保持同步，取決於發 PR 前是否執行 `rachis-sync`／`rachis-finish`（或 Small 等級的 `rachis-start`，它會順帶同步）。不過被跳過的部分不會就此消失：只要你去看，`audit` 就會把它列出來，而 `rachis-start`／`rachis-next` 載入過時的 spec 時也會標示出來。未來可能會加入選用的 CI 關卡模式。
- **路徑層級的對應。** `scope` 使用檔案路徑 glob 而非 AST 分析：它適用於任何語言且不需相依套件，但無法自行分辨重構與行為變更。這個判斷交給 `rachis-sync` 中閱讀真實 `git diff` 的 LLM。
- **刻意保持精簡。** Rachis 不會產生鉅細靡遺的文件。如果你需要完整的 API 參考，請從程式碼產生。

## 腳本：`rachis-tool.mjs`

Skill 會替你呼叫它，但你也可以直接執行：專案根目錄下沒有它的副本，請使用任一已安裝 skill 資料夾內的那一份。它需要 Node 18+、ESM，且零相依。輸出一律是 stdout 上的 JSON；錯誤則輸出到 stderr 並以非零結束碼結束。

```bash
# rachis-tool.mjs ships in every skill folder, e.g. .agents/skills/rachis-sync/scripts/rachis-tool.mjs
node rachis-tool.mjs index  [--root <dir>]                              # regenerate specs/index.json + specs/README.md
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>|auto] [--task <id>]  # map changes → specs
node rachis-tool.mjs audit  [--root <dir>] [--spec <id>[,<id>...]]       # spec health: unreviewed commits, dead refs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`** 會合併工作目錄、已 staged 與未追蹤的變更，若提供 `--base` 則再加上 `<ref>...HEAD`。`--base auto` 會選用預設分支（依序為 `origin/HEAD`、`main`、`master`），若都不存在則發出警告。它能處理尚無 commit 的全新 repo、重新命名（新舊路徑都算）、非 ASCII 檔名，以及 `--root` 指向 monorepo 內某個 package 的情況。它一律以記憶體中重新產生的索引進行比對，若磁碟上的檔案已過時則回報 `index_stale`。加上 `--task <id>` 時，只有符合該 WIP card `scope` glob 的變更會被對應，其餘則列在 `out_of_task_files`，而 `task_card_changed` 會告訴你 card 本身是否被修改過（需求變了、但程式碼還沒改）。
子指令用不到的選項（例如 `status --base`）與空值（`--base=`）會被拒絕，並以結束碼 2 結束。

<details>
<summary>輸出範例</summary>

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

**`audit`** 會檢查每份 spec 的健康狀態。Spec 的審查點是最後一次動到該 spec 檔案的 commit（尚未 commit 的修改會回報為 `anchor_state: "uncommitted"`，但在 commit 之前審查點仍停在最後一次 commit 的版本，因此未審查的 commit 絕不會消失）。`unreviewed_commits` 列出之後改動過該 spec `scope` 內檔案的 commit，由新到舊排列，最多 30 筆（還有更多時 `truncated` 會告訴你）。這在任何分支上都適用，包括合併後的 `main`。`dead_globs` 是比對不到任何已追蹤或未追蹤檔案的 `scope` glob，`dead_pointers` 則是 spec 內文中以行內程式碼寫出、但實際不存在的檔案路徑。每份 spec 會得到一個 `health`：`ok`、`stale`（有未審查的 commit）或 `broken`（有失效的參照）。`--spec` 會把檢查範圍限定在指定的 id。

<details>
<summary>輸出範例</summary>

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

**`status`** 讀取 `.ai/wip/*.md` 的 frontmatter，並計算 `## 4. Task Breakdown` 底下的核取方塊。卡片先依進行中排在前面，再依 `last_activity` 排序（卡片有未 commit 的變更時取檔案時間，否則取它最後一次 commit 的時間）。`suggested` 是目前分支上進行中的卡，否則是最近一張進行中的卡。`--all-refs` 會加上 `ids_elsewhere`：只存在於其他本地或遠端分支上的卡片 id。

<details>
<summary>輸出範例</summary>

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

**`index`** 會寫出依 `id` 排序、不含時間戳記的 `specs/index.json`，且只在內容變動時才改寫。隊友執行它也絕不會產生雜訊 diff。它也會寫出 `specs/README.md`，這是一份依 domain 與 flow 分組、列出所有 spec 的地圖，在 GitHub 上打開 `specs/` 時就會顯示。兩個檔案都不包含 `reviewed`，所以確認一份 spec 只會改動該 spec 本身。如果 `specs/README.md` 是手寫的，則不會被覆寫，只會發出警告。

## 名稱由來

**Rachis**（`/ˈreɪ.kɪs/`，*RAY-kis*）在解剖學上指**脊柱**，同時也是**羽毛的中軸（羽軸）**。

- **就像羽軸**，它又細又輕，卻是撐起整個結構的承重主軸。相較之下，傳統 spec 文件只會越寫越厚。
- **就像脊椎**，它很靈活（不綁定分支、可漸進成長），而且有神經：`git diff` 讓它能察覺程式碼與 spec 何時脫節。

## 參與貢獻

歡迎各種貢獻，包括新的翻譯。請先閱讀 [CONTRIBUTING.md](../../CONTRIBUTING.md) 與我們的[行為準則](../../CODE_OF_CONDUCT.md)。開發環境設定、測試與 repo 結構也都寫在那裡。若要回報安全漏洞，請參閱 [SECURITY.md](../../SECURITY.md)。版本說明位於 [CHANGELOG.md](../../CHANGELOG.md)。

## 授權

[MIT](../../LICENSE)

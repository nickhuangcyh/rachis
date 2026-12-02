<!-- i18n-source: README.md @ 262f1c635822 -->

# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../../LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

[English](../../README.md) · [繁體中文](README.zh-TW.md) · **简体中文** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português (BR)](README.pt-BR.md) · [Français](README.fr.md) · [Deutsch](README.de.md)

> **Rachis** — *为 AI 驱动的代码库打造的轻量级活脊柱。*
>
> 羽毛能飞，不是因为它重，而是因为它有羽轴。让 spec 薄如纸，让代码和测试承载真相，交付时不再有 spec 漂移。

Rachis 是一套小巧的 **agent skills**（标准 `SKILL.md` 格式，可通过 `npx skills` 安装），外加一个**零依赖的 Node.js 脚本**。两者配合，为工程团队提供一套轻量、感知 spec 的 AI 开发工作流，不仅适用于全新项目的 demo，更能用在**已有的、长期维护的代码库（brownfield）**上。

任何支持 agent skills 的 AI 编程 CLI 都能使用：Claude Code、Codex、Gemini CLI、Kiro 等。

---

## 快速上手

环境要求：**Node.js 18+** 和 **git**。仅此而已；脚本没有任何 npm 依赖。

```bash
# Install all six skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Non-interactive (CI, or an agent running the install): accept the defaults
npx -y skills add nickhuangcyh/rachis -y

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

然后在你的 AI 编程 CLI 中输入：

```text
> rachis start: 给月度报表页面加上 CSV 导出
```

安装后请重启（或重新加载）你的 AI CLI 会话，让它加载新的 skill。项目级安装会写入 `.agents/skills/rachis-*` 和 `skills-lock.json`：两者都要提交，队友才能拿到相同的 skill。无法运行 `npx`，或者你的 agent 的 sandbox 无法写入那里？本仓库中每个 `skills/rachis-*` 文件夹都是自包含的，直接把你需要的文件夹复制到 agent 的 skills 目录也可以。

没有 init 步骤，也不需要配置。`specs/` 和 `.ai/wip/` 会在第一次需要时自动出现。不确定你的变更是 Small 还是 Large？不必自己决定：`rachis start` 会给出建议的级别，由你确认或改选。

## 日常命令

直接跟你的 agent 说话就行。以下说法会触发对应的 skill：

| 你想要… | 这样说 |
| :--- | :--- |
| 开始新工作 | `rachis start: <what you want>` |
| 继续进行中的任务 | `rachis next`（或 `rachis next <task>`） |
| 暂时搁置某个任务 | `pause <task>` |
| 检查 spec 是否与代码脱节 | `rachis sync` |
| 收尾任务并准备 PR | `rachis finish` |
| 放弃一个不打算做的任务 | `rachis finish`，然后说明你要放弃它 |
| 找出在无人留意时已经漂移的 spec | `audit specs` |
| 不必通读就能理解一个模块 | `rachis explain <module or question>` |
| 把模糊的想法或 ticket 理清 | `grill me: <idea>` |

## 典型工作流

### Small：一次 hotfix

```text
you    > rachis start: 重试成功后，登录页仍显示过期的错误提示
agent  > 分级：Small — 只涉及 src/auth/ 中的一个组件，没有契约或不变量变更。随时说"large"即可切换。
         （修复 bug，补上回归测试，运行测试）
         Spec 检查：auth — 修复 bug 以恢复文档描述的行为，无需修改 spec（reviewed → 2026-12-01）。
```

没有 WIP card，没有繁文缛节，也不需要第二条命令。Spec 检查会在同一流程中顺带完成，而 `reviewed` 日期的更新记录了确实有人检查过。

### Large：跨多个 session 的功能

```text
you    > rachis start: 让用户能把任意报表导出为 CSV
agent  > 分级：Large — 横跨 reports/ 和 storage/ 的新能力，新增一种 job 类型。
you    > go
agent  > 已创建 .ai/wip/add-export-csv.md（阶段 1-requirements）。
         先问两个问题：
         1. 导出上限是多少？超过约 5 万行时，我会流式写入对象存储并发送链接邮件（推荐）…
         2. 导出应遵循查看者的列级权限，还是报表所有者的？…
         …（一两轮问答）…
         需求已记录。继续进行技术分析吗？

  — 第二天，也许是队友，也许在另一个分支 —

you    > rachis next
agent  > 进行中：★ add-export-csv（2-tech，0/0）、fix-oauth-retry（5-implement，3/5）。
         继续 add-export-csv 吗（在当前分支上，昨天改动过）？或者指定另一张。
you    > yes
agent  > （分析代码，记录影响点和风险）… 推进到 3-design 吗？
  …
you    > rachis finish
agent  > 6 个任务全部完成，测试全绿。对照 origin/main 同步 spec：
           reports → 已更新：新增不变量"导出绝不包含查看者看不到的列"
           storage → 无需修改（只是内部 helper；reviewed → 2026-12-01）
         已删除 .ai/wip/add-export-csv.md。
         建议的 commit：feat(reports): export reports as CSV …
```

### 捕捉漏网的漂移

并非每个变更都会经过 Rachis。有人直接修了 bug，队友手动改了文件，其他工具动了代码。`audit` 会在事后把这些变更找出来：

```text
you    > audit specs
agent  > 9 份 spec 中有 2 份需要关注：
           billing  stale   自 2026-09-14 以来有 6 个未审查的 commit
           auth     broken  scope glob src/session/** 匹配不到任何文件（代码已迁移到 src/identity/）
         先审查 billing 吗？
you    > yes
agent  > （阅读这 6 个 commit）billing → 已更新：退款现在改走 ledger API（新增一条契约指针）。
         reviewed → 2026-12-01。可以随你的下一个变更一起提交，也可以单独提交。
```

### 一个分支上的多个任务

`.ai/wip/` 中每个任务对应一个文件，所以你可以运行 `rachis next` 并选择其中任意一个。一个分支可以同时承载一个功能和一个相关修复，任务也可以比它起始的分支存活得更久。由于卡片会被提交，交接只需 `git pull`，PR 评审者也能在代码旁边看到设计上下文。

每张卡片会记录它曾在哪些分支上被处理，并从第 2 阶段起记录一组代码 glob 作为 `scope`。`rachis next` 只用分支列表来建议默认选项（仍由你确认），`rachis finish` 则用 `scope` 只针对本任务的变更同步 spec，而不是分支上的所有变更。用“pause `<task>`”暂停一张卡，或用 `rachis finish` 放弃它。闲置超过 14 天的卡片会被标记出来。

## 工作原理：三层真相

```text
your-project/
├── specs/                  # 永久 — 薄如纸的 Living Spec，按需逐步生长
│   ├── index.json          #   为 agent 生成，切勿手动编辑
│   ├── README.md           #   为人类生成的地图，切勿手动编辑
│   ├── domains/            #   单个模块的能力边界
│   │   └── auth.md
│   └── flows/              #   跨模块的业务流程
│       └── checkout.md
├── .ai/
│   └── wip/                # 临时 — 每个 Large 任务一张卡，提交到仓库以便交接，
│       ├── fix-oauth-retry.md   完成后删除
│       └── add-export-csv.md
└── src/ & tests/           # 细节 — 算法、schema、类型、行为
```

| 层级 | 位置 | 内容 | 生命周期 |
| :--- | :--- | :--- | :--- |
| **细节真相** | `src/`、`tests/` | 算法、内部函数、完整的 schema 和类型 | 与代码共存亡 |
| **Living Spec** | `specs/` | 当前的边界、不变量、对外契约、关键决策（为什么） | 永久，原地更新 |
| **工作记忆** | `.ai/wip/<task-id>.md` | 需求 → 技术分析 → 设计 → 任务 → 实现笔记 | 直到 `rachis-finish` |

关键设计取舍：

- **渐进式接入。** 无需事先扫描整个项目。当你改动一个有价值却还没有 spec 的模块时，`rachis-sync` 会温和地询问它是否值得拥有第一份 Living Spec。
- **扁平分类，自动生成索引。** 只有 `specs/domains/` 和 `specs/flows/` 两类。每份 spec 在 frontmatter 中声明 `scope` glob 和 `summary`。`specs/index.json` 由脚本生成，让 AI 能以很低的成本找到相关的 1–2 份 spec；同时还会生成 `specs/README.md`，作为给人看的一页式地图。
- **软提醒，而非硬关卡。** 当代码变了而 spec 没变时，`rachis-sync` 会读取真实的 diff，告诉你 spec 是否真的需要更新。它从不阻止 commit。
- **审查会留下痕迹。** 每一次 sync 的结论，哪怕是"无需修改 spec"，都会更新 spec 的 `reviewed` 日期。携带这次更新的 commit 就成为该 spec 的审查点，`audit` 会列出此后所有改动过该 spec scope 的 commit。绕过 Rachis 的漂移不会就此消失，而是会在事后显现出来；agent 也会知道哪份 spec 已经过时，必须先对照代码核实才能信任。
- **只存储代码说不清的内容，其余按需推导。** Spec 只记录边界、不变量、契约和决策。当人需要了解*怎么做*时，`rachis-explain` 会根据 spec 和当前代码生成一份导读，并且从不保存，所以它不会过时。

## 六个 skill

| Skill | 职责 | 附带脚本？ |
| :--- | :--- | :---: |
| **`rachis-grill`** | 独立的需求／设计拷问者。每轮最多提 2–3 个关键问题，提问前先查代码，揪出矛盾，不擅自采用自己的默认值，经你确认后就停止。 | — |
| **`rachis-start`** | 单一入口。评估影响范围。**Small** 立即开始（附带测试），最后顺带做一次 spec 检查。**Large** 会等你同意，再创建 WIP card 并进行需求分析。两者都只需一句话就能改判。 | ✓ |
| **`rachis-next`** | 列出所有进行中的 WIP card（与分支无关），按最近活动排序，并建议最可能的一张：当前分支上正在处理的卡，否则是最近改动过的那张。只加载该卡及相关 spec，并把它推进一个阶段。也可以暂停某张卡。 | ✓ |
| **`rachis-sync`** | 重新生成索引和地图，把变更文件映射到 spec，并基于真实的 `git diff` 以及 spec 上次审查以来的所有 commit 判断漂移：结论要么是"无需修改 spec"，要么是一份最小修改建议，并记录在 spec 的 `reviewed` 日期中。会修复失效的 glob 和指针。还会为有价值但未覆盖的模块提议创建第一份 spec。收到 `audit specs` 时，会列出所有过时或损坏的 spec，并逐份补上审查。 | ✓ |
| **`rachis-finish`** | 核对清单和测试，只针对本任务的变更同步 spec（把卡片中长期有效的决策迁移到 spec），删除卡片，并起草 commit／PR 摘要。也可以放弃一个任务。 | ✓ |
| **`rachis-explain`** | 面向人的只读导读。从模块的 spec 出发，用 `audit` 检查这份 spec 是否可信，再阅读代码，讲解用途、入口、主流程、不变量及守护它们的测试，以及关键决策。最后附上一段 **Spec 检查**，列出 spec 与代码之间的任何不一致。从不写入文件。 | ✓ |

Large 任务会经历五个阶段，每个阶段都记录在对应的 WIP card 中：

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## Living Spec 准则

Living Spec **有意保持薄如纸**。以下规则由 `rachis-sync` 和 `rachis-finish` 执行：

- **80–120 行，软上限。** 超出意味着混入了实现细节，或者这个 domain 该拆分了。
- **禁止：** 内部函数／类／私有方法名、分步算法或控制流、粘贴的代码、完整的数据库 schema 或完整的类型定义。请改为指向文件（`src/auth/types.ts`）。
- **只用现在时。** 原地重写；不再成立的内容直接删除。历史交给 git。
- **不变量应有测试。** 每条不变量最好注明守护它的测试。
- **指针应可校验。** 文件指针请用行内代码写成相对于项目根目录的路径。`audit` 会标记出不再匹配任何文件的指针和 `scope` glob。
- **`reviewed` 记录最近一次检查。** Skill 在每次 sync 得出结论时都会把它设置为本地时间（`YYYY-MM-DDTHH:MM`），因此同一天的第二次审查仍是一次真正的修改。仅含日期的值依然被接受。没有真正核对过代码，就不要手动更新它。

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

`scope` glob **以项目根目录为锚点**：`src/auth/**` 匹配 `src/auth/` 下任意深度的文件，`*.ts` 只匹配根目录下的文件，`**/*.ts` 匹配任意位置，`?` 匹配单个字符，末尾的 `/` 等同于 `/**`。

章节标题、frontmatter 键和枚举值都保持英文，因为脚本要读取它们。其余内容都可以用你团队的语言编写；skill 也会用你所使用的语言回复。

## 为什么还要再来一套 spec 工作流？

| 工具 | 思路 | 优势 | Rachis 要解决的问题 |
| :--- | :--- | :--- | :--- |
| [`mattpocock/skills`](https://github.com/mattpocock/skills) | 把工程习惯做成 skill（如 `grill-me`） | 接入成本极低、按需挑选、需求对齐效果很好 | 没有系统级的长期记忆；项目变大后缺少架构层面的唯一事实来源 |
| [`github/spec-kit`](https://github.com/github/spec-kit) | 重量级 spec 流水线（`specs/NNN-feature/` + 严格关卡） | 严谨的 0→1 流程，评审关卡明确 | 小改动也要走繁重流程；`1 branch = 1 feature`；功能目录不断堆积，上线后就开始腐烂 |
| [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) | 双轨制（`specs/` + `changes/` + `changes/archive/`） | 以 delta 方式演进 spec，适合 brownfield | 完全依赖文本语义比对，缺少确定性的护栏；spec 容易膨胀并与代码脱节 |

Rachis 瞄准四个具体痛点：

1. **不再有腐烂的功能目录。** Ticket 是短命的，系统能力（domain 和 flow）才是长期存在的。Spec 按能力组织并原地更新，绝不按日期或编号堆积。
2. **小改动不必走重流程。** 单一入口只把工作分成两级：`Small` 和 `Large`。
3. **不绑定 git 分支。** 一个分支可以同时承载多个进行中的任务；任何任务都能以任意顺序、在任意 session 中推进。
4. **减少 spec 与代码的漂移。** 代码和测试承载实现层面的真相。Markdown 精简为薄如纸的 *Living Spec*，由确定性脚本加上 LLM 判断步骤保持一致，并留下审查记录，让被跳过的 sync 事后也能被发现。

## 取舍（有意为之）

- **靠自律，而非强制。** 漂移检测只是软提醒，不是 CI 关卡。能否保持同步，取决于提 PR 前是否运行了 `rachis-sync`／`rachis-finish`（或 Small 级别的 `rachis-start`，它会顺带同步）。不过被跳过的部分并不会消失：只要你去查看，`audit` 就会把它列出来，而 `rachis-start`／`rachis-next` 在加载过时的 spec 时也会将其标记出来。以后可能会加入可选的 CI 关卡模式。
- **路径级映射。** `scope` 使用文件路径 glob 而非 AST 分析：它适用于任何语言且无需依赖，但无法自行区分重构和行为变更。这个判断交给 `rachis-sync` 中读取真实 `git diff` 的 LLM。
- **有意保持精简。** Rachis 不会生成面面俱到的文档。如果你需要完整的 API 参考，请从代码生成。

## 脚本：`rachis-tool.mjs`

Skill 会替你调用它，但你也可以直接运行：项目根目录下没有它的副本，请使用任一已安装 skill 文件夹中的那一份。它需要 Node 18+、ESM，且零依赖。输出始终是 stdout 上的 JSON；错误输出到 stderr，并以非零退出码结束。

```bash
# rachis-tool.mjs ships in every skill folder, e.g. .agents/skills/rachis-sync/scripts/rachis-tool.mjs
node rachis-tool.mjs index  [--root <dir>]                              # regenerate specs/index.json + specs/README.md
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>|auto] [--task <id>]  # map changes → specs
node rachis-tool.mjs audit  [--root <dir>] [--spec <id>[,<id>...]]       # spec health: unreviewed commits, dead refs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`** 会合并工作区、已暂存和未跟踪的变更，如果提供了 `--base`，还会加上 `<ref>...HEAD`。`--base auto` 会选用默认分支（依次为 `origin/HEAD`、`main`、`master`），如果都不存在则给出警告。它能处理还没有任何 commit 的新仓库、重命名（新旧路径都计入）、非 ASCII 文件名，以及 `--root` 指向 monorepo 中某个 package 的情况。它总是基于内存中新生成的索引进行比对，如果磁盘上的文件已过时则报告 `index_stale`。加上 `--task <id>` 时，只有匹配该 WIP card `scope` glob 的变更会被映射，其余的列在 `out_of_task_files` 中，而 `task_card_changed` 会告诉你 card 本身是否被修改过（需求变了、但代码还没改）。
子命令用不到的选项（例如 `status --base`）和空值（`--base=`）会被拒绝，并以退出码 2 结束。

<details>
<summary>输出示例</summary>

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

**`audit`** 会检查每份 spec 的健康状况。Spec 的审查点是最后一次改动该 spec 文件的 commit（未提交的修改会报告为 `anchor_state: "uncommitted"`，但在提交之前审查点仍停留在最后一次提交的版本，因此未审查的 commit 绝不会消失）。`unreviewed_commits` 列出此后改动过该 spec `scope` 内文件的 commit，按从新到旧排列，最多 30 条（还有更多时 `truncated` 会提示你）。这在任何分支上都有效，包括合并后的 `main`。`dead_globs` 是匹配不到任何已跟踪或未跟踪文件的 `scope` glob，`dead_pointers` 则是 spec 正文中以行内代码写出、但实际不存在的文件路径。每份 spec 会得到一个 `health`：`ok`、`stale`（有未审查的 commit）或 `broken`（有失效的引用）。`--spec` 会把检查范围限定为指定的 id。

<details>
<summary>输出示例</summary>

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

**`status`** 读取 `.ai/wip/*.md` 的 frontmatter，并统计 `## 4. Task Breakdown` 下的复选框。卡片先按活跃状态排在前面，再按 `last_activity` 排序（卡片有未提交的变更时取文件时间，否则取其最后一次 commit 的时间）。`suggested` 是当前分支上的活跃卡片，否则是最近的一张活跃卡片。`--all-refs` 会加上 `ids_elsewhere`：只存在于其他本地或远程分支上的卡片 id。

<details>
<summary>输出示例</summary>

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

**`index`** 会写出按 `id` 排序、不含时间戳的 `specs/index.json`，并且只在内容变化时才重写。队友运行它也绝不会产生无意义的 diff。它还会写出 `specs/README.md`，这是一份按 domain 和 flow 分组、列出所有 spec 的地图，在 GitHub 上打开 `specs/` 时就会显示。两个文件都不包含 `reviewed`，因此确认一份 spec 只会改动该 spec 本身。如果 `specs/README.md` 是手写的，则不会被覆盖，只会给出警告。

## 名字的由来

**Rachis**（`/ˈreɪ.kɪs/`，*RAY-kis*）在解剖学中指**脊柱**，同时也是**羽毛的中轴（羽轴）**。

- **就像羽轴**，它又细又轻，却是撑起整个结构的承重主轴。相比之下，传统的 spec 文档只会越写越厚。
- **就像脊柱**，它很灵活（不绑定分支、可增量生长），而且有神经：`git diff` 让它能感知代码和 spec 何时不同步。

## 参与贡献

欢迎各种贡献，包括新的翻译。请阅读 [CONTRIBUTING.md](../../CONTRIBUTING.md) 和我们的[行为准则](../../CODE_OF_CONDUCT.md)。开发环境配置、测试和仓库结构也都在那里。如需报告安全漏洞，请参阅 [SECURITY.md](../../SECURITY.md)。版本说明见 [CHANGELOG.md](../../CHANGELOG.md)。

## 许可证

[MIT](../../LICENSE)

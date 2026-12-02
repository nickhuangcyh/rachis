<!-- i18n-source: README.md @ 262f1c635822 -->

# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../../LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

[English](../../README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · **日本語** · [한국어](README.ko.md) · [Español](README.es.md) · [Português (BR)](README.pt-BR.md) · [Français](README.fr.md) · [Deutsch](README.de.md)

> **Rachis** — *AI 駆動のコードベースのための、軽量で生きた背骨。*
>
> 羽根が飛べるのは重いからではなく、羽軸（rachis）があるからです。spec は紙のように薄く保ち、真実はコードとテストに持たせ、spec のずれ（drift）なしに出荷しましょう。

Rachis は、少数の **agent skill**（標準の `SKILL.md` 形式で、`npx skills` でインストール可能）と、**依存ゼロの Node.js スクリプト**から成るスイートです。この 2 つを組み合わせることで、開発チームは軽量で spec を意識した AI 開発ワークフローを手に入れられます。グリーンフィールドのデモだけでなく、**長く運用されている既存のコードベース（ブラウンフィールド）**でも機能します。

agent skill をサポートする AI コーディング CLI であれば、Claude Code、Codex、Gemini CLI、Kiro などどれでも動作します。

---

## クイックスタート

必要なもの：**Node.js 18+** と **git**。それだけです。スクリプトは npm の依存関係がゼロです。

```bash
# Install all six skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Non-interactive (CI, or an agent running the install): accept the defaults
npx -y skills add nickhuangcyh/rachis -y

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

あとは、お使いの AI コーディング CLI で次のように入力します。

```text
> rachis start: 月次レポートページに CSV エクスポートを追加する
```

インストール後は、新しい skill が読み込まれるよう AI CLI のセッションを再起動（またはリロード）してください。プロジェクトへのインストールでは `.agents/skills/rachis-*` と `skills-lock.json` が書き出されます。チームメイトが同じ skill を使えるよう、両方をコミットしてください。`npx` を実行できない、または agent のサンドボックスからそこに書き込めない場合は？このリポジトリの各 `skills/rachis-*` フォルダは自己完結しているので、必要なものを agent の skills ディレクトリにコピーするだけでも動作します。

初期化ステップも設定もありません。`specs/` と `.ai/wip/` は、初めて必要になったときに作成されます。変更が Small か Large か迷ったら？自分で決める必要はありません。`rachis start` がレベルを提案するので、それを確定するか変更するだけです。

## よく使うコマンド

agent に話しかけるだけです。次のフレーズで skill が起動します：

| やりたいこと | 言い方 |
| :--- | :--- |
| 新しい作業を始める | `rachis start: <what you want>` |
| 進行中のタスクを続ける | `rachis next`（または `rachis next <task>`） |
| タスクを後回しにする | `pause <task>` |
| spec がコードから乖離していないか確認する | `rachis sync` |
| タスクを仕上げて PR を準備する | `rachis finish` |
| やらないことにしたタスクを破棄する | `rachis finish` を実行し、破棄すると伝える |
| 誰も見ていないうちに乖離した spec を見つける | `audit specs` |
| モジュール全体を読まずに理解する | `rachis explain <module or question>` |
| あいまいなアイデアや ticket を詰める | `grill me: <idea>` |

## 典型的なワークフロー

### Small：ホットフィックス

```text
you    > rachis start: リトライ成功後もログインページに古いエラーが表示される
agent  > 判定：Small — src/auth/ 内の 1 コンポーネントのみで、契約や不変条件の変更なし。切り替えるならいつでも「large」と言ってください。
         （バグを修正し、回帰テストを追加して、テストを実行）
         spec チェック：auth — ドキュメント通りの振る舞いに戻すバグ修正、spec の変更なし（reviewed → 2026-12-01）。
```

WIP カードも、面倒な手続きも、2 つ目のコマンドもありません。spec チェックはその場で実行され、`reviewed` の更新によって誰かが確認したことが記録されます。

### Large：複数セッションにまたがる機能開発

```text
you    > rachis start: どのレポートも CSV でエクスポートできるようにする
agent  > 判定：Large — reports/ と storage/ にまたがる新機能で、ジョブタイプが追加されます。
you    > go
agent  > .ai/wip/add-export-csv.md を作成しました（ステージ 1-requirements）。
         まず 2 つ質問です：
         1. エクスポートの最大サイズは？ 約 5 万行を超える場合はオブジェクトストレージにストリーミングし、リンクをメールで送る方式をおすすめします …
         2. エクスポートは閲覧者の列レベル権限に従うべきですか、それともレポート所有者の権限ですか？ …
         … （1〜2 ラウンド） …
         要件を記録しました。技術分析に進みますか？

  — 翌日、もしかするとチームメイトが、もしかすると別のブランチで —

you    > rachis next
agent  > 進行中：★ add-export-csv (2-tech, 0/0)、fix-oauth-retry (5-implement, 3/5)。
         add-export-csv を続けますか（このブランチ、昨日更新）？ 別のものを指定することもできます。
you    > yes
agent  > （コードを分析し、影響箇所とリスクを記録）… 3-design に進みますか？
  …
you    > rachis finish
agent  > 6 つのタスクすべて完了、テストもグリーンです。origin/main に対する spec 同期：
           reports → 更新：新しい不変条件「エクスポートには閲覧者が見られない列を決して含めない」
           storage → 変更不要（内部ヘルパーのみ、reviewed → 2026-12-01）
         .ai/wip/add-export-csv.md を削除しました。
         コミットメッセージ案：feat(reports): export reports as CSV …
```

### すり抜けたずれを捕まえる

すべての変更が Rachis を通るわけではありません。誰かがバグを直接修正したり、チームメイトが手で編集したり、別のツールがコードに手を加えたりします。`audit` はそうした変更を後から見つけ出します。

```text
you    > audit specs
agent  > 9 個の spec のうち 2 個に対応が必要です：
           billing  stale   2026-09-14 以降、未レビューのコミットが 6 件
           auth     broken  scope の glob src/session/** に一致するファイルがない（コードは src/identity/ に移動）
         まず billing をレビューしますか？
you    > yes
agent  > （6 件のコミットを読む）billing → 更新：返金は ledger API を経由するようになった（新しい契約ポインタ）。
         reviewed → 2026-12-01。次の変更と一緒に、または単独でコミットしてください。
```

### 1 つのブランチで複数のタスク

`.ai/wip/` にはタスクごとに 1 ファイルが置かれるので、`rachis next` を実行してどれでも選べます。1 つのブランチで機能と関連する修正を一緒に抱えることもでき、タスクが開始時のブランチより長生きすることもあります。カードはコミットされるので、引き継ぎは `git pull` するだけ。PR のレビュアーもコードのすぐ隣で設計の背景を読めます。

各カードには作業したブランチが記録され、ステージ 2 以降はコードの glob による `scope` も記録されます。`rachis next` はブランチの一覧をデフォルトの提案にだけ使い（確定するのはあなたです）、`rachis finish` は `scope` を使って、ブランチ上のすべての変更ではなくこのタスクの変更だけを対象に spec を同期します。カードは「pause `<task>`」で一時停止でき、`rachis finish` で破棄できます。14 日を超えて放置されたカードには印が付きます。

## 仕組み：真実の 3 つのレイヤー

```text
your-project/
├── specs/                  # 永続 — 紙のように薄い Living Spec、必要になってから育てる
│   ├── index.json          #   agent 向けに生成、手動編集しない
│   ├── README.md           #   人間向けに生成されるマップ、手動編集しない
│   ├── domains/            #   1 モジュールの機能境界
│   │   └── auth.md
│   └── flows/              #   モジュールをまたぐビジネスフロー
│       └── checkout.md
├── .ai/
│   └── wip/                # 一時的 — Large タスクごとに 1 枚のカード、引き継ぎのためコミットし、
│       ├── fix-oauth-retry.md   完了時に削除
│       └── add-export-csv.md
└── src/ & tests/           # 詳細 — アルゴリズム、スキーマ、型、振る舞い
```

| レイヤー | 置き場所 | 保持するもの | 寿命 |
| :--- | :--- | :--- | :--- |
| **詳細の真実** | `src/`, `tests/` | アルゴリズム、内部関数、完全なスキーマと型 | コードが存在する限り |
| **Living Spec** | `specs/` | 現在の境界、不変条件、外部契約、重要な決定（なぜ） | 永続、その場で更新 |
| **作業メモリ** | `.ai/wip/<task-id>.md` | 要件 → 技術分析 → 設計 → タスク → 実装メモ | `rachis-finish` まで |

設計上の主な選択：

- **遅延導入。** プロジェクト全体を事前にスキャンすることはありません。spec のない重要なモジュールに触れたとき、`rachis-sync` が最初の Living Spec を作るべきかどうかを控えめに尋ねます。
- **浅い分類と生成されるインデックス。** あるのは `specs/domains/` と `specs/flows/` だけです。各 spec は frontmatter で `scope` の glob と `summary` を宣言します。`specs/index.json` は自動生成されるので、AI は該当する 1〜2 個の spec を低コストで見つけられます。あわせて、人間向けの 1 ページのマップとして `specs/README.md` も生成されます。
- **ハードゲートではなくソフトな警告。** コードが変わったのに spec が変わっていない場合、`rachis-sync` は実際の diff を読み、spec を本当に更新する必要があるかを教えてくれます。コミットをブロックすることは決してありません。
- **レビューは痕跡を残す。** 「変更不要」も含め、sync のあらゆる判定で spec の `reviewed` の日付が更新されます。それを含むコミットが spec のレビュー地点となり、`audit` はその後に spec の `scope` を変更したすべてのコミットを一覧表示します。Rachis を通らなかったずれも消えずに後から浮かび上がり、agent は spec が古くなっていて、信頼する前にコードと照らし合わせる必要があるかどうかを判断できます。
- **コードが語れないことだけを保存し、残りは必要なときに導き出す。** spec が保持するのは境界、不変条件、契約、決定です。人間が*どのように*動くかを知りたいときは、`rachis-explain` が spec と現在のコードから解説を生成します。保存はしないので、古くなることもありません。

## 6 つの skill

| Skill | 役割 | スクリプト同梱？ |
| :--- | :--- | :---: |
| **`rachis-grill`** | 単体で使える要件・設計の問い詰め役。1 ラウンドにつき重要な質問は最大 2〜3 個、質問する前にコードを調査し、矛盾を浮かび上がらせ、自分の既定値を確認なしに採用せず、あなたが確認した時点で終わります。 | — |
| **`rachis-start`** | 唯一の入口。影響範囲を評価します。**Small** はすぐに着手し（テスト付き）、最後にその場で spec チェックを行います。**Large** はあなたの OK を待ってから WIP カードを作成し、要件分析を実施します。どちらもひと言で上書きできます。 | ✓ |
| **`rachis-next`** | 進行中のすべての WIP カードを（ブランチに関係なく）新しい順に一覧表示し、最も可能性の高い 1 枚を提案します。現在のブランチで作業していたカード、なければ最後に触ったカードです。そのカードと関連する spec だけを読み込んで 1 ステージ進めます。カードを一時停止することもできます。 | ✓ |
| **`rachis-sync`** | インデックスとマップを再生成し、変更されたファイルを spec に対応付け、実際の `git diff` と spec の最後のレビュー以降のコミットからずれを判断します。結果は「spec の変更不要」か最小限の編集提案のどちらかで、spec の `reviewed` の日付に記録されます。無効になった glob やポインタを修復します。spec のない重要なモジュールには最初の spec を提案します。`audit specs` と頼むと、古くなった spec や壊れた spec をすべて一覧表示し、1 つずつ最新の状態に追いつかせます。 | ✓ |
| **`rachis-finish`** | チェックリストとテストを検証し、このタスクの変更だけを対象に spec を同期（長く残すべき決定をカードから spec へ移す）し、カードを削除して、commit/PR のサマリーを下書きします。タスクを破棄することもできます。 | ✓ |
| **`rachis-explain`** | 人間向けの読み取り専用の解説。モジュールの spec から始め、`audit` で spec を信頼できるか確認したうえでコードを読み、目的、エントリーポイント、主要なフロー、不変条件とそれを守るテスト、重要な決定を説明します。最後に **spec チェック**として spec とコードの食い違いを列挙します。ファイルは一切書き込みません。 | ✓ |

Large タスクは 5 つのステージを進み、それぞれが WIP カードに記録されます。

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## Living Spec の規律

Living Spec は**意図的に紙のように薄く**作られています。`rachis-sync` と `rachis-finish` が守らせるルールは次のとおりです。

- **80〜120 行（ソフトリミット）。** それより長いなら、実装の詳細が紛れ込んでいるか、domain を分割すべきです。
- **禁止事項：** 内部の関数・クラス・プライベートメソッド名、ステップごとのアルゴリズムや制御フロー、貼り付けたコード、完全な DB スキーマや完全な型定義。代わりにファイルを指し示しましょう（`src/auth/types.ts`）。
- **現在形のみ。** その場で書き直し、もう正しくない内容は削除します。履歴は git にあります。
- **不変条件はテストされるべき。** 各不変条件には、それを守るテストを明記するのが理想です。
- **ポインタは検証可能に。** ファイルへのポインタは、プロジェクトルートからの相対パスをインラインコードで書きます。`audit` は、もうどのファイルにも一致しないポインタや `scope` の glob を指摘します。
- **`reviewed` は最後の確認を記録する。** skill は sync の判定のたびにこれをローカル時刻（`YYYY-MM-DDTHH:MM`）で設定するので、同じ日の 2 回目のレビューも実際の編集として残ります。日付のみの値も引き続き使えます。実際にコードを確認せずに手で更新しないでください。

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

`scope` の glob は**プロジェクトルートを基準**にします。`src/auth/**` は `src/auth/` 配下の任意の深さのファイルに、`*.ts` はルート直下のファイルのみに、`**/*.ts` はあらゆる場所にマッチします。`?` は 1 文字にマッチし、末尾の `/` は `/**` を意味します。

セクション見出し、frontmatter のキー、列挙値はスクリプトが読み取るため英語のままにします。それ以外はチームの言語で書いて構いません。skill はあなたが使う言語で返答します。

## なぜまた spec ワークフローなのか？

| ツール | アプローチ | 強み | Rachis が解決すること |
| :--- | :--- | :--- | :--- |
| [`mattpocock/skills`](https://github.com/mattpocock/skills) | エンジニアリングの習慣を skill 化（例：`grill-me`） | 導入コストが非常に低く、必要なものだけ選べ、要件のすり合わせに優れる | システムレベルの長期記憶がない。プロジェクトが大きくなってもアーキテクチャの信頼できる情報源がない |
| [`github/spec-kit`](https://github.com/github/spec-kit) | 重厚な spec パイプライン（`specs/NNN-feature/` + 厳格なゲート） | 明示的なレビューゲートを備えた厳密な 0→1 プロセス | 小さな変更でも手続きが重い。`1 branch = 1 feature`。機能フォルダが積み上がり、出荷後は放置されて腐る |
| [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) | 二本立て（`specs/` + `changes/` + `changes/archive/`） | ブラウンフィールド向けの差分ベースの spec 進化 | 純粋にテキストの意味比較に頼り、決定論的なガードレールがない。spec は肥大化し、コードからずれがち |

Rachis は 4 つの具体的な課題に取り組みます。

1. **腐っていく機能フォルダはもう不要。** チケットは短命で、システムの機能（domain と flow）は長命です。spec は機能単位で整理されてその場で更新され、日付や番号で積み上がることはありません。
2. **小さな変更に重いプロセスは不要。** 1 つの入口が作業を `Small` と `Large` の 2 段階だけに振り分けます。
3. **git ブランチに縛られない。** 1 つのブランチで複数の進行中タスクを抱えられ、どのタスクでも、どの順番でも、どのセッションからでも進められます。
4. **spec とコードのずれを減らす。** 実装の真実はコードとテストが持ちます。Markdown は紙のように薄い *Living Spec* にまで縮み、決定論的なスクリプトと LLM による判断ステップで整合性が保たれます。さらにレビューの記録が残るので、sync を飛ばしても後から気づけます。

## トレードオフ（意図的な設計）

- **強制より規律。** ずれの検出はソフトな警告であり、CI ゲートではありません。同期を保てるかどうかは、PR の前に `rachis-sync` / `rachis-finish`（またはその場で同期する Small の `rachis-start`）を実行するかにかかっています。ただし、飛ばしたものが消えてしまうわけではありません。`audit` を実行すればいつでも一覧で確認でき、`rachis-start` / `rachis-next` は古くなった spec を読み込むときにそれを指摘します。オプションの CI ゲートモードは将来追加されるかもしれません。
- **パスレベルの対応付け。** `scope` は AST 解析ではなくファイルパスの glob を使います。どんな言語でも動作し依存関係も不要ですが、それだけではリファクタリングと振る舞いの変更を区別できません。その判断は、`rachis-sync` で実際の `git diff` を読む LLM に委ねられます。
- **意図的に薄く。** Rachis は網羅的なドキュメントを生成しません。完全な API リファレンスが必要なら、コードから生成してください。

## スクリプト：`rachis-tool.mjs`

skill が代わりに呼び出してくれますが、直接実行することもできます。プロジェクトのルートにはコピーがないので、インストール済みの任意の skill フォルダ内にあるものを使ってください。必要なのは Node 18+ と ESM だけで、依存関係はゼロです。出力は常に stdout への JSON で、エラーは stderr に出力され、終了コードは 0 以外になります。

```bash
# rachis-tool.mjs ships in every skill folder, e.g. .agents/skills/rachis-sync/scripts/rachis-tool.mjs
node rachis-tool.mjs index  [--root <dir>]                              # regenerate specs/index.json + specs/README.md
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>|auto] [--task <id>]  # map changes → specs
node rachis-tool.mjs audit  [--root <dir>] [--spec <id>[,<id>...]]       # spec health: unreviewed commits, dead refs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`** はワーキングツリー、ステージ済み、未追跡の変更を合わせ、`--base` が指定された場合は `<ref>...HEAD` も加えます。`--base auto` はデフォルトブランチ（`origin/HEAD`、次に `main`、次に `master`）を選び、見つからなければ警告します。コミットのない新規リポジトリ、リネーム（両方のパスを対象とする）、非 ASCII のファイル名、monorepo 内のパッケージを指す `--root` にも対応しています。常にメモリ上で新しく生成したインデックスに対して評価し、ディスク上のファイルが古ければ `index_stale` を報告します。`--task <id>` を指定すると、その WIP カードの `scope` glob に一致する変更だけがマッピングされ、それ以外は `out_of_task_files` に列挙されます。また `task_card_changed` で、カード自体が編集されたかどうか（コードの変更はまだないが要件が変わった場合）がわかります。
サブコマンドが使わないオプション（例：`status --base`）や空の値（`--base=`）は、終了コード 2 で拒否されます。

<details>
<summary>出力例</summary>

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

**`audit`** は各 spec の健全性をチェックします。spec のレビュー地点は、spec ファイルに最後に触れたコミットです（未コミットの編集は `anchor_state: "uncommitted"` として報告されますが、コミットされるまでレビュー地点は最後にコミットされたバージョンのままなので、未レビューのコミットが消えることはありません）。`unreviewed_commits` は、その後に spec の `scope` 内のファイルを変更したコミットを新しい順に最大 30 件まで列挙します（それ以上ある場合は `truncated` でわかります）。これはマージ後の `main` を含め、どのブランチでも機能します。`dead_globs` は追跡中・未追跡のどのファイルにも一致しない `scope` の glob、`dead_pointers` は spec 本文中のインラインコードのファイルパスのうち存在しないものです。各 spec には `health` として `ok`、`stale`（未レビューのコミットあり）、`broken`（無効な参照あり）のいずれかが付きます。`--spec` を指定すると、指定した id だけをチェックします。

<details>
<summary>出力例</summary>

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

**`status`** は `.ai/wip/*.md` の frontmatter を読み取り、`## 4. Task Breakdown` 配下のチェックボックスを数えます。カードはアクティブなものを先にし、次に `last_activity`（カードに未コミットの変更があればファイルの更新時刻、なければ最後のコミット時刻）で並べます。`suggested` は現在のブランチ上のアクティブなカード、なければ最も最近のアクティブなカードです。`--all-refs` を付けると `ids_elsewhere`（他のローカルまたはリモートブランチにしか存在しないカード id）が追加されます。

<details>
<summary>出力例</summary>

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

**`index`** は `specs/index.json` を `id` 順にソートし、タイムスタンプなしで書き出します。内容が変わったときだけ書き換えるので、チームメイトが実行しても余計な diff は生まれません。あわせて `specs/README.md` も書き出します。これはすべての spec を domain と flow に分けて並べたマップで、GitHub で `specs/` を開くと表示されます。どちらのファイルにも `reviewed` は含まれないため、spec を確認しても変更されるのはその spec 自体だけです。手書きの `specs/README.md` がある場合は、警告を出したうえでそのままにします。

## 名前の由来

**Rachis**（`/ˈreɪ.kɪs/`、*レイキス*）は、解剖学における**脊柱**と、**羽根の中心を通る軸（羽軸）**の両方を意味します。

- **羽軸のように**、細くて軽いにもかかわらず、構造全体を支える荷重軸です。厚くなる一方の従来の spec ドキュメントとは対照的です。
- **背骨のように**、柔軟で（ブランチに縛られず、少しずつ成長する）、神経も持っています。`git diff` によって、コードと spec の同期がずれたことを感知できます。

## コントリビューション

新しい翻訳を含め、コントリビューションを歓迎します。[CONTRIBUTING.md](../../CONTRIBUTING.md) と[行動規範](../../CODE_OF_CONDUCT.md)をお読みください。開発環境のセットアップ、テスト、リポジトリ構成もそこで説明しています。脆弱性を報告する場合は [SECURITY.md](../../SECURITY.md) を参照してください。リリースノートは [CHANGELOG.md](../../CHANGELOG.md) にあります。

## ライセンス

[MIT](../../LICENSE)

<!-- i18n-source: README.md @ 262f1c635822 -->

# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../../LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

[English](../../README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · **Português (BR)** · [Français](README.fr.md) · [Deutsch](README.de.md)

> **Rachis** — *A espinha dorsal leve e viva para codebases movidos a IA.*
>
> Uma pena não voa por ser pesada, mas graças à sua raque. Mantenha suas specs finas como papel, deixe o código e os testes guardarem a verdade, e entregue sem que as specs se desviem.

Rachis é um pequeno conjunto de **agent skills** (formato padrão `SKILL.md`, instaláveis com `npx skills`) mais um **script Node.js sem dependências**. Juntos, eles dão a times de engenharia um fluxo de desenvolvimento com IA leve e orientado a specs, que funciona em **codebases existentes e de longa duração (brownfield)**, e não só em demos greenfield.

Funciona com qualquer CLI de programação com IA que suporte agent skills: Claude Code, Codex, Gemini CLI, Kiro e outras.

---

## Início rápido

Requisitos: **Node.js 18+** e **git**. Nada mais; o script não tem nenhuma dependência npm.

```bash
# Install all six skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Non-interactive (CI, or an agent running the install): accept the defaults
npx -y skills add nickhuangcyh/rachis -y

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

Depois, na sua CLI de programação com IA:

```text
> rachis start: adicionar exportação em CSV na página do relatório mensal
```

Não há etapa de init nem configuração. `specs/` e `.ai/wip/` aparecem na primeira vez em que são necessários. Não sabe se a sua mudança é Small ou Large? Você não precisa decidir: `rachis start` propõe um nível e você confirma ou troca.

## Comandos do dia a dia

É só falar com o seu agente. Estas frases acionam as skills:

| Você quer… | Diga |
| :--- | :--- |
| Começar um trabalho novo | `rachis start: <what you want>` |
| Continuar uma tarefa em andamento | `rachis next` (ou `rachis next <task>`) |
| Estacionar uma tarefa para depois | `pause <task>` |
| Verificar se as specs se desviaram do código | `rachis sync` |
| Concluir uma tarefa e preparar o PR | `rachis finish` |
| Descartar uma tarefa que você não vai fazer | `rachis finish` e depois diga que está abandonando |
| Encontrar specs que se desviaram sem ninguém perceber | `audit specs` |
| Entender um módulo sem ler tudo | `rachis explain <module or question>` |
| Lapidar uma ideia ou um ticket vago | `grill me: <idea>` |

## Fluxos de trabalho típicos

### Small: um hotfix

```text
you    > rachis start: a página de login mostra um erro antigo depois de uma nova tentativa bem-sucedida
agent  > Triage: Small — um único componente em src/auth/, sem mudança de contrato ou invariante. Diga "large" a qualquer momento para mudar.
         (corrige o bug, adiciona um teste de regressão, roda os testes)
         Checagem de spec: auth — correção de bug que restaura o comportamento documentado, nenhuma mudança de spec (reviewed → 2026-12-01).
```

Sem WIP card, sem cerimônia, sem um segundo comando. A checagem de spec roda ali mesmo, e a atualização do `reviewed` registra que alguém olhou.

### Large: uma feature ao longo de várias sessões

```text
you    > rachis start: permitir que os usuários exportem qualquer relatório como CSV
agent  > Triage: Large — nova capacidade abrangendo reports/ e storage/, adiciona um tipo de job.
you    > manda ver
agent  > Criado .ai/wip/add-export-csv.md (etapa 1-requirements).
         Antes, duas perguntas:
         1. Tamanho máximo da exportação? Acima de ~50 mil linhas, eu faria streaming para o object storage e enviaria um link por e-mail (recomendado) …
         2. As exportações devem respeitar as permissões por coluna de quem visualiza, ou as do dono do relatório? …
         … (uma ou duas rodadas) …
         Requisitos registrados. Seguir para a análise técnica?

  — no dia seguinte, talvez um colega, talvez outra branch —

you    > rachis next
agent  > Em andamento: ★ add-export-csv (2-tech, 0/0), fix-oauth-retry (5-implement, 3/5).
         Continuar add-export-csv (nesta branch, mexido ontem)? Ou diga outro.
you    > sim
agent  > (analisa o código, registra pontos de impacto e riscos) … Avançar para 3-design?
  …
you    > rachis finish
agent  > Todas as 6 tarefas concluídas, testes verdes. Sincronização de specs contra origin/main:
           reports → atualizada: novo invariante "exportações nunca incluem colunas que quem visualiza não pode ver"
           storage → nenhuma mudança necessária (apenas um helper interno; reviewed → 2026-12-01)
         Apagado .ai/wip/add-export-csv.md.
         Commit sugerido: feat(reports): export reports as CSV …
```

### Pegando o desvio que escapou

Nem toda mudança passa pelo Rachis. Alguém corrige um bug direto, um colega edita à mão, outra ferramenta mexe no código. O `audit` encontra essas mudanças depois:

```text
you    > audit specs
agent  > 2 de 9 specs precisam de atenção:
           billing  stale   6 commits não revisados desde 2026-09-14
           auth     broken  o glob de scope src/session/** não casa com nada (o código foi para src/identity/)
         Revisar billing primeiro?
you    > sim
agent  > (lê os 6 commits) billing → atualizada: reembolsos agora passam pela API do ledger (novo ponteiro de contrato).
         reviewed → 2026-12-01. Faça o commit junto com a sua próxima mudança, ou separado.
```

### Várias tarefas em uma branch

`.ai/wip/` guarda um arquivo por tarefa, então você pode rodar `rachis next` e escolher qualquer uma delas. Uma branch pode carregar uma feature mais um fix relacionado, e uma tarefa pode sobreviver à branch em que começou. Como os cards são commitados, o handoff é só um `git pull`, e quem revisa o PR consegue ler o contexto de design ao lado do código.

Cada card registra as branches em que foi trabalhado e, a partir da etapa 2, um `scope` de globs de código. `rachis next` usa a lista de branches só para sugerir um padrão (você ainda confirma), e `rachis finish` usa o `scope` para sincronizar as specs apenas com as mudanças desta tarefa, não com todas as mudanças da branch. Estacione um card com "pause `<task>`" ou descarte-o com `rachis finish`. Cards parados há mais de 14 dias são sinalizados.

## Como funciona: três camadas de verdade

```text
your-project/
├── specs/                  # PERMANENTE — Living Specs finas como papel, criadas sob demanda
│   ├── index.json          #   gerado para agentes, nunca editado à mão
│   ├── README.md           #   mapa gerado para humanos, nunca editado à mão
│   ├── domains/            #   fronteira de capacidades de um módulo
│   │   └── auth.md
│   └── flows/              #   fluxos de negócio entre módulos
│       └── checkout.md
├── .ai/
│   └── wip/                # TEMPORÁRIO — um card por tarefa Large, commitado para o handoff,
│       ├── fix-oauth-retry.md   apagado ao finalizar
│       └── add-export-csv.md
└── src/ & tests/           # DETALHE — algoritmos, schemas, tipos, comportamento
```

| Camada | Fica em | Contém | Tempo de vida |
| :--- | :--- | :--- | :--- |
| **Verdade de detalhe** | `src/`, `tests/` | Algoritmos, funções internas, schemas e tipos completos | Enquanto o código existir |
| **Living Spec** | `specs/` | Fronteiras atuais, invariantes, contratos externos, decisões-chave (o porquê) | Permanente, atualizada no lugar |
| **Memória de trabalho** | `.ai/wip/<task-id>.md` | Requisitos → análise técnica → design → tarefas → notas de implementação | Até o `rachis-finish` |

Principais decisões de design:

- **Adoção preguiçosa.** Nada de varredura inicial do projeto inteiro. Quando você mexe em um módulo valioso sem spec, o `rachis-sync` pergunta com delicadeza se ele merece sua primeira Living Spec.
- **Taxonomia rasa, índice gerado.** Existem apenas `specs/domains/` e `specs/flows/`. Cada spec declara globs de `scope` e um `summary` no frontmatter. O `specs/index.json` é gerado, então a IA consegue achar as 1–2 specs certas com baixo custo, e o `specs/README.md` é gerado junto como um mapa de uma página para humanos.
- **Avisos suaves, não gates rígidos.** Quando o código muda mas a spec dele não, o `rachis-sync` lê o diff real e diz se a spec realmente precisa ser atualizada. Ele nunca bloqueia um commit.
- **Revisões deixam rastro.** Todo veredito do sync, mesmo "nenhuma mudança necessária", atualiza a data `reviewed` da spec. O commit que a carrega vira o ponto de revisão da spec, e o `audit` lista todos os commits posteriores que mudaram o scope da spec. O desvio que passou por fora do Rachis aparece depois em vez de sumir, e o agente sabe quando uma spec está desatualizada e precisa ser conferida com o código antes de ser considerada confiável.
- **Guarde só o que o código não diz; derive o resto sob demanda.** As specs guardam fronteiras, invariantes, contratos e decisões. Quando uma pessoa precisa do *como*, o `rachis-explain` gera um passo a passo a partir da spec e do código atual, e nunca o salva, então ele não tem como ficar desatualizado.

## As seis skills

| Skill | Papel | Inclui o script? |
| :--- | :--- | :---: |
| **`rachis-grill`** | Interrogador independente de requisitos/design. No máximo 2–3 perguntas críticas por rodada, investiga o código antes de perguntar, expõe contradições e nunca adota os próprios padrões sem perguntar e para assim que você confirma. | — |
| **`rachis-start`** | Ponto de entrada único. Avalia o raio de impacto. **Small** começa na hora (com testes) e termina com uma checagem de spec embutida. **Large** espera o seu OK, depois cria um WIP card e roda a análise de requisitos. Mude qualquer um dos dois com uma palavra. | ✓ |
| **`rachis-next`** | Lista todos os WIP cards em andamento (independente da branch), do mais recente para o mais antigo, e sugere o mais provável: o card trabalhado na branch atual ou, se não houver, o mexido mais recentemente. Carrega só esse card mais as specs relacionadas e o avança uma etapa. Também pode pausar um card. | ✓ |
| **`rachis-sync`** | Regenera o índice e o mapa, mapeia os arquivos alterados para specs e avalia o desvio a partir do `git diff` real mais os commits desde a última revisão da spec: ou "nenhuma mudança de spec necessária", ou uma proposta de edição mínima, registrada na data `reviewed` da spec. Conserta globs e ponteiros mortos. Oferece primeiras specs para módulos valiosos sem cobertura. Com `audit specs`, lista todas as specs desatualizadas ou quebradas e as coloca em dia, uma de cada vez. | ✓ |
| **`rachis-finish`** | Verifica o checklist e os testes, sincroniza as specs apenas com as mudanças desta tarefa (movendo as decisões duradouras do card para a spec), apaga o card e rascunha o resumo do commit/PR. Também pode abandonar uma tarefa. | ✓ |
| **`rachis-explain`** | Passo a passo somente leitura para pessoas. Parte da spec do módulo, verifica com o `audit` se dá para confiar nela, lê o código e explica o propósito, os pontos de entrada, o fluxo principal, os invariantes com seus testes e as decisões-chave. Termina com uma **Checagem de spec** que lista qualquer divergência entre spec e código. Nunca grava arquivos. | ✓ |

Tarefas Large passam por cinco etapas, cada uma registrada no seu WIP card:

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## Disciplina da Living Spec

Uma Living Spec é **fina como papel de propósito**. As regras, aplicadas pelo `rachis-sync` e pelo `rachis-finish`:

- **80–120 linhas, limite flexível.** Se passar disso, vazou detalhe de implementação ou o domínio deveria ser dividido.
- **Proibido:** nomes de funções/classes/métodos privados internos, algoritmos passo a passo ou fluxo de controle, código colado, schemas completos de banco ou definições de tipos completas. Em vez disso, aponte para arquivos (`src/auth/types.ts`).
- **Somente no presente.** Reescreva no lugar; apague o que não é mais verdade. O histórico fica no git.
- **Invariantes devem ter testes.** Idealmente, cada invariante cita o teste que o protege.
- **Ponteiros são verificáveis.** Escreva ponteiros para arquivos como código inline, relativos à raiz do projeto. O `audit` sinaliza ponteiros e globs de `scope` que não casam mais com nenhum arquivo.
- **`reviewed` registra a última checagem.** As skills o atualizam a cada veredito de sync. Não mexa nele à mão sem conferir o código de verdade.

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

Os globs de `scope` são **ancorados na raiz do projeto**: `src/auth/**` casa com arquivos em qualquer profundidade dentro de `src/auth/`, `*.ts` casa só com arquivos da raiz, `**/*.ts` casa em qualquer lugar, `?` casa com um caractere, e uma `/` no final equivale a `/**`.

Títulos de seção, chaves do frontmatter e valores de enum ficam em inglês, porque o script os lê. Todo o resto é escrito no idioma do seu time; as skills respondem no idioma que você usar.

## Por que mais um fluxo de specs?

| Ferramenta | Abordagem | Pontos fortes | O que o Rachis resolve |
| :--- | :--- | :--- | :--- |
| [`mattpocock/skills`](https://github.com/mattpocock/skills) | Hábitos de engenharia como skills (ex.: `grill-me`) | Custo de adoção muito baixo, você escolhe o que usar, ótimo alinhamento de requisitos | Sem memória de longo prazo em nível de sistema; sem fonte de verdade arquitetural conforme o projeto cresce |
| [`github/spec-kit`](https://github.com/github/spec-kit) | Pipeline de specs pesado (`specs/NNN-feature/` + gates rígidos) | Processo 0→1 rigoroso com gates de revisão explícitos | Muita cerimônia mesmo para mudanças pequenas; `1 branch = 1 feature`; pastas de features se acumulam e apodrecem depois de entregues |
| [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) | Duas trilhas (`specs/` + `changes/` + `changes/archive/`) | Evolução de specs baseada em deltas para brownfield | Depende de comparação semântica puramente textual, sem salvaguardas determinísticas; as specs tendem a inchar e a se afastar do código |

O Rachis ataca quatro dores concretas:

1. **Chega de pastas de features apodrecendo.** Tickets têm vida curta; capacidades do sistema (domínios e fluxos) têm vida longa. As specs são organizadas por capacidade e atualizadas no lugar, nunca empilhadas por data ou número.
2. **Nada de processo pesado para mudanças pequenas.** Um único ponto de entrada faz a triagem do trabalho em apenas dois níveis, `Small` e `Large`.
3. **Sem amarras às branches do git.** Uma branch pode carregar várias tarefas em andamento; avance qualquer uma delas, em qualquer ordem, em qualquer sessão.
4. **Menos desvio entre spec e código.** O código e os testes guardam a verdade da implementação. O Markdown encolhe para uma *Living Spec* fina como papel, mantida alinhada por um script determinístico mais uma etapa de julgamento do LLM, com um rastro de revisões que torna visível depois um sync que foi pulado.

## Trade-offs (por design)

- **Disciplina em vez de imposição.** A detecção de desvio é um aviso suave, não um gate de CI. Manter tudo em sincronia depende de rodar `rachis-sync` / `rachis-finish` (ou um `rachis-start` Small, que sincroniza ali mesmo) antes dos PRs. Mas o que é pulado não desaparece: o `audit` lista tudo sempre que você olhar, e `rachis-start` / `rachis-next` sinalizam uma spec desatualizada ao carregá-la. Um modo opcional de gate em CI pode vir no futuro.
- **Mapeamento por caminho.** O `scope` usa globs de caminho de arquivo, não análise de AST: funciona com qualquer linguagem e não precisa de dependências, mas sozinho não distingue um refactor de uma mudança de comportamento. Esse julgamento fica a cargo do LLM, que lê o `git diff` real no `rachis-sync`.
- **Fino por design.** O Rachis não gera documentação exaustiva. Se você precisa de referências de API completas, gere-as a partir do código.

## O script: `rachis-tool.mjs`

As skills o chamam por você, mas você também pode rodá-lo diretamente. Ele precisa de Node 18+, ESM e nenhuma dependência. A saída é sempre JSON no stdout; erros vão para o stderr com código de saída diferente de zero.

```bash
# rachis-tool.mjs ships in every skill folder, e.g. .agents/skills/rachis-sync/scripts/rachis-tool.mjs
node rachis-tool.mjs index  [--root <dir>]                              # regenerate specs/index.json + specs/README.md
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>|auto] [--task <id>]  # map changes → specs
node rachis-tool.mjs audit  [--root <dir>] [--spec <id>[,<id>...]]       # spec health: unreviewed commits, dead refs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`** combina as mudanças do working tree, as staged e as untracked, mais `<ref>...HEAD` quando `--base` é informado. Lida com repositórios novos sem commits, renomeações (os dois caminhos contam), nomes de arquivo não ASCII e `--root` apontando para um pacote dentro de um monorepo. Sempre avalia contra um índice novo em memória e reporta `index_stale` se o arquivo em disco estiver desatualizado. Com `--task <id>`, só as mudanças que batem com os globs de `scope` daquele WIP card são mapeadas; o resto é listado em `out_of_task_files`.

<details>
<summary>Exemplo de saída</summary>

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

**`audit`** verifica a saúde de cada spec. O ponto de revisão da spec é o último commit que mexeu no arquivo da spec (uma edição não commitada conta como "em revisão agora"). `unreviewed_commits` lista os commits posteriores que alteraram um arquivo no `scope` da spec, do mais recente para o mais antigo e limitados a 30 (`truncated` avisa quando há mais). Isso funciona em qualquer branch, inclusive na `main` depois de um merge. `dead_globs` são globs de `scope` que não casam com nenhum arquivo, tracked ou untracked, e `dead_pointers` são caminhos de arquivo escritos como código inline no corpo da spec que não existem. Cada spec recebe um `health` de `ok`, `stale` (commits não revisados) ou `broken` (referências mortas). `--spec` limita a verificação aos ids informados.

<details>
<summary>Exemplo de saída</summary>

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

**`status`** lê o frontmatter de `.ai/wip/*.md` e conta as checkboxes sob `## 4. Task Breakdown`. Os cards são ordenados com os ativos primeiro e depois por `last_activity` (hora do arquivo se o card tiver mudanças não commitadas; senão, a hora do último commit dele). `suggested` é o card ativo na branch atual ou, se não houver, o ativo mais recente. `--all-refs` adiciona `ids_elsewhere`: ids de cards que só existem em outras branches locais ou remotas.

<details>
<summary>Exemplo de saída</summary>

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

**`index`** grava `specs/index.json` ordenado por `id`, sem timestamps, e só o reescreve quando o conteúdo muda. Colegas que o rodam nunca geram diffs ruidosos. Ele também grava o `specs/README.md`, um mapa de todas as specs agrupadas em domínios e fluxos, que o GitHub mostra quando você abre `specs/`. Nenhum dos dois arquivos inclui `reviewed`, então confirmar uma spec só mexe na própria spec. Um `specs/README.md` escrito à mão é deixado como está, com um aviso.

## O nome

**Rachis** (`/ˈreɪ.kɪs/`, *RÊI-kis*; em português, "raque") significa tanto a **coluna vertebral** na anatomia quanto o **eixo central de uma pena**.

- **Como a raque de uma pena**, é fina e leve, mas é o eixo que sustenta a carga e mantém toda a estrutura unida. Compare isso com os documentos de especificação tradicionais, que só ficam mais grossos.
- **Como uma coluna vertebral**, é flexível (não fica presa a branches, cresce de forma incremental) e tem nervos: o `git diff` permite que ela perceba quando código e specs saem de sincronia.

## Contribuindo

Contribuições são bem-vindas, incluindo novas traduções. Leia o [CONTRIBUTING.md](../../CONTRIBUTING.md) e o nosso [Código de Conduta](../../CODE_OF_CONDUCT.md). A configuração de desenvolvimento, os testes e a estrutura do repositório também estão explicados lá. Para reportar uma vulnerabilidade, veja o [SECURITY.md](../../SECURITY.md). As notas de versão ficam no [CHANGELOG.md](../../CHANGELOG.md).

## Licença

[MIT](../../LICENSE)

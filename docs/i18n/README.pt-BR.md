<!-- i18n-source: README.md @ 9617bab818fb -->

# Rachis

[![CI](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nickhuangcyh/rachis/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../../LICENSE) ![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

[English](../../README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · **Português (BR)** · [Français](README.fr.md) · [Deutsch](README.de.md)

> **Rachis** — *A espinha dorsal leve e viva para codebases movidos a IA.*
>
> Uma pena não voa por ser pesada, mas graças à sua raque. Mantenha suas specs finas como papel, deixe o código e os testes guardarem a verdade, e entregue sem que as specs se desviem.

Rachis é um pequeno conjunto de **agent skills** (formato padrão `SKILL.md`, instaláveis com `npx skills`) mais um **script Node.js sem dependências**. Juntos, eles dão a times de engenharia um fluxo de desenvolvimento com IA leve e orientado a specs, que funciona em **codebases existentes e de longa duração (brownfield)**, e não só em demos greenfield.

Funciona com qualquer CLI de programação com IA que suporte agent skills: Claude Code, Codex, Gemini CLI, Kiro e outras.

---

## O nome

**Rachis** (`/ˈreɪ.kɪs/`, *RÊI-kis*; em português, "raque") significa tanto a **coluna vertebral** na anatomia quanto o **eixo central de uma pena**.

- **Como a raque de uma pena**, é fina e leve, mas é o eixo que sustenta a carga e mantém toda a estrutura unida. Compare isso com os documentos de especificação tradicionais, que só ficam mais grossos.
- **Como uma coluna vertebral**, é flexível (não fica presa a branches, cresce de forma incremental) e tem nervos: o `git diff` permite que ela perceba quando código e specs saem de sincronia.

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
4. **Menos desvio entre spec e código.** O código e os testes guardam a verdade da implementação. O Markdown encolhe para uma *Living Spec* fina como papel, mantida alinhada por um script determinístico mais uma etapa de julgamento do LLM.

## Como funciona: três camadas de verdade

```text
your-project/
├── specs/                  # PERMANENTE — Living Specs finas como papel, criadas sob demanda
│   ├── index.json          #   gerado pelo script, nunca editado à mão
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
- **Taxonomia rasa, índice gerado.** Existem apenas `specs/domains/` e `specs/flows/`. Cada spec declara globs de `scope` e um `summary` no frontmatter. O `specs/index.json` é gerado, então a IA consegue achar as 1–2 specs certas com baixo custo.
- **Avisos suaves, não gates rígidos.** Quando o código muda mas a spec dele não, o `rachis-sync` lê o diff real e diz se a spec realmente precisa ser atualizada. Ele nunca bloqueia um commit.

## Início rápido

Requisitos: **Node.js 18+** e **git**. Nada mais; o script não tem nenhuma dependência npm.

```bash
# Install all five skills into your project (pick your agent when prompted)
npx skills add nickhuangcyh/rachis

# Or install a single skill — every skill is self-contained
npx skills add nickhuangcyh/rachis --skill rachis-sync
```

Depois, na sua CLI de programação com IA:

```text
> rachis start: adicionar exportação em CSV na página do relatório mensal
```

Não há etapa de init nem configuração. `specs/` e `.ai/wip/` aparecem na primeira vez em que são necessários.

## As cinco skills

| Skill | Papel | Inclui o script? |
| :--- | :--- | :---: |
| **`rachis-grill`** | Interrogador independente de requisitos/design. No máximo 2–3 perguntas críticas por rodada, investiga o código antes de perguntar, expõe contradições e para assim que tudo fica claro. | — |
| **`rachis-start`** | Ponto de entrada único. Avalia o raio de impacto e propõe **Small** (só faz, com testes) ou **Large** (cria um WIP card e roda a análise de requisitos). Você confirma ou muda a decisão. | ✓ |
| **`rachis-next`** | Lista todos os WIP cards em andamento (independente da branch), do mais recente para o mais antigo, e sugere o mais provável: o card trabalhado na branch atual ou, se não houver, o mexido mais recentemente. Carrega só esse card mais as specs relacionadas e o avança uma etapa. Também pode pausar um card. | ✓ |
| **`rachis-sync`** | Regenera o índice, mapeia os arquivos alterados para specs e avalia o desvio a partir do `git diff` real: ou "nenhuma mudança de spec necessária", ou uma proposta de edição mínima. Oferece primeiras specs para módulos valiosos sem cobertura. | ✓ |
| **`rachis-finish`** | Verifica o checklist e os testes, sincroniza as specs apenas com as mudanças desta tarefa (movendo as decisões duradouras do card para a spec), apaga o card e rascunha o resumo do commit/PR. Também pode abandonar uma tarefa. | ✓ |

Tarefas Large passam por cinco etapas, cada uma registrada no seu WIP card:

```text
1-requirements → 2-tech → 3-design → 4-tasks → 5-implement → (rachis-finish)
```

## Fluxos de trabalho típicos

### Small: um hotfix

```text
you    > rachis start: a página de login mostra um erro antigo depois de uma nova tentativa bem-sucedida
agent  > Triage: Small — um único componente em src/auth/, sem mudança de contrato ou invariante. Responda "large" para mudar.
you    > ok
agent  > (corrige o bug, adiciona um teste de regressão, roda os testes)
         Pronto. Quer rodar o rachis-sync para uma checagem rápida de specs?
you    > rachis sync
agent  > auth: correção de bug que restaura o comportamento documentado — nenhuma mudança de spec necessária.
```

Sem WIP card, sem cerimônia.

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
           storage → nenhuma mudança necessária (apenas um helper interno)
         Apagado .ai/wip/add-export-csv.md.
         Commit sugerido: feat(reports): export reports as CSV …
```

### Várias tarefas em uma branch

`.ai/wip/` guarda um arquivo por tarefa, então você pode rodar `rachis next` e escolher qualquer uma delas. Uma branch pode carregar uma feature mais um fix relacionado, e uma tarefa pode sobreviver à branch em que começou. Como os cards são commitados, o handoff é só um `git pull`, e quem revisa o PR consegue ler o contexto de design ao lado do código.

Cada card registra as branches em que foi trabalhado e, a partir da etapa 2, um `scope` de globs de código. `rachis next` usa a lista de branches só para sugerir um padrão (você ainda confirma), e `rachis finish` usa o `scope` para sincronizar as specs apenas com as mudanças desta tarefa, não com todas as mudanças da branch. Estacione um card com "pause `<task>`" ou descarte-o com `rachis finish`. Cards parados há mais de 14 dias são sinalizados.

## Disciplina da Living Spec

Uma Living Spec é **fina como papel de propósito**. As regras, aplicadas pelo `rachis-sync` e pelo `rachis-finish`:

- **80–120 linhas, limite flexível.** Se passar disso, vazou detalhe de implementação ou o domínio deveria ser dividido.
- **Proibido:** nomes de funções/classes/métodos privados internos, algoritmos passo a passo ou fluxo de controle, código colado, schemas completos de banco ou definições de tipos completas. Em vez disso, aponte para arquivos (`src/auth/types.ts`).
- **Somente no presente.** Reescreva no lugar; apague o que não é mais verdade. O histórico fica no git.
- **Invariantes devem ter testes.** Idealmente, cada invariante cita o teste que o protege.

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

Os globs de `scope` são **ancorados na raiz do projeto**: `src/auth/**` casa com arquivos em qualquer profundidade dentro de `src/auth/`, `*.ts` casa só com arquivos da raiz, `**/*.ts` casa em qualquer lugar, `?` casa com um caractere, e uma `/` no final equivale a `/**`.

Títulos de seção, chaves do frontmatter e valores de enum ficam em inglês, porque o script os lê. Todo o resto é escrito no idioma do seu time; as skills respondem no idioma que você usar.

## O script: `rachis-tool.mjs`

As skills o chamam por você, mas você também pode rodá-lo diretamente. Ele precisa de Node 18+, ESM e nenhuma dependência. A saída é sempre JSON no stdout; erros vão para o stderr com código de saída diferente de zero.

```bash
node rachis-tool.mjs index  [--root <dir>]                 # regenerate specs/index.json
node rachis-tool.mjs diff   [--root <dir>] [--base <ref>] [--task <id>]  # map changes → specs
node rachis-tool.mjs status [--root <dir>] [--all-refs]                  # list WIP cards
```

**`diff`** combina as mudanças do working tree, as staged e as untracked, mais `<ref>...HEAD` quando `--base` é informado. Lida com repositórios novos sem commits, renomeações (os dois caminhos contam), nomes de arquivo não ASCII e `--root` apontando para um pacote dentro de um monorepo. Sempre avalia contra um índice novo em memória e reporta `index_stale` se o arquivo em disco estiver desatualizado. Com `--task <id>`, só as mudanças que batem com os globs de `scope` daquele WIP card são mapeadas; o resto é listado em `out_of_task_files`.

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

**`status`** lê o frontmatter de `.ai/wip/*.md` e conta as checkboxes sob `## 4. Task Breakdown`. Os cards são ordenados com os ativos primeiro e depois por `last_activity` (hora do arquivo se o card tiver mudanças não commitadas; senão, a hora do último commit dele). `suggested` é o card ativo na branch atual ou, se não houver, o ativo mais recente. `--all-refs` adiciona `ids_elsewhere`: ids de cards que só existem em outras branches locais ou remotas.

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

**`index`** grava `specs/index.json` ordenado por `id`, sem timestamps, e só o reescreve quando o conteúdo muda. Colegas que o rodam nunca geram diffs ruidosos.

## Trade-offs (por design)

- **Disciplina em vez de imposição.** A detecção de desvio é um aviso suave, não um gate de CI. Manter tudo em sincronia depende de rodar `rachis-sync` / `rachis-finish` antes dos PRs. Um modo opcional de gate em CI pode vir no futuro.
- **Mapeamento por caminho.** O `scope` usa globs de caminho de arquivo, não análise de AST: funciona com qualquer linguagem e não precisa de dependências, mas sozinho não distingue um refactor de uma mudança de comportamento. Esse julgamento fica a cargo do LLM, que lê o `git diff` real no `rachis-sync`.
- **Fino por design.** O Rachis não gera documentação exaustiva. Se você precisa de referências de API completas, gere-as a partir do código.

## Estrutura do repositório e desenvolvimento

```text
rachis/
├── src/rachis-tool.mjs          # fonte única de verdade do script
├── templates/                   # fonte única de verdade dos templates
├── scripts/sync-dist.mjs        # copia o script e os templates para cada skill
├── scripts/check-i18n.mjs       # mantém os READMEs traduzidos estruturalmente em sincronia
├── tests/                       # suítes node:test (repositórios git temporários reais)
├── docs/i18n/                   # READMEs traduzidos
└── skills/rachis-*/             # skills autocontidas (SKILL.md, scripts/, references/)
```

Cada skill precisa funcionar quando instalada sozinha, então o script e os templates são **copiados** para toda skill que precisa deles, em vez de referenciados entre skills. Edite apenas `src/` e `templates/` e depois:

```bash
npm run sync         # copy into skills/*/scripts and skills/*/references
npm test             # full suite, including a byte-for-byte check that every copy matches its source
npm run i18n:check   # translated READMEs match the English structure; warns if one is outdated
```

## Contribuindo

Contribuições são bem-vindas, incluindo novas traduções. Leia o [CONTRIBUTING.md](../../CONTRIBUTING.md) e o nosso [Código de Conduta](../../CODE_OF_CONDUCT.md). Para reportar uma vulnerabilidade, veja o [SECURITY.md](../../SECURITY.md). As notas de versão ficam no [CHANGELOG.md](../../CHANGELOG.md).

## Licença

[MIT](../../LICENSE)

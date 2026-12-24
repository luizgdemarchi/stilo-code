# Revisão editorial 02 — stilo-code

- **Modo:** incremental
- **Commit-base:** `8974ef1` (base do ciclo `2026-12-23-simplificar-pipeline`)
- **Revisado:** `6232068`
- **Objetivo e público:** texto exato para quem instala o plugin (READMEs), para o agente
  que recebe `AGENTS.md` e `modules/`, e para quem consulta os relatórios do ciclo.
- **Revisor:** coordenador, revisão única, sem subagentes.

**Cobertura:** trechos alterados de `README.md`, `README.en.md`, `AGENTS.md` e
`modules/plano.md`; `comparacao.md`, `avaliacao.md` e a prosa de `evidencias.md`.

**Exclusões:** `spec.md` e `plan.md` do ciclo, `.stilo/review-*.md`, testes, manifestos,
blocos de comando e saídas.

**Limitação:** o registro da 0.3.0 recusa mudança no conteúdo distribuído, e os ensaios
nativos usaram exatamente esse conteúdo.

## Resumo

4 achados: 0 crítico, 0 alto, 2 médio, 2 baixo.

## Achados

### 1. Frase sem referente no README
- **Arquivo:** `README.md:29`, `README.en.md:28`
- **Trecho:** "Todas as fases continuam." / "All phases still run."
- **Contexto e efeito:** a frase não diz em relação a quê as fases continuam. A forma
  anterior, "nenhuma fase é pulada", era clara. O parágrafo em português ficou com uma
  quebra de linha no meio.
- **Gravidade:** médio
- **Confiança:** alta
- **Correção mínima:** voltar à frase anterior e manter a informação nova sobre o hook.
- **Estado:** corrigido em `README.md:29` e `README.en.md:28`

### 2. Ganho anunciado sem a ressalva
- **Arquivo:** `docs/ciclos/2026-12-23-simplificar-pipeline/comparacao.md:123`
- **Trecho:** "redução de 36,4% no bloco de fase da trilha curta"
- **Contexto e efeito:** quem para nessa seção leva o número como economia do pedido curto.
  O ensaio nativo, na seção seguinte, mostra que isso não ocorreu em nenhuma sessão.
- **Gravidade:** médio
- **Confiança:** alta
- **Correção mínima:** apontar a ressalva no fim da seção.
- **Estado:** corrigido em `comparacao.md:126`

### 3. Contagem das tentativas no Codex
- **Arquivo:** `docs/ciclos/2026-12-23-simplificar-pipeline/avaliacao.md:108`
- **Trecho:** "As oito tentativas com o Codex CLI 0.179.0"
- **Contexto e efeito:** houve também uma tentativa isolada antes da série e uma repetição
  interrompida depois. O número sugere um inventário completo.
- **Gravidade:** baixo
- **Confiança:** alta
- **Correção mínima:** dizer que nenhuma tentativa chegou à resposta final.
- **Estado:** corrigido em `avaliacao.md:108`

### 4. Sujeito impreciso no núcleo
- **Arquivo:** `AGENTS.md:122`
- **Trecho:** "O `PLAN` injeta `orquestracao.md`, exceto na trilha curta."
- **Contexto e efeito:** quem injeta é o hook, não a fase. O parágrafo da linha 109 já diz
  isso, e a exceção continua clara.
- **Gravidade:** baixo
- **Confiança:** alta
- **Correção mínima:** "No `PLAN`, o hook injeta…"
- **Estado:** descartado. O trecho é conteúdo distribuído: a troca pediria versão nova e
  separaria o texto entregue do que foi validado, por um ganho pequeno de leitura.

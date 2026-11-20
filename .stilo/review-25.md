# Review 25 — stilo-code

Revisado: working tree sobre `6efa72a`, sem commits no ciclo, branch `main`, ciclo
`2026-11-19-integracao-enxame`, trilha completa.
Contra: `docs/ciclos/2026-11-19-integracao-enxame/spec.md` e `plan.md`; sem `design.md`.
Revisor: coordenador, revisão única, sem subagentes. Ambiente informou Opus 5.5; esforço não
confirmado pela ferramenta.

**Snapshot (`git hash-object`):**

| Arquivo | Hash |
|---|---|
| `AGENTS.md` | `767f993` |
| `modules/orquestracao.md` | `906d95a` |
| `scripts/validate-plan.js` | `dc4cf17` |
| `tests/validate-plan.test.js` | `d22b257` |
| `docs/ciclos/2026-11-19-integracao-enxame/spec.md` | `8ced212` |
| `docs/ciclos/2026-11-19-integracao-enxame/plan.md` | `58447f9` |

**Cobertura:** as 4 entradas de código e instrução de `git status --short` (`AGENTS.md`,
`modules/orquestracao.md`, `scripts/validate-plan.js`, `tests/validate-plan.test.js`), o
spec e o plano do ciclo e `.stilo/state.json` (só mudança de fase e ciclo). Além do diff:
os consumidores de `main` e da linha de uso (`package.json` script `validate-plan`,
`modules/plano.md:25`, `tests/estrutura.test.js:195`), e a busca de projeto em
`hooks/stilo-state.js` (`findStateFiles`), da qual os testes de C05 e C06 dependem.

**Exclusões:** a prosa do spec e do plano (fica para o `EDITORIAL_REVIEW`); documentos de
ciclos encerrados; o `enxame` em si.

**Verificações nesta árvore:**

- `npm test`: `ℹ tests 182` · `ℹ pass 182` · `ℹ fail 0` (log em
  `.stilo/logs/review-25-npm-test.log`).
- `git diff --check`: sem saída.
- C07, `node .stilo/logs/c07-compara.js` (script do plano, T02): `igual valido: saída 0 / 0`,
  `igual invalido: saída 1 / 1`, `igual legado: saída 0 / 0`, `igual ausente: saída 2 / 2`;
  saída 0.
- R2.6, outros argumentos tratados como caminho: `--jsonx`, `--` e `--json --jsonx` saem
  com 2, stdout vazio e `Não foi possível ler ...\--jsonx: ENOENT` (ou `...\--`).
- L3, uso sem projeto: `Uso: node scripts/validate-plan.js [arquivo.md] [--json] (nenhum
  projeto válido a partir do diretório atual)`, saída 2.
- Pior caso do contexto injetado (método do teste de C09): núcleo `9592` de 10.000 bytes;
  `PLAN` fase `7836`. Antes do ciclo: `9449` e `7522`.
- `node scripts/verificar-publicacao.js`: `verificar-publicacao: conteúdo distribuído mudou
  sem versão nova (0.2.0)`, saída 1. Esperado: a versão sobe no `DONE` (spec § 6). Não é
  achado do diff.

**Observações fora do formato de achado:**

- O trabalho está em `main`, sem branch de ciclo. Antes de qualquer commit, o `DONE` precisa
  confirmar a branch-base com o usuário.
- O passo final de T05 no plano esperava `git status` sem `.stilo/state.json`. O arquivo é
  versionado desde ciclos anteriores (último commit: `6efa72a`), então a mudança de fase
  aparece. Desvio só na expectativa do plano, já relatado ao usuário no fim do `EXECUTE`.
- O risco de endosso por nome (spec § 7, achado 8 de
  `docs/security/audits/run-1/NEEDS-VALIDATION.md`) passa a valer também para `enxame`. Está
  registrado no spec, sem mitigação neste ciclo; não é achado novo.

## Resumo

1 achado: 0 crítico, 0 alto, 0 médio, 1 baixo.

Sem achado `crítico` nem `alto`: o próximo passo é `EDITORIAL_REVIEW`.

## Achados

### 1. "é lido como arquivo" descreve mal o efeito de um item fora do lugar
- **Arquivo:** `modules/orquestracao.md:25`
- **Gravidade:** baixo
- **O que quebra:** um agente que lê "um item de lista entre `Files:` e `Depends-on:` é lido
  como arquivo" pode concluir que `- Nível: barato` vira uma entrada de arquivo inofensiva.
  Na prática, o validador rejeita o plano com `entrada de Files inválida`.
- **Como corrigir:** trocar o fim da frase por "é lido como entrada de `Files:` e, fora do
  formato `Ação: caminho`, invalida o plano".
- **Evidência:** a asserção de controle do teste C08 (`tests/validate-plan.test.js:288`)
  passa com `foraDoLugar.valid === false` e a mensagem `entrada de Files inválida`; em
  `scripts/validate-plan.js:120-121`, a linha com `-` que não casa `FILE_ENTRY` gera esse
  erro.
- **Confiança:** alta
- **Contraprova verificada:** linha sem `-` entre `Files:` e `Depends-on:` é ignorada
  (`continue` em `scripts/validate-plan.js:123`), mas a frase fala de item de lista, então
  o efeito descrito para itens fica errado. Nenhum outro texto distribuído descreve esse
  caso.
- **Classificação:** confirmado
- **Origem:** introduzido
- **Estado:** corrigido em `modules/orquestracao.md:25-27` (FIX de 2026-11-20): a frase
  diz agora que o item entre `Files:` e `Depends-on:` é lido como entrada de `Files:` e,
  fora do formato do contrato, invalida o plano.

## Critérios do spec

| # | Estado | Evidência |
|---|---|---|
| C01 | atendido | `npm test`: `ℹ pass 182` · `ℹ fail 0` |
| C02 | atendido | `tests/validate-plan.test.js:222`, as duas ordens de argumento, objeto exato |
| C03 | atendido | `tests/validate-plan.test.js:234`: chaves exatas, `waves: []`, `errors` igual às linhas `- ` do modo texto |
| C04 | atendido | mesmo teste: `warnings` igual às linhas `Aviso: `, stderr vazio |
| C05 | atendido | `tests/validate-plan.test.js:258`, `--json` com `cwd` no projeto |
| C06 | atendido | mesmo teste: arquivo ausente, sem projeto, `--json` repetido e dois caminhos saem com 2 e stdout vazio |
| C07 | atendido | `c07-compara.js`: 4 casos `igual` |
| C08 | atendido | `tests/validate-plan.test.js:288`, linhas simples e em lista, mais controle negativo |
| C09 | atendido | testes de pior caso em `tests/context.test.js` verdes; núcleo `9592` bytes |
| C10 | atendido | `C22: package.json sem dependencies` verde |
| L1 | atendido | `AGENTS.md:163-164`: mesmo formato de `ponytail`; cabeçalho da §11 intacto |
| L2 | parcial | diz onde ficam as linhas e que não mudam validade nem ondas; o efeito do item fora do lugar está impreciso (achado 1) |
| L3 | atendido | `scripts/validate-plan.js:317` alimenta as duas mensagens de uso; saída observada acima |

## Plano

T01 a T05 feitos na ordem das ondas, sem desvio de código: o trecho de `main` e o bloco
`if (json)` (`scripts/validate-plan.js:316-352`) correspondem exatamente ao código do
plano, e o bloco de impressão do modo texto não aparece no diff. Nenhum arquivo fora dos
`Files:` das tarefas mudou, exceto `.stilo/state.json` (observação acima).

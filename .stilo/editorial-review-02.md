# Revisão editorial 02 — stilo-code

- **Modo:** incremental
- **Commit-base:** `6efa72a` (base do ciclo `2026-11-19-integracao-enxame`)
- **Revisado:** working tree sobre `6efa72a`, sem commits no ciclo; snapshot com os hashes
  do `review-25` (`AGENTS.md` `767f993`, `modules/orquestracao.md` `906d95a`,
  `scripts/validate-plan.js` `dc4cf17`, `tests/validate-plan.test.js` `d22b257`)
- **Objetivo e público:** prosa clara e exata para o agente que recebe `AGENTS.md` e
  `modules/orquestracao.md` por injeção, e para quem mantém o validador.
- **Revisor:** coordenador, revisão única, sem subagentes.

**Cobertura** (`git diff --name-only 6efa72a` mais arquivos novos, só a prosa):

- `AGENTS.md:163-164`, o item novo da §11;
- `modules/orquestracao.md:23-26`, o parágrafo novo de "Contrato da tarefa";
- `scripts/validate-plan.js`: a única prosa nova é a linha de uso, que é contrato (spec
  R2.7) e fica preservada;
- inconsistência com o que a mudança alterou: `README.md:82` e `README.en.md:82` (lista de
  companions introduzida por "como" / "such as", não exaustiva, consistente sem o item);
  `modules/plano.md:25` (manda rodar `scripts/validate-plan.js <plan.md>`, continua
  correto).

**Exclusões:** histórico (`.stilo/review-25.md`, ciclos encerrados); `spec.md` e `plan.md`
do ciclo ativo, documentos de trabalho que viram histórico no `DONE`; testes, inclusive os
comentários novos de `tests/validate-plan.test.js`, como no `editorial-review-01`;
`.stilo/state.json`.

**Limitações:** o texto do item `enxame` em `AGENTS.md` veio literal do pedido do usuário;
a revisão confere só formato e coerência com os outros companions, sem reescrever a voz.

## Resumo

1 achado: 0 crítico, 0 alto, 0 médio, 1 baixo.

## Achados

### 1. Fato sem consequência e efeito impreciso na última frase do parágrafo novo
- **Arquivo:** `modules/orquestracao.md:25-26`
- **Trecho:** "`Resources:` ocupa uma linha só; já um item de lista entre `Files:` e
  `Depends-on:` é lido como arquivo."
- **Contexto e efeito:** a frase junta dois fatos e não dá a consequência de nenhum. "Ocupa
  uma linha só" não diz que, por isso, um item de lista depois de `Resources:` também é
  linha extra, que é o que o spec R3.1 pede. "É lido como arquivo" sugere uma entrada
  inofensiva, mas o validador rejeita o plano com `entrada de Files inválida`. É o mesmo
  trecho do achado 1 do `review-25`, aqui pelo lado da leitura. O agente que monta o plano
  fica sem a regra prática: onde pode e onde não pode pôr a linha.
- **Gravidade:** baixo
- **Confiança:** alta
- **Correção mínima:** "`Resources:` ocupa uma linha só, então um item de lista depois dela
  também é linha extra. Antes dela, entre `Files:` e `Depends-on:`, um item de lista é lido
  como entrada de `Files:` e, fora do formato do contrato, invalida o plano."
- **Estado:** corrigido em `modules/orquestracao.md:25-27`, com a correção mínima acima,
  no FIX do achado 1 do `review-25` (mesmo trecho, 2026-11-20).

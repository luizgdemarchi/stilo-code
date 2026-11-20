# Review 26 — stilo-code

Revisado: working tree sobre `6efa72a`, sem commits no ciclo, branch `main`, ciclo
`2026-11-19-integracao-enxame`, trilha completa. Rodada depois do `FIX` do `review-25`.
Contra: `docs/ciclos/2026-11-19-integracao-enxame/spec.md` (R3.1, L2) e `plan.md`; sem
`design.md`.
Revisor: coordenador, revisão única, sem subagentes. Ambiente informou Opus 5.5; esforço não
confirmado pela ferramenta.

**Snapshot:** `modules/orquestracao.md` `ad66f59`; os demais arquivos com os hashes do
`review-25`, sem mudança desde então.

**Cobertura:** o diff do `FIX`, `modules/orquestracao.md:25-27`, e os estados dos achados
do `review-25` e do `editorial-review-02`.

**Exclusões:** o resto do diff do ciclo, já coberto pelo `review-25` e sem mudança.

**Verificações nesta árvore:**

- `npm test`: `ℹ tests 182` · `ℹ pass 182` · `ℹ fail 0` (log em
  `.stilo/logs/fix-25-npm-test.log`).
- `git diff --check`: sem saída.
- As duas afirmações da frase corrigida, conferidas com `validatePlan`: item de lista depois
  de `Resources:` é ignorado (teste C08, variante em lista, verde); `- Nível: barato` entre
  `Files:` e `Depends-on:` dá `Linha 9 na tarefa T01: entrada de Files inválida.`

## Resumo

1 achado: 0 crítico, 0 alto, 0 médio, 1 baixo.

O achado 1 do `review-25` está `corrigido`, e a correção confere: a frase diz onde a linha
extra pode ficar e qual é o efeito de um item fora do lugar. Sem achado `crítico` nem
`alto`: o próximo passo é `EDITORIAL_REVIEW`.

## Achados

### 1. "Fora do formato do contrato" não vale para `Read:`
- **Arquivo:** `modules/orquestracao.md:27`
- **Gravidade:** baixo
- **O que quebra:** o contrato (`modules/orquestracao.md:15`) lista só
  `Create|Modify|Delete|Rename`, mas o validador também aceita `Read:`. Um item
  `- Read: b.js` entre `Files:` e `Depends-on:` está fora do formato escrito e não invalida o
  plano, ao contrário do que a frase diz.
- **Como corrigir:** acrescentar `Read` à linha de ações do contrato
  (`- Create|Modify|Delete|Read|Rename: caminho/exato`), que é o que o validador já aceita.
  Fica fora do pedido deste ciclo.
- **Evidência:** `validatePlan` com `Files:` = `Modify: a.js`, `Read: b.js` dá `true`; com
  `Modify: a.js`, `Nível: barato` dá `false` e `entrada de Files inválida`. Regex em
  `scripts/validate-plan.js:7` (`Create|Modify|Delete|Read|Rename`).
- **Confiança:** alta
- **Contraprova verificada:** nenhum outro texto distribuído documenta `Read:`; o plano
  deste ciclo usa `- Read:` em T05 e passa no validador.
- **Classificação:** confirmado
- **Origem:** preexistente (o contrato omite `Read` desde antes do ciclo; a frase nova
  herda a omissão)
- **Estado:** aberto

## Critérios do spec

Sem mudança desde o `review-25`, exceto:

| # | Estado | Evidência |
|---|---|---|
| L2 | atendido | `modules/orquestracao.md:23-27`: onde ficam as linhas, que não mudam validade nem ondas, e o efeito do item fora do lugar; ressalva de `Read:` no achado 1 |

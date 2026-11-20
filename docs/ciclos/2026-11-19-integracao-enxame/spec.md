# Ciclo — integração com o companion `enxame`

Ciclo: `2026-11-19-integracao-enxame`
Base: commit `6efa72a` · `reviewRound` 24 (o primeiro review deste ciclo é `review-25`)
Trilha: completa
Escopo confirmado pelo usuário em 2026-11-19, no `BRAINSTORM`. Spec aprovado em 2026-11-19.

## 1. Problema

A skill `enxame` (orquestração multiagente barata: ondas paralelas, nível de modelo/esforço
e orçamento por subagente) já funciona com a 0.2.0, pelas regras R17 e R18 da spec dela
(`skill agents/enxame/docs/ciclos/2026-11-19-skill-multiagente/spec.md`). Essa convivência
depende de três pontos que o Stilo não declara:

- **O `enxame` não está entre os companions.** O agente não tem como saber, pelo núcleo,
  que pode usá-lo em `PLAN` e `EXECUTE`.
- **As ondas só existem em texto.** O `enxame` lê as linhas `Onda N: ...` de
  `scripts/validate-plan.js`. Qualquer mudança de redação quebra a leitura sem erro visível.
- **A tolerância a linhas extras no contrato da tarefa não está escrita.** O `enxame`
  acrescenta `Nível:`, `Esforço:`, `Orçamento:`, `Risco:` e `Tempo:` a cada tarefa do
  `plan.md`. O validador da 0.2.0 as ignora (conferido no `BRAINSTORM`: plano com e sem
  essas linhas dá as mesmas ondas, `[["T01"],["T02","T03"]]`), mas isso é efeito do
  parser, não regra. Uma mudança futura pode passar a rejeitá-las sem que nada falhe.

## 2. Objetivo

Deixar a integração estável: o `enxame` listado como companion opcional, as ondas
disponíveis num formato de máquina, e a tolerância a linhas extras documentada e fixada por
teste. Para quem não usa o `enxame`, nada muda.

## 3. Não-objetivos

- O Stilo não passa a depender do `enxame`: não o detecta, não o instala, não avisa quando
  ele falta.
- O validador não interpreta nem valida o conteúdo das linhas extras.
- O modo texto do validador não ganha informação nova.

## 4. Requisitos

### R1 — Companion `enxame` no núcleo

- R1.1 A §11 do `AGENTS.md` ganha um item para `enxame`, no formato dos demais, com o
  texto: "ondas paralelas, nível de modelo/esforço e orçamento por subagente em `EXECUTE`;
  enriquece as tarefas do `plan.md` no `PLAN`".
- R1.2 O resto da §11 não muda: companions continuam opcionais, e a ausência deles não
  gera erro, aviso nem pedido de instalação.

### R2 — Saída `--json` do validador

- R2.1 `scripts/validate-plan.js` aceita a opção `--json` antes ou depois do caminho do
  plano. Sem caminho, valida o plano do ciclo ativo, como já faz no modo texto.
- R2.2 Com `--json`, quando o plano foi lido e validado (saída 0 ou 1), stdout contém um
  único objeto JSON com exatamente as chaves:
  - `valid`: booleano;
  - `errors`: lista de textos;
  - `warnings`: lista de textos;
  - `waves`: lista de ondas, cada uma uma lista de IDs de tarefa, na mesma ordem do modo
    texto. Exemplo: `[["T01"], ["T02", "T03"]]`.
  
  stderr fica vazio: avisos e erros vão só no JSON.
- R2.3 `errors` é a lista das linhas que o modo texto imprime depois de `- `, na mesma
  ordem e sem o prefixo. `warnings` é a lista das linhas que ele imprime depois de
  `Aviso: `, também na mesma ordem e sem o prefixo. Cada erro ou aviso ocupa uma linha.
- R2.4 Plano inválido: `valid: false`, `waves: []` e saída 1. O modo texto também não
  mostra ondas de plano inválido.
- R2.5 Erro de uso ou de leitura (saída 2), com ou sem `--json`: a mensagem continua em
  texto no stderr, e stdout fica vazio. Isso inclui os casos sem caminho em que não há
  projeto válido, o ciclo é de trilha curta ou o `plan.md` do ciclo não existe. Nesses
  casos não houve validação, e quem chama confere o código de saída antes de ler stdout.
- R2.6 `--json` repetido ou mais de um caminho é erro de uso (saída 2). Qualquer outro
  argumento, inclusive `--jsonx` ou `--`, continua sendo tratado como caminho, como na
  0.2.0.
- R2.7 Sem `--json`, stdout, stderr e códigos de saída ficam idênticos aos da 0.2.0. A
  única exceção é a linha `Uso:`, que passa a mostrar `[--json]`.
- R2.8 Nenhuma dependência nova.

### R3 — Linhas extras no contrato da tarefa

- R3.1 Em `modules/orquestracao.md`, a seção "Contrato da tarefa" declara que linhas
  depois de `Resources:` são permitidas e que o validador as ignora: elas não mudam a
  validade nem as ondas. `Resources:` ocupa uma linha só, com os recursos separados por
  vírgula, então um item de lista depois dela é linha extra, não recurso. O exemplo citado são as linhas do `enxame`: `Nível:`, `Esforço:`,
  `Orçamento:`, `Risco:` e `Tempo:`.
- R3.2 Um teste do validador fixa esse comportamento: uma tarefa com as cinco linhas
  depois de `Resources:`, tanto como linhas simples quanto como itens de lista (`- `),
  continua válida e tem as mesmas ondas que a tarefa sem elas.

## 5. Critérios de aceite

Todos executáveis. Salvo indicação, são cobertos pelo `npm test`.

| # | Critério | Requisito |
|---|---|---|
| C01 | `npm test` passa | todos |
| C02 | Com um plano válido de três tarefas (T01; T02 e T03 dependentes de T01), `--json` antes do caminho e `--json` depois do caminho saem com 0, stderr vazio, e stdout faz `JSON.parse` em `{"valid": true, "errors": [], "warnings": [], "waves": [["T01"], ["T02", "T03"]]}`, sem chaves a mais | R2.1, R2.2 |
| C03 | Com um plano que depende de tarefa inexistente, `--json` sai com 1, stderr vazio, e o JSON tem `valid: false`, `waves: []` e `errors` igual à lista das linhas que o modo texto imprime depois de `- ` para o mesmo plano | R2.2, R2.3, R2.4 |
| C04 | Com um plano legado (uma tarefa sem `Resources:`), `--json` sai com 0, stderr vazio, e `warnings` é igual à lista das linhas que o modo texto imprime depois de `Aviso: ` para o mesmo plano | R2.2, R2.3 |
| C05 | `--json` sem caminho, num projeto com ciclo ativo, valida o `plan.md` do ciclo e sai com 0 e JSON válido | R2.1 |
| C06 | Saem com 2, stdout vazio e a mensagem em stderr: `--json` com arquivo ausente (`Não foi possível ler`); `--json` sem caminho e sem projeto válido (`Uso:`); `--json --json <plano>` e `--json <plano> <plano>` (`Uso:`) | R2.5, R2.6 |
| C07 | Sem `--json`, para os planos válido, inválido e legado de C02 a C04, stdout, stderr e código de saída são idênticos byte a byte aos do `scripts/validate-plan.js` do commit-base `6efa72a`. Comando de comparação registrado no plano, rodado no `EXECUTE` e no `REVIEW` | R2.7 |
| C08 | `validatePlan` de um plano com as cinco linhas de R3.1 depois de `Resources:` em todas as tarefas, como linhas simples e como itens de lista, dá `valid: true`, `errors: []` e as mesmas ondas do plano sem elas | R3.2 |
| C09 | Para cada fase, o pior caso do contexto injetado continua com no máximo 10.000 caracteres e 10.000 bytes e igual ao contexto completo (testes existentes `<fase> com checkpoint no limite cabe sem compactar (<caractere>)`, em `tests/context.test.js`). Se estourar, o ciclo volta ao usuário antes de mudar o texto de R1.1 | R1.1, R3.1 |
| C10 | O `package.json` não tem `dependencies` (teste existente `C22: package.json sem dependencies`, em `tests/estrutura.test.js`) | R2.8 |

### Verificação por leitura (no `REVIEW`, não automatizada)

- L1 O item `enxame` da §11 segue o formato dos outros companions e não o torna
  obrigatório (R1.1, R1.2).
- L2 O texto de `orquestracao.md` diz onde as linhas extras podem ficar (depois de
  `Resources:`) e que elas não mudam validade nem ondas (R3.1).
- L3 A linha `Uso:` mostra `[--json]` nas duas mensagens de uso do script (R2.7).

## 6. Fora de escopo

- `README.md` e `README.en.md`: a lista de companions deles começa com "como" e não é
  exaustiva.
- Qualquer mudança no `enxame`.
- JSON para os erros de saída 2 (R2.5).
- Detecção do `enxame` pelos hooks.
- A subida de versão. Ela acontece no `DONE`, como manda o encerramento, porque arquivos
  distribuídos mudam. Proposta: 0.3.0, já que `--json` é recurso novo.

## 7. Riscos

- **Folga do núcleo menor.** No pior caso, o núcleo injetado tem 9.449 de 10.000 bytes
  (medido no `BRAINSTORM`). O item novo soma cerca de 150 bytes. C09 falha se estourar.
- **Endosso por nome.** O achado 8 de `docs/security/audits/run-1/NEEDS-VALIDATION.md`
  (`needs_validation`) diz que citar companions pelo nome pode parecer endosso a um
  servidor de mesmo nome fornecido por um projeto não confiável. Esse risco passa a valer
  também para o `enxame`. A linha só nomeia, não concede permissão (§7 do `AGENTS.md`).
  Este ciclo não traz mitigação nova.
- **O `--json` vira contrato.** Depois que o `enxame` passar a consumi-lo, mudar as chaves
  quebra o consumidor. C02 e C03 fixam as quatro chaves.
- **Linha extra fora do lugar.** Um item de lista entre `Files:` e `Depends-on:` continua
  sendo lido como entrada de `Files` e gera erro. Por isso R3.1 diz "depois de
  `Resources:`".

## 8. Teste com leitor

Executado em 2026-11-19, antes da aprovação, por um subagente sem o contexto da conversa.
Ele descreveu corretamente o que será construído, como verificar C01 a C10 e o que fica
fora. Das dúvidas que levantou, estas viraram correção:

- caso sem caminho, sem projeto válido, com trilha curta ou sem `plan.md` (R2.5, C06);
- argumento desconhecido, como `--jsonx` ou `--` (R2.6);
- `errors` e `warnings` comparados como lista completa e ordenada, não por um item só
  (R2.3, C03, C04);
- item de lista logo depois de `Resources:`, que é linha extra e não recurso (R3.1);
- nomes dos testes existentes de C09 e C10, e o que fazer se C09 estourar.

Ficaram sem mudança, cada uma por um motivo:

- C07 depende de um comando que só o plano vai escrever. Isso é intencional: o spec diz
  o quê, e o plano diz o como.
- R2.4 explica o motivo citando a 0.2.0. C07 já cobre o modo texto do plano inválido.
- "stderr vazio" com `--json` na saída 1 não conflita com a 0.2.0, porque R2.7 trata só
  da execução sem `--json`.

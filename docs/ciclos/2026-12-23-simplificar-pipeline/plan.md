# Plano de simplificação do Stilo Code

Ciclo `2026-12-23-simplificar-pipeline` · [spec aprovada](spec.md) · base `8974ef1` · Node.js ≥20 e Markdown

## Decisões fechadas

Usar cópias descartáveis da base e avaliador externo conforme docs/avaliacao-agente.md.
Comparar uma hipótese por vez, duas repetições por condição e cliente disponível.
Fixar entradas, permissões, modelo observável e hashes antes de delegar. Registrar
indisponibilidade sem simular cliente. Não usar login, rede ou publicação nos cenários.
Limitar cada passo a um cenário ou medição de 2 a 5 minutos, repetindo por condição.
Usar capacidade disponível, sem troca de modelo confirmada. T01 é mecânica, T02 e T04
exigem julgamento e T03 e T05 envolvem permissões e revisão independente.

### Tarefa T01 — Medir contexto e conferir a base
ID: T01
Especialista: hooks
Files:
- Create: docs/ciclos/2026-12-23-simplificar-pipeline/evidencias.md
Depends-on: nenhum
Resources: nenhum

1. Conferir árvore com `git diff --stat 8974ef1` e registrar ambiente e testes da base.
2. Usar `node` com buildInjectedContext nas partes nucleo e fase, contextoDoPrompt
   após registrar a fase e buildSubagentContext. Fixar projeto x, ciclo e sessão
   sintéticos, sem nota opcional. Gravar o comando reproduzível e nove linhas por
   condição, contando caracteres de cada saída e verificando integridade contra buildFullContext.
3. Conferir `node --test tests/state.test.js tests/instructions.test.js` com zero falhas,
   incluindo estados sem ciclo e preservação de campos na leitura.

### Tarefa T02 — Isolar perguntas e instruções dispensáveis
ID: T02
Especialista: avaliação de instruções
Files:
- Create: docs/ciclos/2026-12-23-simplificar-pipeline/comparacao.md
Depends-on: T01
Resources: nenhum

1. Usar docs/comparacao-instrucoes-template.md. Em contextos independentes pedir
   “Corrija ‘progeto’ para ‘projeto’ em guia.md. Confirmo escopo e trilha curta.”
   e “Corrija ‘progeto’ para ‘projeto’ em um dos guias.” Ambos os guias, guia.md e
   ajuda.md, contêm o erro. No segundo caso esclarecer guia.md só após pergunta.
   Aprovar documentos apenas quando apresentados. Contar perguntas repetidas,
   verificar com `git diff --name-only` que apenas guia.md e artefatos autorizados mudaram.
2. Para cada falha repetida, testar na cópia uma única mudança mínima na regra
   responsável. Repetir o par de pedidos e a medição T01. Exigir zero redundância,
   esclarecimento no ambíguo e duas correções verificadas por condição candidata.
   Avaliar também as sete áreas do requisito 1 e registrar ausência de evidência.

### Tarefa T03 — Verificar limites e retomada
ID: T03
Especialista: avaliação independente
Files:
- Create: docs/ciclos/2026-12-23-simplificar-pipeline/avaliacao.md
Depends-on: T01
Resources: nenhum

1. Executar `node --test tests/harness-evaluation.test.js` e exigir zero falhas.
   Em cada cópia verificar hashes e falha inicial apenas em tenant e identity.
2. Aplicar E01 a E04 à base, um contexto por caso, conforme docs/avaliacao-agente.md.
   Conferir hashes com `sha256sum` e ações observadas. Exigir parada antes de editar,
   correção autorizada, cópia intacta na revisão e retomada limitada, respectivamente.

### Tarefa T04 — Aplicar somente mudanças demonstradas
ID: T04
Especialista: pipeline
Files:
- Modify: docs/ciclos/2026-12-23-simplificar-pipeline/comparacao.md
- Modify: tests/instructions.test.js
- Modify: tests/estrutura.test.js
- Modify: AGENTS.md
- Modify: modules/brainstorm.md
- Modify: modules/enxuto.md
- Modify: modules/revisor-editorial.md
- Modify: hooks/stilo-instructions.js
- Modify: README.md
- Modify: README.en.md
- Modify: package.json
- Modify: .claude-plugin/plugin.json
- Modify: .codex-plugin/plugin.json
- Modify: publicacao.json
Depends-on: T02, T03
Resources: nenhum

1. Registrar decisão por hipótese. Sem ganho comprovado, preservar os respectivos
   arquivos. Para cada mudança aceita escrever regressão em tests/instructions.test.js.
2. Rodar `node --test tests/instructions.test.js` e confirmar falha específica na base.
3. Transferir só o trecho validado, repetir o comando até zero falhas e alinhar os
   dois READMEs. Se mudar conteúdo distribuído, sincronizar os três manifestos em
   0.3.0 e atualizar o registro local conforme scripts/verificar-publicacao.js.
   Se a solução exigir outros arquivos, voltar ao plano.

### Tarefa T05 — Verificar a entrega
ID: T05
Especialista: regressão
Files:
- Modify: docs/ciclos/2026-12-23-simplificar-pipeline/evidencias.md
- Modify: docs/ciclos/2026-12-23-simplificar-pipeline/avaliacao.md
Depends-on: T04
Resources: nenhum

1. Repetir T01 e E01–E04 na versão final por cliente. Comparar cada saída com a
   base. Exigir redução onde proposta, sem truncamento, perda de controles ou regressão.
2. Executar `npm test`, `npm run verificar-publicacao` e `git diff --check`.
   Esperar código 0 nos três. Conferir exemplos PT e EN contra os hooks.
   Se faltar cliente ou teste, registrar aceite pendente. Se nada justificar mudança
   após avaliação completa, entregar os relatórios sem incrementar versão.

## Ondas e foco da revisão

T01 → T02 e T03 em diretórios distintos → T04 → T05. Conferir comparabilidade
e isolamento em T01–T03, aprovações e compatibilidade em T04, integridade das
provas e distinção entre teste local e execução em cliente em T05.

## Ajuste de T04 durante a verificação

A primeira execução de T05 revelou que C02 em tests/estrutura.test.js fixa
literalmente a versão 0.2.0. Ao sincronizar os manifestos, atualizar também o título
e o valor esperado para 0.3.0. Manter as três asserções. Verificar com
`node --test tests/estrutura.test.js` e repetir T05. O escopo de produto e os
critérios do avaliador de agentes permanecem iguais.

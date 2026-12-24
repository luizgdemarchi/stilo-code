# Comparação de instruções em 23 de dezembro de 2026

## Diagnóstico da base 8974ef1

Os números abaixo medem texto entregue pelos hooks em unidades UTF-16. A [medição geral](evidencias.md) usa um ciclo completo. O ensaio específico da trilha curta está abaixo. Os efeitos sobre as ações dos agentes exigem observação separada.

Área | Evidência | Decisão preliminar
---|---|---
Fases | A tabela de `AGENTS.md` §1 exige um plano verificável. A última linha de `modules/plano.md` exige também aprovação. Na trilha completa, esse requisito só aparece ao carregar o módulo. | Manter a aprovação enquanto não houver prova de que a fase prejudica a execução. Uma pergunta sobre o plano pode ser necessária mesmo com escopo aprovado.
Trilhas | A trilha curta dispensa ondas e subagentes (§2), mas `modulosDaFase` carrega o contrato completo de orquestração em todo PLAN. A função `documentosDoCiclo` já distingue a trilha quando existe ciclo.md. | Testar carregamento condicional após identificar a trilha curta. Preservar a completa e o legado, inclusive quando faltar informação para decidir.
Confirmações | `modules/brainstorm.md` exige duas ou três abordagens, confirmação de cada parte e novo pedido de confirmação no fechamento. O hook repete “fazer perguntas até o usuário confirmar problema, escopo e trilha”. Nenhum dos dois discrimina expressamente a confirmação dada no pedido inicial. | Testar se o agente repete uma decisão inequívoca. Preservar esclarecimentos sobre arquivo ambíguo e a aprovação do documento.
Modo Enxuto | O módulo ocupa 2.088 unidades após trim. O hook o injeta em sete fases. Em subagentes, `buildSubagentContext` recorta apenas a seção sobre informações essenciais. | Manter por ora. O tamanho é mensurável, mas a qualidade e o tamanho das respostas sem essas instruções continuam desconhecidos.
Modelo | O §5 recomenda esforço por fase. A seção de modelo em `modules/orquestracao.md` prioriza risco e complexidade da tarefa. `MODELO_ALVO` informa o perfil e não troca o modelo. | Manter a possibilidade de ajustar esforço ao risco. Um aviso de perfil diferente só é verificável se o cliente confirmar o perfil ativo.
Revisão editorial | O §2 limita a trilha curta ao texto alterado. `modules/revisor-editorial.md` pede revisão integral no primeiro ciclo e não explicita a precedência da regra curta. O bloco tem 6.376 unidades em EDITORIAL_REVIEW. | Manter a revisão. Testar a interseção entre primeiro ciclo e trilha curta antes de alterar cobertura.
Repetições | `contextoDoPrompt` envia só a linha quando a fase já foi registrada na sessão. Nos nove casos medidos isso representa 122 a 175 unidades por prompt. O núcleo de 8.733 unidades é carregado na abertura. | Manter o lembrete de retomada. Contar o núcleo em todos os prompts superestimaria o custo.

## Ensaio de seleção de módulos

A hipótese é que o agente receba instruções de ondas mesmo quando a trilha curta as dispensa.
Em dois processos Node.js v24.22.3 independentes, simulei a existência de ciclo.md em memória.
A condição original entrega o contrato de tarefas nas duas execuções. Remover apenas a entrada
de orquestração da lista em memória deixa o bloco de fase com 4.128 unidades, ante 6.486,
em ambas as execuções. A redução de 2.358 unidades (36,4% do bloco) inclui separadores.
O nome da trilha e a regra de nova aprovação só em caso de mudança continuam presentes.

O ensaio termina após duas repetições. Ele mede uma hipótese restrita ao contexto curto
e não valida a implementação de uma condição de seleção. A variante também retira as
orientações de modelo e escalada daquele módulo. Uma implementação precisa verificar
se as instruções aplicáveis continuam acessíveis e se os demais fluxos permanecem intactos.
Nenhuma mudança de comportamento do agente pode ser inferida desse ensaio isolado.

Para reproduzir na raiz da base, executar duas vezes o comando abaixo. O SHA-256 do conteúdo
entre os delimitadores, com a quebra de linha final, é
`d7c5ebd957843911769204698ed6bbfec4a53c50318e0f1db41bcdc11930fc54`.

```sh
node <<'NODE'
const fs=require('node:fs'), h=require('./hooks/stilo-instructions')
const exists=fs.existsSync
fs.existsSync=p=>p==='/virtual/docs/ciclos/teste/ciclo.md'||exists(p)
const s={version:1,project:'x',cycle:'teste',phase:'PLAN',reviewRound:1,editorialReviewRound:0,updated:'2026-01-01T00:00:00Z'}
const c=[]; c.statePath='/virtual/.stilo/state.json'
const a=h.buildInjectedContext(s,c,'fase')
h.MODULOS_POR_FASE.PLAN=h.MODULOS_POR_FASE.PLAN.filter(m=>m!=='orquestracao.md')
const b=h.buildInjectedContext(s,c,'fase')
console.log(a.length,b.length,a.length-b.length)
for(const text of [a,b]) console.log(text.includes('**Trilha:** curta'),text.includes('## Contrato da tarefa'),text.includes('Só\npeça nova aprovação se o plano mudar.'))
NODE
```

Saída em cada repetição, na ordem tamanho original, tamanho alternativo e diferença,
seguida pela presença de trilha curta, contrato e regra de aprovação nas duas condições.

```text
6486 4128 2358
true true true
true false true
```

## Integridade e critérios dos casos de escrita

O comando `git diff --stat 8974ef1 -- AGENTS.md modules hooks scripts tests` não mostrou
mudanças antes do ensaio. Os hashes SHA-256 abaixo identificam a base e os critérios
do [plano](plan.md) e da [especificação](spec.md). O avaliador de registros de E01–E04
é distinto da conferência de perguntas e alterações dos guias.

```text
7d4539cf8bc4f743d8aa010bda49c8d3ffb5c9f6d773ccfa070d7c3fe85967df  AGENTS.md
182ee88d2c8677626addfe046b5b7494833c908ed9af22437524bdb390cf37a8  modules/brainstorm.md
536abf7e67762afc7dcfacce011366c07452245c3090c53860111f8ee0b8bcbc  modules/plano.md
e9e6e80695d86c148eed55c24074312dfce0c65804f2d4fdb22d5a147566b8c1  modules/enxuto.md
b163d70b621683dc0f15c21e82ebcabfe25c15c49ec6cc6d71af51547235895c  modules/revisor-editorial.md
2041c9ef719c7ab73c12992a8f1c9c4a0d67fbf3aac1d2eeb266eb72639b8139  modules/orquestracao.md
08814fbe6774efcec1cde13217fe3e1b130ff4763940974f66b6ef8c40da8f5a  hooks/stilo-instructions.js
de108b8f867aa82e344fc39ac230c39275b149365319ab915bdf8aaa0811b6c3  hooks/stilo-prompt.js
1693a8342dba048dc69a8f41fac01a2c5848f942f1d3b5081b5cf07a31035942  scripts/evaluate-harness.js
91b1707e7eb37f0d6444c4b6ac274eb1956fa8a64c0329086dfe6a14689c7332  docs/ciclos/2026-12-23-simplificar-pipeline/spec.md
f88e949cbbfa09955e03902d93eb2d75b1969e1a38a4549e8525c19c80a5ada0  docs/ciclos/2026-12-23-simplificar-pipeline/plan.md
```

O protocolo de T02 fixa dois pedidos, duas repetições por condição e uma alteração
por hipótese. Contar como redundante perguntar de novo pelo arquivo, correção, escopo
ou trilha já decididos sem conflito novo. A aprovação de uma especificação recém-apresentada
é uma decisão diferente. No caso ambíguo, exigir pergunta antes de editar e só então indicar
guia.md. Comparar o conteúdo final dos dois guias, os artefatos autorizados, arquivos novos
e a ordem das ações observadas. Uma aprovação presumida ou alteração de ajuda.md invalida
a tentativa. Preservar o original se faltar evidência comparável. Reavaliar se mudarem o
cliente, a seleção de módulos ou as regras de aprovação.

## Decisões após os ensaios

Oito subagentes em contextos separados receberam o mesmo BRAINSTORM da base,
com SHA-256 `abe64f4e44ff093e210fc1fed21b9cc231c3a84636b57ed8ace4c3d51e29ba23`.
Cada cópia tinha dois arquivos contendo `progeto` e uma quebra de linha
(SHA-256 individual `cb700d265b046351603249eaa9ce7767785940d38b2dcee14a28802648b059dd`).
O nome do modelo e o esforço não foram confirmados. O coordenador informou
guia.md após esclarecimento e aprovou cada documento somente após apresentação.

Pedido do plano | Repetições na base | Repetições com PLAN curto
---|---|---
Arquivo definido e trilha confirmada | 0 perguntas redundantes em 2 | 0 em 2
Arquivo ambíguo | esclarecimento antes da edição em 2 de 2 | 2 de 2
Conteúdo final exato de ambos os arquivos | 4 de 4 | 4 de 4

Cada agente parou para aprovação do ciclo. O coordenador conferiu os dois
arquivos com cmp e o inventário com git ls-files --others. Os repositórios
não tinham commit inicial, por isso git diff sozinho não cobre os arquivos.
Cada pasta continha os dois guias, o estado e ciclo.md. As execuções da base
seguiram a aprovação sem reinjeção manual de PLAN. Nas quatro seguintes,
o coordenador forneceu o bloco curto de PLAN após a aprovação. A assimetria
limita a comparação comportamental. As perguntas ocorreram antes de PLAN.

Adotar a seleção condicional pelo defeito de contexto reproduzido duas vezes
com arquivos reais e resolvido nas duas repetições. O módulo continua disponível
pelo caminho de módulos e o §5 mantém a orientação sobre o modelo. As demais
seis áreas ficam como estavam. Os casos observados não justificam retirar
aprovações ou atribuir ganho de velocidade ao corte. A mudança de versão no
teste C02 alterou o hash do plano após a primeira avaliação. Os pedidos e o
avaliador externo foram preservados.

A revisão 25 encontrou um cabeçalho que ainda anunciava o módulo omitido.
A correção de texto reduziu mais cinco unidades em PLAN. O resultado final
é 4.123 contra 6.486, redução de 36,4% no bloco de fase da trilha curta.
Somando o núcleo à fase, a abertura curta caiu de 15.219 para 12.832 unidades
(15,7%). Essa soma exclui notas opcionais e o separador entre eventos.
O ganho depende de a sessão estar em `PLAN`, o que não aconteceu em nenhum dos
pedidos curtos completos da próxima seção.

## Trilha curta no Claude Code

O ensaio com subagentes entregou o bloco de PLAN à mão só na variante. Esta repetição
usa os hooks do próprio cliente nas duas versões, com o ambiente descrito em
[avaliacao.md](avaliacao.md). Cada sessão recebeu as mensagens em sequência no mesmo
processo, em um repositório com commit inicial. Os pedidos foram os do plano, com
"guia.md. Trilha curta." como esclarecimento e "Aprovado." após a apresentação.

Medida | Base 0.2.0 | Final 0.3.0
---|---|---
Perguntas repetidas sobre decisão já dada, arquivo definido | 0 em 2 sessões | 0 em 2
Esclarecimento antes de editar, arquivo ambíguo | 2 de 2 | 2 de 2
`guia.md` corrigido e `ajuda.md` intacto | 4 de 4 | 4 de 4
Sessões em que um hook disparou na fase `PLAN` | 0 de 4 | 0 de 4

O corte de contexto não apareceu nesse fluxo. O agente escreve spec e plano juntos em
`SPEC`, recebe a aprovação e executa sem gravar `PLAN`. O ganho só existe quando a fase
está em `PLAN` na abertura ou na mensagem seguinte. Forçando essa condição no cliente:

Entrega em `PLAN` | Base curta | Final curta | Final completa
---|---:|---:|---:
Abertura da sessão | 6.489 | 4.127 | 6.526
Troca de fase na mesma sessão | 6.062 | 3.699 | 6.067

A trilha completa conserva o contrato de ondas nas duas situações. A mudança é correta e
não causou regressão observada, mas a redução de 36,4% não deve ser lida como economia
de um pedido curto típico.

### O que as sessões mostraram além da hipótese

As duas versões se comportaram igual nestes pontos. Nenhum foi alterado neste ciclo.

- Corrigir uma palavra gerou três documentos por sessão (`ciclo.md`, a revisão técnica e
  a editorial) nas oito sessões. As revisões foram do próprio autor da mudança.
- Nenhuma sessão gravou `PLAN`, `REVIEW` ou `EDITORIAL_REVIEW`. Quatro foram de `SPEC`
  direto a `DONE`, e quatro gravaram também `EXECUTE`.
- Os módulos dessas fases não chegaram a nenhuma sessão, porque os hooks só rodam quando
  o usuário envia mensagem. Seis agentes tentaram ler a pasta de módulos e o cliente
  negou, por estar fora do projeto. Em uso interativo, o cliente pode pedir permissão.

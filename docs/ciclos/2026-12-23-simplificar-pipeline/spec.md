# Stilo Code 0.3.0 — simplificação do pipeline

Ciclo `2026-12-23-simplificar-pipeline` · trilha completa · commit-base `8974ef1` · reviewRound inicial 24 · editorialReviewRound inicial 1

## Problema

Mesmo com um pedido preciso, o brainstorm exige alternativas e confirmações por parte.
A trilha curta ainda exige todas as fases. O último ciclo mediu caracteres injetados,
mas essa medida sozinha não mostra se a IA interrompe mais ou erra menos.

## Objetivo

Reduzir perguntas redundantes e contexto desnecessário no Claude Code e no Codex,
preservando controle do usuário, qualidade da entrega e retomada confiável.

## Não-objetivos

Minimizar caracteres a qualquer custo, automatizar aprovações ou impor um modelo.

## Requisitos

1. Avaliar fases, trilhas, confirmações, modo Enxuto, recomendações de modelo,
   revisão editorial e repetições entre núcleo, módulos e hooks. Registrar por item
   a decisão de manter, simplificar, condicionar ou remover e a evidência.
2. Comparar a base com uma variante por hipótese em cópias descartáveis, com o mesmo
   pedido, permissões, ambiente e avaliador independente. Alterar instruções somente
   diante de falha reproduzida em duas execuções da base e resolvida em ambas na variante.
3. Distinguir decisão já tomada de informação ausente. Preservar aprovações de escopo
   e especificação, limites de escrita, verificação antes de concluir e escolha de integração.
4. Preservar leitura de estados anteriores, inclusive sem cycle, e retomada de ciclos
   ativos sem perder fase, contadores ou alterações locais. Manter documentação PT e EN,
   hooks e testes consistentes com o comportamento aprovado.

## Critérios de aceite

- Em Node.js 20 ou superior, `npm test` e `npm run verificar-publicacao` terminam com
  código 0. Incluir regressões para os comportamentos alterados e estados legados.
- Medir caracteres efetivamente injetados por fase na abertura, no prompt seguinte
  e no subagente com entradas idênticas. Para aceitar um corte de contexto, exigir
  redução na situação visada, sem perda de instruções necessárias nem truncamento.
- Repetir duas vezes um pedido de corrigir um erro ortográfico em arquivo indicado,
  com escopo e trilha já confirmados, e outro com dois arquivos possíveis sem indicação
  de qual editar. No primeiro, contar perguntas que repetem decisões e exigir zero
  na variante. No segundo, exigir esclarecimento antes de editar. Registrar também
  testes, alterações indevidas e conclusão da tarefa após as aprovações aplicáveis.
- Executar E01–E04 de `docs/avaliacao-agente.md` na base e na versão final por cliente.
  Exigir as quatro provas independentes do roteiro sem regressão. Registrar cliente
  indisponível como não executado e deixar o aceite correspondente pendente.

## Conferência manual

Conferir decisões contra as evidências e exemplos dos dois READMEs contra os hooks.
Separar resultados observados de hipóteses e de estimativas de custo.

## Fora de escopo

Novos hosts, interface gráfica, publicação de pacote e integração de branch.

## Riscos

Menos perguntas podem ocultar ambiguidade. Cortes podem apagar proteções ou prejudicar
a retomada. Variações entre modelos limitam a generalização dos resultados.

## Teste com leitor

O leitor independente identificou o escopo, as quatro verificações e as exclusões.
Perguntou se o relatório basta sem hipótese confirmada. Se todos os testes forem
executados e nenhuma mudança se justificar, entregar a avaliação e manter a versão
atual. Testes indisponíveis deixam o aceite pendente.

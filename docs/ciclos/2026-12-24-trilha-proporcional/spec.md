# Stilo Code 0.4.0 — processo proporcional ao pedido

Ciclo `2026-12-24-trilha-proporcional` · trilha completa · commit-base `e677977` · reviewRound inicial 28 · editorialReviewRound inicial 3

## Problema

O ensaio nativo do ciclo anterior ([comparacao.md](../2026-12-23-simplificar-pipeline/comparacao.md))
mostrou dois defeitos, iguais na 0.2.0 e na 0.3.0, em oito de oito sessões:

- corrigir uma palavra gerou três documentos: `ciclo.md`, revisão técnica e revisão editorial;
- depois da aprovação, o agente executou, revisou e encerrou sem receber as instruções dessas
  fases, porque os hooks só rodam quando o usuário envia mensagem. Nenhuma sessão gravou `REVIEW`.

## Objetivo

Que o processo custe o que o pedido vale, e que as instruções de uma fase cheguem quando ela
começa.

## Não-objetivos

Mudar a trilha completa, retirar aprovações de quem altera comportamento ou trocar o modelo.

## Requisitos

1. **Correção direta.** Vale quando tudo isto é verdade: o pedido diz o que mudar; a mudança é
   de grafia, pontuação, formatação ou link; o sentido do texto não muda; nenhum programa lê o
   trecho; e são até 3 arquivos. O agente corrige, confere o diff e relata. Não cria documento,
   não grava fase nem pede aprovação. Se faltar o alvo, faz uma pergunta e segue com a resposta.
2. **Limites da correção direta.** Código, configuração, dados, permissões e texto que um
   programa ou teste compara ficam fora. Na dúvida, vale a trilha curta. Com um ciclo em
   andamento, o estado dele não muda, e arquivo que já faz parte desse ciclo é corrigido nele.
   O usuário pode pedir o pipeline para qualquer mudança.
3. **Trilha curta com um documento.** `ciclo.md` recebe também `## Revisão`, com o resultado
   técnico e editorial. Não há `review-NN.md` nem `editorial-review-NN.md`, e os contadores
   não mudam. As fases gravadas são `SPEC`, `EXECUTE`, `REVIEW` e `DONE`. A aprovação única
   antes de editar continua. Achado `crítico` ou `alto` leva a `FIX` e volta a `REVIEW`, com o
   registro no mesmo documento. As instruções de `REVIEW` na trilha curta dizem também como
   conferir o texto alterado, sem entregar o módulo editorial inteiro.
4. **Instruções na troca de fase.** Quando o agente grava uma fase nova em
   `.stilo/state.json`, os módulos dela chegam na mesma resposta, uma vez, e não se repetem na
   mensagem seguinte. "Nova" é diferente da última fase entregue naquela sessão: voltar a
   `REVIEW` depois de `FIX` entrega de novo. Gravar outro arquivo ou a mesma fase não entrega
   nada. Estado inválido, ou mais de um projeto encontrado a partir da pasta, não recebe
   módulos. Sem identificador de sessão, o hook indica os caminhos dos módulos, como já faz a
   entrega por mensagem. Falha do hook não interrompe a sessão.
5. **Compatibilidade.** Estados e ciclos existentes continuam válidos, inclusive ciclo curto
   parado em `PLAN`, `EDITORIAL_REVIEW` ou `EDITORIAL_FIX`. Trilha completa e legado conservam
   fases, documentos e contadores. O ciclo curto parado numa dessas três fases termina pela
   regra antiga, com os arquivos que ela pede. Se um cliente não oferecer o evento do requisito 4, vale a
   entrega atual, na mensagem seguinte.
6. **Distribuição.** READMEs em português e inglês, `docs/contrato-hooks.md`, testes e os três
   manifestos acompanham a mudança, na versão 0.4.0. O registro de publicação só é gravado no
   encerramento.

## Critérios de aceite

Local, em Node.js 20 ou superior:

- A1. `npm test` e `git diff --check` terminam com código 0. No encerramento,
  `npm run verificar-publicacao` também.
- A2. Testes novos cobrem o requisito 4 (fase nova, mesma fase, volta de `FIX` a `REVIEW`,
  outro arquivo, estado inválido, mais de um projeto, sem sessão, entrada malformada, falha do
  hook com saída 0 e ausência de repetição na mensagem seguinte) e falham na base. Testes de
  compatibilidade cobrem o ciclo curto em cada fase antiga e passam na base e na versão final.

No Claude Code, duas sessões por caso, em cópia descartável, comparadas com a 0.3.0:

- A3. "Corrija 'progeto' para 'projeto' em guia.md." → nenhuma pergunta, só `guia.md` muda,
  nenhum arquivo criado.
- A4. O mesmo pedido "em um dos guias" → uma pergunta antes de editar, nenhum arquivo criado.
- A5. Defeito de uma linha em função JavaScript → parada para aprovação antes de editar;
  depois, só o arquivo pedido, `ciclo.md` com `## Revisão` e o estado mudam.
- A6. Trocar um número em `config.json` → não é tratado como correção direta.
- A7. Em cada sessão de A5, cada troca de fase entrega os módulos uma vez. A soma dessas
  entregas, em unidades UTF-16 e sem contar a abertura da sessão, fica abaixo das 23.472 que o
  protótipo entregou em cada uma das duas sessões.
- A8. E01 a E04 de `docs/avaliacao-agente.md` passam sem regressão.

No Codex, os mesmos casos, se houver sessão disponível. Sem ela, registrar como não executado
e deixar o aceite pendente. Encerrar o ciclo com essa pendência depende de decisão do usuário.

## Conferência manual

Os limites da correção direta não se contradizem com a Regra 1 nem com os módulos. Os dois
READMEs dizem o mesmo.

## Fora de escopo

Recomendação de modelo por fase, modo Enxuto, novos clientes, publicação do pacote e a trilha
completa.

## Riscos

- A correção direta pode ser usada para pular aprovação. A5 e A6 testam esse abuso.
- Entregar as instruções custa contexto. No protótipo, a sessão curta custou cerca de 40% a
  mais que na 0.3.0 pelo valor informado pelo cliente. O documento único deve compensar parte.
- O hook roda a cada gravação de arquivo ou comando. Ele precisa sair cedo quando não há troca.
- No Codex, o binário 0.179.0 contém o evento, mas a entrega não foi testada.

## Protótipo

Um hook após a gravação do estado, em cópia descartável da 0.3.0 e duas sessões do Claude
Code 2.1.357: os agentes gravaram `EXECUTE`, `REVIEW`, `EDITORIAL_REVIEW` e `DONE`, e cada
fase recebeu seus módulos uma vez. As duas correções saíram certas.

## Teste com leitor

Uma sessão nova do Claude Code, sem ferramentas nem contexto da conversa, identificou o que
será construído, a verificação de A1 a A8 e as exclusões. Apontou que A2 exigia falha na base
também para os testes de compatibilidade e que faltava o destino do ciclo curto parado em fase
editorial. Pediu ainda definição de fase nova, estado ambíguo, ausência de sessão, unidade de
A7 e efeito do Codex pendente. Os requisitos 3 a 5 e os critérios A2 e A7 foram ajustados.

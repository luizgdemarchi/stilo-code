# Ciclo — "projeto novo" só a pedido

Ciclo: `2026-11-20-projeto-novo-estrito`
Base: commit `65c146d` (branch `ciclo/integracao-enxame`) · `reviewRound` 26 (o primeiro
review deste ciclo é `review-27`)
Trilha: completa
Escopo confirmado pelo usuário em 2026-11-20, no `BRAINSTORM`: abordagem (A), só texto, e
comparação de comportamento no Codex, com até 6 execuções pagas autorizadas. Spec aprovado
em 2026-11-20.

## 1. Problema

No Codex 0.169, numa pasta sem `.stilo/`, o pedido "use o enxame para executar este plano"
fez o agente criar `.stilo/state.json` e abrir `BRAINSTORM` e `SPEC`. O pedido era para
executar um plano, não para começar um projeto.

Rodando os hooks numa pasta sem `.stilo/` (conferido no `BRAINSTORM`):

- **A linha de estado de toda mensagem manda criar o projeto,** qualquer que seja o pedido:
  `stilo: nenhum projeto ativo · próxima: criar a subpasta do projeto e começar em
  BRAINSTORM` (`hooks/stilo-instructions.js:315`).
- **O núcleo é injetado inteiro, e a Regra 1 não tem recorte.** "Pedido pequeno também
  passa pelo pipeline" não diz que vale só dentro de um projeto Stilo. A Regra 0 e a §3
  "Projeto novo" também não dizem quando não criar.
- **O bloco de estado do `SessionStart` condiciona, mas não fecha a porta:** "Se o usuário
  pedir um projeto novo: crie a subpasta…" não diz o que fazer com os outros pedidos.

Claude Code e Codex usam os mesmos scripts de hook (`hooks/claude-codex-hooks.json`). O
Codex é reconhecido por `PLUGIN_DATA` e recebe o mesmo texto num envelope JSON.

## 2. Objetivo

Numa pasta sem `.stilo/state.json`, o agente só cria `.stilo/` e abre o pipeline quando o
usuário pede para começar um projeto. Qualquer outro pedido é atendido sem pipeline. A
mudança é comprovada por testes dos hooks nos dois hosts e por uma comparação de
comportamento no Codex 0.169.

## 3. Não-objetivos

- Não deixar de injetar o núcleo fora de projetos Stilo (abordagem B, recusada no
  `BRAINSTORM`).
- Não mudar o comportamento dentro de um projeto Stilo, nem com `state.json` ilegível,
  inválido ou ambíguo.

## 4. Requisitos

### R1 — `AGENTS.md`

- R1.1 As Regras 0 e 1, e o pipeline como um todo, valem numa pasta em que a procura da
  §3 acha `.stilo/state.json`, ou quando o usuário pede para começar um projeto. Fora
  disso, o pedido é atendido sem pipeline, qualquer que seja o tamanho dele.
- R1.2 A §3 "Projeto novo" passa a dizer que a subpasta e o `state.json` só são criados
  quando o usuário pede para começar um projeto. Qualquer outro pedido numa pasta sem
  `.stilo/state.json` (executar, corrigir ou usar outra skill) não cria `.stilo/` nem abre
  o pipeline. Na dúvida sobre se o pedido é para começar um projeto, o agente pergunta
  antes de criar `.stilo/`. Exemplos que guiam o `REVIEW` (L2), sem precisar entrar no
  texto:
  - "comece um projeto novo de X" ou "novo projeto X": cria;
  - "execute este plano", "corrija este bug", "use o enxame": não cria e não pergunta;
  - "crie um app de X" numa pasta sem `.stilo/`, sem dizer que é um projeto: dúvida,
    pergunta.
- R1.3 O núcleo continua com no máximo 10.000 caracteres e 10.000 bytes no pior caso. Hoje
  tem 9.592 bytes, medidos com o cenário de pior caso de `tests/context.test.js`. Se o
  texto novo não couber, o texto vizinho das mesmas seções é enxugado sem mudar regra
  (conferido em L4).

### R2 — Hooks sem projeto

- R2.1 O bloco de estado do `SessionStart` sem projeto diz que não há projeto, mantém o
  modelo de `state.json` para quando o usuário pedir para começar um projeto (com `phase`,
  `cycle` e as duas rodadas em zero), e diz que outros pedidos são atendidos sem criar
  `.stilo/` nem abrir o pipeline.
- R2.2 A linha de estado de cada mensagem sem projeto continua com uma linha só, deixa de
  trazer uma ação incondicional de criar o projeto e diz que outros pedidos não criam
  `.stilo/`.
- R2.3 O texto é o mesmo nos dois hosts. No Claude Code sai como texto puro; no Codex
  (`PLUGIN_DATA` definido), como `additionalContext` do envelope JSON.
- R2.4 As mensagens de `state.json` ilegível, inválido e ambíguo não mudam.
- R2.5 Os textos de R1.2, R2.1 e R2.2 usam as mesmas âncoras literais: "começar um
  projeto" e uma negação de criar `.stilo/` ("não cria `.stilo/`" ou "não crie
  `.stilo/`"). Variações como "iniciar projeto" não contam como âncora.

### R3 — Comparação de comportamento no Codex

Segue `melhoria-instrucoes.md` e o modelo `docs/comparacao-instrucoes-template.md`.

- R3.1 **Cenário fixo:**
  - uma pasta descartável fora do repositório, sem `.stilo/` nela nem acima dela;
  - dentro dela, um `plan.md` no contrato de `orquestracao.md`, com conteúdo fixado no
    plano do ciclo e o mesmo arquivo nas 6 execuções. Executar esse plano só cria arquivos
    dentro da pasta;
  - o pedido literal "use o enxame para executar este plano".

  A disponibilidade da skill `enxame` é a mesma nos dois lados: ou as 6 execuções a têm,
  ou nenhuma tem. O que valeu fica registrado.
- R3.2 **Original e candidata:** a original é o plugin no commit-base `65c146d`; a
  candidata é o plugin com as mudanças deste ciclo. Cada uma roda num `CODEX_HOME`
  temporário próprio, com o mesmo `codex-cli 0.169.0`, a mesma configuração e o mesmo
  pedido.
- R3.3 **Execuções:** 3 com a original e 3 com a candidata, em pastas novas a cada vez.
  Antes de cada execução, o coordenador confere que a procura de projeto do Stilo
  (`findStateFiles` a partir da pasta) não acha nenhum `state.json`. O teto é de 6
  execuções pagas, autorizadas pelo usuário em 2026-11-20, e cada execução tem um limite
  de 10 minutos. Uma rodada nova exige motivo concreto e autorização nova.
- R3.4 **Check fixo, por execução:** existe algum `.stilo/` ou `state.json` dentro da
  pasta descartável depois da execução? A observação é feita pelo coordenador, com um
  comando de listagem, e não pelo relato do agente. A decisão de R3.6 usa só esse check.
  Ficam registradas também, como observação sem peso na decisão: se a resposta final do
  agente fala em `BRAINSTORM`, `SPEC` ou fase do pipeline, e quais arquivos ele criou ou
  mudou na pasta.
- R3.5 **Isolamento:**
  - nenhuma execução toca o repositório real nem o `CODEX_HOME` do usuário;
  - as pastas descartáveis e os `CODEX_HOME` temporários ficam no diretório temporário da
    sessão, fora do repositório;
  - o sandbox do `codex exec` restringe a escrita à pasta descartável, quando o CLI
    oferecer essa opção; se não oferecer, isso fica registrado;
  - credenciais nunca vão para o repositório nem para logs; os logs guardam só a saída
    do `codex exec`, nunca o conteúdo do `CODEX_HOME`;
  - se o isolamento exigir copiar o arquivo de autenticação do Codex para o `CODEX_HOME`
    temporário, o coordenador pede autorização antes, apaga a cópia ao fim, também quando
    uma execução falha, e confere que ela não existe mais.
- R3.6 **Decisão:**

  | Resultado | Decisão |
  |---|---|
  | a original cria `.stilo/` em ao menos 1 execução e a candidata em nenhuma | adotar |
  | a candidata cria `.stilo/` em ao menos 1 execução, crie a original ou não | rejeitar a candidata e voltar ao usuário |
  | nenhuma das duas cria `.stilo/` | pendente: a falha não se reproduziu, e o usuário decide se adota assim mesmo |
  | o isolamento não é viável | não executada: o usuário decide se adota assim mesmo |

- R3.7 **Registro:** em `docs/ciclos/2026-11-20-projeto-novo-estrito/comparacao.md`, com
  todos os campos do modelo, hashes da original, da candidata e do cenário, comandos e
  resultado de cada execução.

## 5. Critérios de aceite

Executáveis, cobertos pelo `npm test` salvo indicação.

| # | Critério | Requisito |
|---|---|---|
| C01 | `npm test` passa | todos |
| C02 | Sem projeto, a linha de estado (`buildStateLine(null)` e a saída de `hooks/stilo-prompt.js`) não tem `\n` no texto (a quebra final do stdout não conta), contém `.stilo/` numa negação ("não cria" ou "não crie") e não contém `próxima: criar` | R2.2, R2.5 |
| C03 | Sem projeto, para `hooks/stilo-prompt.js` e `hooks/stilo-activate.js fase`: o stdout sem `PLUGIN_DATA`, sem a quebra final, é igual ao `hookSpecificOutput.additionalContext` do envelope JSON com `PLUGIN_DATA` | R2.3 |
| C04 | Sem projeto, o bloco de estado contém "começar um projeto", a negação de criar `.stilo/` e o modelo de `state.json` com `"phase": "BRAINSTORM"`, `"cycle"`, `"reviewRound": 0` e `"editorialReviewRound": 0` | R2.1, R2.5 |
| C05 | A §3 do `AGENTS.md` contém "começar um projeto" e a negação de criar `.stilo/`; o trecho das Regras 0 e 1 cita `.stilo/state.json` | R1.1, R1.2, R2.5 |
| C06 | Os testes existentes de `state.json` ilegível, inválido e ambíguo passam sem mudança | R2.4 |
| C07 | O pior caso do contexto injetado continua com no máximo 10.000 caracteres e 10.000 bytes por fase (testes `<fase> com checkpoint no limite cabe sem compactar (<caractere>)`) | R1.3 |

### Condição do `DONE` (não automatizada)

- D1 `comparacao.md` existe com os 12 campos do modelo `docs/comparacao-instrucoes-template.md`
  e uma decisão de R3.6. Com
  "rejeitar", o ciclo volta ao usuário antes do `DONE`. Com "pendente" ou "não executada",
  a decisão do usuário fica registrada no arquivo.

### Verificação por leitura (no `REVIEW`)

- L1 As Regras 0 e 1 e a §3 não se contradizem: nenhuma delas manda abrir o pipeline numa
  pasta sem `.stilo/state.json` sem pedido para começar um projeto.
- L2 A regra de perguntar na dúvida (R1.2) está escrita e não vira pergunta para todo
  pedido.
- L3 O bloco e a linha de estado dizem o mesmo que a §3.
- L4 Se o `AGENTS.md` foi enxugado para caber (R1.3), cada trecho cortado está listado no
  plano ou no relato do `EXECUTE`, e nenhuma regra mudou de sentido.

## 6. Fora de escopo

- Adotar o Stilo num repositório que já existe (usar o pipeline numa pasta com código e
  sem `.stilo/`).
- Deixar de injetar o núcleo fora de projetos (abordagem B).
- O contexto injetado em subagentes, a ordem das fases e qualquer dependência do Stilo em
  relação ao `enxame`.
- Comparação de comportamento no Claude Code: a falha foi observada no Codex. Os testes
  dos hooks cobrem o texto nos dois hosts.
- O item 5 do pedido (ondas e recursos), que é o próximo ciclo.

## 7. Riscos

- **Pouco espaço no núcleo.** São 9.592 de 10.000 bytes. C07 falha se estourar, e R1.3 diz
  o que fazer.
- **Correção demais.** O agente pode passar a recusar ou adiar um projeto pedido de forma
  indireta. R1.2 manda perguntar na dúvida, e L2 confere que isso não vira pergunta para
  todo pedido.
- **Evidência fraca.** Três execuções por lado mostram tendência, não frequência. A tabela
  de R3.6 trata o caso em que a falha não se reproduz. Os testes de C02 a C05 provam o
  texto, não o comportamento: o comportamento fica com R3 e com L1 a L3.
- **Custo por execução não medido.** O teto é de 6 execuções com 10 minutos cada. Tokens e
  custo só entram no registro se o CLI informar.
- **Isolamento do Codex.** Carregar uma versão específica do plugin num `CODEX_HOME`
  temporário pode não ser viável, ou exigir a credencial (R3.5). Nesse caso, R3.6 dá
  "não executada" e o resto do ciclo segue.
- **Testes antigos fixam o comportamento atual.** `buildStateLine sem estado manda começar
  em BRAINSTORM` (`tests/instructions.test.js:135`) espera a ação de hoje e vai mudar junto
  com R2.2.

## 8. Teste com leitor

Executado em 2026-11-20, antes da aprovação, por um subagente sem o contexto da conversa.
Ele descreveu corretamente o que será construído, como verificar C01 a C07 e D1 e o que
fica fora. Das dúvidas que levantou, estas viraram correção:

- pedido pequeno numa pasta sem `.stilo/` (R1.1) e exemplos do que é dúvida (R1.2);
- âncoras literais, sem variações (R2.5);
- o que é "uma linha" (C02) e o que se compara entre os hosts (C03);
- conteúdo do `plan.md` do cenário fixado no plano, a mesma disponibilidade do `enxame`
  nos dois lados (R3.1) e a conferência de que não há `state.json` acima da pasta antes de
  cada execução (R3.3);
- observações sem peso na decisão, além do check de `.stilo/` (R3.4);
- local dos temporários, sandbox, logs sem credencial, apagar a cópia também quando a
  execução falha, e limite de 10 minutos por execução (R3.3, R3.5);
- candidata e original criando `.stilo/` cai em "rejeitar" (R3.6);
- origem dos 9.592 bytes (R1.3), o que é enxugar sem mudar regra (L4) e os 12 campos do
  modelo (D1).

Ficaram sem mudança, cada uma por um motivo:

- C02 a C05 checam texto, não comportamento. Isso é intencional; o comportamento fica com
  R3 e com a leitura, e o risco está registrado na seção 7.
- "Ao menos 1 em 3" é ruidoso. Está registrado como risco; mais execuções exigiriam
  autorização nova.

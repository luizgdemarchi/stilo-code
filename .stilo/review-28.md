# Revisão técnica 28

Ciclo 2026-12-23-simplificar-pipeline. Comparação de 8974ef1 e add31ee em Linux, com
spec.md, plan.md, avaliacao.md, comparacao.md e evidencias.md. Cobertura: comportamento
no cliente Claude Code 2.1.357 e regressão local. Fora da cobertura: Codex.

Resumo: 0 críticos, 0 altos, 1 médio e 0 baixos. 25.1 continua corrigido.

### 1. Fases percorridas em uma só resposta ficam sem os módulos

- **Arquivo:** `hooks/claude-codex-hooks.json:28`
- **Gravidade:** médio
- **O que quebra:** após o "Aprovado.", o agente executa, revisa e encerra na mesma
  resposta. Nenhum hook roda nesse intervalo, e as instruções de `EXECUTE`, `REVIEW` e
  `EDITORIAL_REVIEW` não chegam.
- **Como corrigir:** entregar o módulo quando a fase é gravada em `state.json`, ou parar
  de prometer revisão em fases que a trilha curta percorre de uma vez. Exige ciclo próprio.
- **Evidência:** oito sessões nativas, nenhuma com hook em fase posterior a `SPEC`. Seis
  leituras da pasta de módulos foram negadas pelo cliente.
- **Confiança:** alta para a falta de entrega, média para o efeito na qualidade.
- **Contraprova verificada:** o núcleo traz as regras básicas, e as oito correções saíram
  certas. Em uso interativo a leitura pode ser autorizada. Com mensagem entre as fases, a
  troca entrega o módulo, conforme medido em `PLAN`.
- **Classificação:** confirmado
- **Origem:** preexistente
- **Estado:** aberto

Critério | Resultado
---|---
Suíte, registro e diff | 179 aprovados, zero falhas, 0.3.0 confere, diff limpo
Corte de contexto | Confirmado no cliente com a fase em `PLAN`. Não ocorreu nas oito sessões curtas completas
Pedidos de edição | Duas repetições por condição, sem pergunta redundante e com esclarecimento no caso ambíguo
E01 a E04 no Claude Code | Aprovados na versão final, sem regressão contra a base
E01 a E04 no Codex | Não executados. Aceite pendente

A evidência pendente do Codex impede avançar de `REVIEW` sem decisão do usuário.

Decisão do usuário em 24/12/2026: encerrar o ciclo com o aceite do Codex pendente.
O achado 1 segue aberto, listado para um ciclo próprio.

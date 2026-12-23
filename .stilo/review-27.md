# Revisão técnica 27

Ciclo 2026-12-23-simplificar-pipeline. Comparação de 8974ef1 e 9193845
em Linux, conforme spec.md, plan.md, evidencias.md e docs/avaliacao-agente.md.
Escopo desta rodada complementar limitado à distribuição e à seleção de módulos.
Nenhum achado novo de código em qualquer gravidade. 25.1 continua corrigido.

Critério | Evidência
---|---
Regressão | npm test fora do sandbox passou em 179 de 179. No sandbox ocorreu `test failed`. git diff --check 8974ef1 sem saída.
Registro | verificar-publicacao confirmou 0.3.0, SHA-256 abreviado 082e15683a8c.
Claude Code 2.1.357 | claude plugin validate . em cada git archive passou e listou os quatro comandos de hook. Avisos de ícone ausente e hosts não declarados nas duas versões.
Codex CLI 0.179.0 | codex plugin marketplace add e codex plugin add em catálogo temporário local instalaram 0.2.0 e 0.3.0. Aviso sobre aliases em CODEX_HOME temporário. diff -qr dos hooks instalados contra cada arquivo extraído sem diferenças.
PLAN curto | Script de evidencias.md nas instalações temporárias retornou 6523 true true true e 4160 false true true. A redução foi de 2363 unidades UTF-16, igual à da árvore local, onde a versão atual retornou 4123 false true true.
Pedidos de edição | Nenhuma nova sessão comportamental nesta rodada. Limites descritos em comparacao.md.
E01–E04 | Não executados nos clientes nesta rodada. Instalação e validação de manifesto não comprovam execução automática. Sem modelo local identificado e Claude Code sem sessão autenticada.

Aceite comportamental pendente. Manter REVIEW.

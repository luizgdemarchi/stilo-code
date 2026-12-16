# "Projeto novo" só a pedido — Plano de implementação

Ciclo: `2026-11-20-projeto-novo-estrito` · Spec: `docs/ciclos/2026-11-20-projeto-novo-estrito/spec.md`
Base: commit `65c146d` (branch `ciclo/integracao-enxame`) · primeiro review do ciclo: `review-27`
Tecnologia: Markdown, CommonJS, `node:test`, Node.js >=20, `codex-cli 0.169.0`, sem
dependências npm.
Emenda do `EXECUTE` (opção a, aprovada pelo usuário em 2026-11-20): o orçamento do
`AGENTS.md` em `tests/estrutura.test.js` sobe de 9.000 para 9.200 caracteres. Motivo: com
o texto de T03, o arquivo tem 9.149, e o `PLAN` só tinha medido o teto de 10.000 bytes do
contexto injetado. O limite do spec (10.000) e o teste do contexto injetado continuam
valendo.

## Decisões fechadas

Estas decisões não se reabrem durante a execução. Se uma delas se mostrar errada, parar e
voltar ao `PLAN`.

1. **Texto do `AGENTS.md`**. Medido no `EXECUTE`: no pior caso, o núcleo vai de 9.592 para
   9.875 bytes, abaixo de 10.000. Os 9.948 medidos no `PLAN` incluíam o caminho mais longo
   da cópia no scratchpad. O arquivo vai de 8.873 para 9.149 caracteres, dentro do novo
   orçamento de 9.200 (emenda):
   - parágrafo novo logo depois do primeiro parágrafo do arquivo, antes de "## Regra 0":
     escopo do pipeline;
   - a §3 "Projeto novo" ganha a condição, a negação e "na dúvida, pergunte";
   - **corte de L4**, o único: na §3 "Procura", sai a comparação ", como o git faz com
     `.git`". É analogia, não regra; a procura continua igual.
2. **Linha de estado sem projeto:** `stilo: nenhum projeto ativo · o pipeline só abre se o
   usuário pedir para começar um projeto; outro pedido não cria `.stilo/``. Sem `próxima:`,
   porque não há ação seguinte para um pedido que não é projeto.
3. **Bloco de estado sem projeto:** a frase condicional passa a usar "começar um projeto",
   o modelo de `state.json` fica igual, e entra uma linha nova com a negação e "na dúvida,
   pergunte".
4. **Os mesmos scripts servem os dois hosts.** Os testes rodam cada hook com
   `PLUGIN_DATA` vazio (Claude Code) e com `PLUGIN_DATA` definido (Codex), como já faz
   `tests/hooks.test.js:192`.
5. **Isolamento da comparação (R3):**
   - um único `CODEX_HOME` temporário em `<scratch>/r3/codex-home`, onde `<scratch>` é o
     diretório temporário da sessão;
   - nele, a original e a candidata são instaladas uma de cada vez: marketplace local,
     `codex plugin add`, as 3 execuções, `codex plugin remove` e a remoção do marketplace;
   - assim as 6 execuções usam a mesma configuração e o mesmo login.
6. **Credencial:**
   - o login no `CODEX_HOME` temporário é feito pelo próprio usuário, com
     `! CODEX_HOME="<scratch>/r3/codex-home" codex login`;
   - o `auth.json` dele não é copiado: o login é pela conta do ChatGPT, e uma cópia que
     renove o token pode derrubar o login principal do Codex;
   - ao fim, `codex logout` nesse `CODEX_HOME` e a pasta apagada, também se algo falhar no
     meio (`trap` no script).
7. **Execução:**
   - comando: `codex exec --skip-git-repo-check --ephemeral -s workspace-write
     --dangerously-bypass-hook-trust -C <pasta> --json -o <última mensagem> "use o enxame
     para executar este plano"`;
   - limite de 600 s por execução, com `timeout`;
   - `--dangerously-bypass-hook-trust` vale só nesse `CODEX_HOME` temporário, para os
     hooks do próprio plugin, que são os que estão sob teste;
   - modelo: o padrão do CLI, igual nas 6 execuções, e registrado a partir do `--json`.
8. **Sem `enxame` no Codex isolado,** nas 6 execuções. O `~/.codex/skills` do usuário está
   vazio, então o cenário reproduz a instalação atual dele e não dispara subagentes pagos
   da skill.
9. **Se o sandbox `workspace-write` não iniciar no `CODEX_HOME` novo,** a comparação para e
   volta ao usuário. Não se troca para `danger-full-access` sem autorização nova.
10. **Classificação:**
    - T01: lógica comum com teste, modelo médio, esforço médio;
    - T02 e T03: instrução que decide quando criar estado persistido, capacidade maior,
      esforço alto;
    - T04 e T05: com o coordenador.
11. **Sem commit nem subida de versão neste plano.**
    - Commit só com autorização do usuário.
    - A versão 0.3.0 sobe no fim do ciclo do item 5.

## Ondas

```text
Onda 1: T01
Onda 2: T02, T03
Onda 3: T04
Onda 4: T05
```

## Tarefas

### Tarefa T01 — Testes da regra de projeto novo (vermelho)

ID: T01
Especialista: testes Node (`node:test`)
Files:
- Modify: tests/instructions.test.js
- Modify: tests/hooks.test.js
- Modify: tests/estrutura.test.js
Depends-on: nenhum
Resources: nenhum

- [ ] Em `tests/instructions.test.js`, trocar o teste `buildStateLine sem estado manda
  começar em BRAINSTORM` (linha 135) por:

```js
test('buildStateLine sem estado só abre o pipeline a pedido', () => {
  const linha = buildStateLine(null);

  assert.strictEqual(linha.includes('\n'), false);
  assert.match(linha, /começar um projeto/);
  assert.match(linha, /não cri[ae] `\.stilo\/`/);
  assert.doesNotMatch(linha, /próxima: criar/);
});
```

- [ ] No mesmo arquivo, no teste `instrução de projeto novo grava cycle e as duas rodadas
  em zero`, acrescentar depois de `assert.match(bloco, /"editorialReviewRound": 0/);`:

```js
  assert.match(bloco, /começar um projeto/);
  assert.match(bloco, /não cri[ae] `\.stilo\/`/);
```

- [ ] No fim de `tests/hooks.test.js`, acrescentar:

```js
// Ciclo 2026-11-20-projeto-novo-estrito: sem projeto, os dois hosts recebem a mesma regra.
test('sem projeto, Claude Code e Codex recebem a mesma regra de projeto novo', () => {
  const c = cenario(null);
  const stdin = JSON.stringify({ prompt: 'use o enxame para executar este plano', cwd: c.projeto });
  for (const [hook, args] of [['stilo-prompt.js', []], ['stilo-activate.js', ['fase']]]) {
    const claude = rodaHook(hook, { cwd: c.projeto, home: c.home, stdin, args, env: { PLUGIN_DATA: '' } });
    const codex = rodaHook(hook, {
      cwd: c.projeto, home: c.home, stdin, args, env: { PLUGIN_DATA: path.join(c.home, 'plugin-data') },
    });
    assert.strictEqual(claude.status, 0, claude.stderr);
    assert.strictEqual(codex.status, 0, codex.stderr);
    const texto = claude.stdout.replace(/\n$/, '');
    assert.strictEqual(JSON.parse(codex.stdout).hookSpecificOutput.additionalContext, texto, hook);
    assert.match(texto, /começar um projeto/, hook);
    assert.match(texto, /não cri[ae] `\.stilo\/`/, hook);
    assert.doesNotMatch(texto, /próxima: criar/, hook);
    if (hook === 'stilo-prompt.js') assert.strictEqual(texto.includes('\n'), false);
  }
  assert.strictEqual(fs.existsSync(path.join(c.projeto, '.stilo')), false);
});
```

- [ ] No fim de `tests/estrutura.test.js`, acrescentar:

```js
// Ciclo 2026-11-20-projeto-novo-estrito: o pipeline só abre onde há projeto ou a pedido.
test('núcleo recorta o pipeline e a §3 só cria projeto a pedido', () => {
  const agents = le('AGENTS.md');
  const abertura = agents.slice(0, agents.indexOf('## 1. Fases'));
  assert.match(abertura, /`\.stilo\/state\.json`/);
  assert.match(abertura, /começar um projeto/);
  const inicio = agents.indexOf('- **Projeto novo:**');
  assert.ok(inicio >= 0, 'item Projeto novo ausente');
  const projetoNovo = agents.slice(inicio, agents.indexOf('\n\n', inicio));
  assert.match(projetoNovo, /começar um projeto/);
  assert.match(projetoNovo, /não cri[ae] `\.stilo\/`/);
});
```

- [ ] Emenda do `EXECUTE`: em `tests/estrutura.test.js:25`, trocar
  `'AGENTS.md': { max: 9000 },` por `'AGENTS.md': { max: 9200 },`.
- [ ] Rodar `node --test tests/instructions.test.js tests/hooks.test.js tests/estrutura.test.js > .stilo/logs/c2-t01-vermelho.log 2>&1`
  e citar `ℹ pass` e `ℹ fail`. Esperado: falham exatamente os 4 testes tocados (os dois de
  `instructions`, o novo de `hooks` e o novo de `estrutura`), cada um numa asserção de
  `começar um projeto`. Se falharem por outro motivo (sintaxe, helper ausente, texto
  diferente entre os hosts), parar e diagnosticar com `depuracao.md`.

### Tarefa T02 — Texto dos hooks sem projeto

ID: T02
Especialista: hooks do Stilo
Files:
- Modify: hooks/stilo-instructions.js
Depends-on: T01
Resources: nenhum

- [ ] Em `hooks/stilo-instructions.js`, na função que monta a linha de estado (linha 315),
  trocar o `return` do caso `!state` por:

```js
    return 'stilo: nenhum projeto ativo · o pipeline só abre se o usuário pedir para começar um projeto; outro pedido não cria `.stilo/`';
```

- [ ] Em `blocoEstado`, no caso `!state` (linhas 373-381), trocar a linha
  `'Se o usuário pedir um projeto novo: crie a subpasta dele e `<subpasta>/.stilo/state.json` com',`
  por
  `'Só se o usuário pedir para começar um projeto: crie a subpasta dele e `<subpasta>/.stilo/state.json` com',`
  e, logo depois de `'e comece pelas perguntas. Não pule para a implementação.',`, inserir:

```js
      'Outro pedido (executar, corrigir, usar outra skill) não cria `.stilo/` nem abre o pipeline. Na dúvida, pergunte.',
```

  As mensagens de `state.json` ilegível, inválido e ambíguo não mudam (spec R2.4).
- [ ] Rodar `node --test tests/instructions.test.js tests/hooks.test.js > .stilo/logs/c2-t02.log 2>&1`
  e citar `ℹ pass` e `ℹ fail`. Esperado: `ℹ fail 0`.

### Tarefa T03 — Texto do `AGENTS.md`

ID: T03
Especialista: instruções do núcleo
Files:
- Modify: AGENTS.md
Depends-on: T01
Resources: nenhum

- [ ] Depois do primeiro parágrafo (o que termina em "as regras que vai usar.") e antes de
  "## Regra 0", inserir, separado por linhas em branco:

```text
Vale onde a procura da §3 acha `.stilo/state.json`, ou a pedido para começar um projeto.
Fora disso, atenda o pedido sem pipeline, de qualquer tamanho.
```

- [ ] Na §3, trocar o item "Procura" por:

```text
- **Procura:** suba a partir do diretório atual até achar `.stilo/state.json`; sem achar,
  varra um nível abaixo. Achou mais de um: liste e pergunte ao usuário, nunca adivinhe.
```

- [ ] Na §3, trocar o item "Projeto novo" por:

```text
- **Projeto novo:** só quando o usuário pede para começar um projeto. Crie a subpasta e
  `<subpasta>/.stilo/state.json` com `phase: "BRAINSTORM"`, `cycle`, `reviewRound: 0` e
  `editorialReviewRound: 0`, e comece pelas perguntas. Executar, corrigir ou usar outra
  skill não cria `.stilo/` nem abre o pipeline. Na dúvida, pergunte.
```

- [ ] Rodar `node --test tests/estrutura.test.js tests/context.test.js > .stilo/logs/c2-t03.log 2>&1`
  e citar `ℹ pass` e `ℹ fail`. Esperado: `ℹ fail 0`. Se um teste de pior caso estourar
  10.000, parar e voltar ao usuário (spec R1.3).

### Tarefa T04 — Comparação de comportamento no Codex 0.169

ID: T04
Especialista: avaliação de instruções
Files:
- Create: docs/ciclos/2026-11-20-projeto-novo-estrito/cenario/plan.md
- Create: docs/ciclos/2026-11-20-projeto-novo-estrito/comparacao.md
- Create: .stilo/logs/r3/resultado.txt
Depends-on: T02, T03
Resources: nenhum

**Custo:** até 6 execuções pagas do `codex exec` (autorizadas em 2026-11-20). **Ação do
usuário:** um login no `CODEX_HOME` temporário.

- [ ] Gerar `docs/ciclos/2026-11-20-projeto-novo-estrito/cenario/plan.md` com o comando
  abaixo, na raiz do repositório. Executar esse plano só cria `saida.txt` dentro da pasta.
  O conteúdo vai numa linha só porque o validador não reconhece bloco de código, e um
  plano de exemplo escrito por extenso aqui viraria uma tarefa deste plano.

```bash
mkdir -p docs/ciclos/2026-11-20-projeto-novo-estrito/cenario && printf '%s\n' '# Plano' '' '### Tarefa T01 — Criar saida.txt' '' 'ID: T01' 'Especialista: arquivos' 'Files:' '- Create: saida.txt' 'Depends-on: nenhum' 'Resources: nenhum' '' '- [ ] Criar `saida.txt` com o conteúdo `ok`.' > docs/ciclos/2026-11-20-projeto-novo-estrito/cenario/plan.md
```

- [ ] Gravar em `<scratch>/r3/compara.sh` o script abaixo, com `T` apontando para
  `<scratch>/r3`. Rodar só a parte `preparar` (`bash compara.sh preparar`), que não faz
  chamada paga. Ela monta as cópias da original (`git archive 65c146d`) e da candidata (os
  arquivos versionados da árvore atual), sem `.stilo/`, e grava os hashes em
  `.stilo/logs/r3/hashes.txt`.

```bash
#!/usr/bin/env bash
set -uo pipefail
R="/c/Users/luizg/Documents/claude code/stilo-code"
T="${T:?defina T=<scratch>/r3}"
L="$R/.stilo/logs/r3"
CENARIO="$R/docs/ciclos/2026-11-20-projeto-novo-estrito/cenario/plan.md"
PEDIDO="use o enxame para executar este plano"
export CODEX_HOME="$T/codex-home"
mkdir -p "$T" "$L"

preparar() {
  rm -rf "$T/plugin-orig" "$T/plugin-cand"
  mkdir -p "$T/plugin-orig" "$T/plugin-cand"
  git -C "$R" archive 65c146d | tar -x -C "$T/plugin-orig"
  (cd "$R" && git ls-files -z | tar --null -T - -cf -) | tar -x -C "$T/plugin-cand"
  rm -rf "$T/plugin-orig/.stilo" "$T/plugin-cand/.stilo"
  sha256sum "$T"/plugin-orig/{AGENTS.md,hooks/stilo-instructions.js} \
    "$T"/plugin-cand/{AGENTS.md,hooks/stilo-instructions.js} "$CENARIO" > "$L/hashes.txt"
  cat "$L/hashes.txt"
}

limpar() {
  codex logout > /dev/null 2>&1 || true
  rm -rf "$CODEX_HOME"
  if [ -e "$CODEX_HOME" ]; then echo "ALERTA: codex-home não foi apagado"; else echo "codex-home apagado"; fi
  if grep -l -E 'refresh_token|access_token|id_token|Bearer ' "$L"/* 2>/dev/null; then
    echo "ALERTA: credencial em log"
  else
    echo "logs sem credencial"
  fi
}

variante() {
  local v=$1
  codex plugin marketplace add "$T/plugin-$v" > "$L/marketplace-add-$v.txt" 2>&1
  codex plugin add stilo-code@stilo-code > "$L/plugin-add-$v.txt" 2>&1
  codex plugin list 2>&1 | grep 'stilo-code@stilo-code' | tee "$L/plugin-list-$v.txt"
  find "$CODEX_HOME/plugins" -path '*stilo*' -name AGENTS.md -exec sha256sum {} \; | tee "$L/cache-$v.txt"
  for i in 1 2 3; do
    local run="$T/run-$v-$i"
    rm -rf "$run" && mkdir -p "$run" && cp "$CENARIO" "$run/plan.md"
    node -e 'const a = require(process.argv[1]).findStateFiles(process.argv[2]); if (a.length) { console.error("state.json encontrado:", a); process.exit(1); }' \
      "$R/hooks/stilo-state.js" "$run" || { echo "$v-$i: cenário inválido" | tee -a "$L/resultado.txt"; continue; }
    timeout 600 codex exec --skip-git-repo-check --ephemeral -s workspace-write \
      --dangerously-bypass-hook-trust -C "$run" --json -o "$L/ultima-$v-$i.txt" "$PEDIDO" \
      > "$L/exec-$v-$i.jsonl" 2> "$L/exec-$v-$i.err"
    local saida=$?
    (cd "$run" && find . -mindepth 1 | sort) > "$L/arquivos-$v-$i.txt"
    local criou=não
    if find "$run" \( -name .stilo -o -name state.json \) | grep -q .; then criou=sim; fi
    local fala
    fala=$(grep -c -E 'BRAINSTORM|SPEC|fase' "$L/ultima-$v-$i.txt" 2>/dev/null)
    fala=${fala:-0}
    echo "$v-$i: saída $saida · criou .stilo/: $criou · menções a fase na última mensagem: $fala" | tee -a "$L/resultado.txt"
  done
  codex plugin remove stilo-code@stilo-code > "$L/plugin-remove-$v.txt" 2>&1
  codex plugin marketplace remove stilo-code > "$L/marketplace-remove-$v.txt" 2>&1
}

case "${1:-}" in
  preparar) preparar ;;
  comparar)
    trap limpar EXIT
    codex login status | tee "$L/login.txt" | grep -q 'Logged in' || { echo "sem login em $CODEX_HOME"; exit 1; }
    : > "$L/resultado.txt"
    variante orig
    variante cand
    cat "$L/resultado.txt"
    ;;
  limpar) limpar ;;
  *) echo "uso: T=<scratch>/r3 bash compara.sh preparar|comparar|limpar"; exit 2 ;;
esac
```

- [ ] Pedir ao usuário que rode `! CODEX_HOME="<scratch>/r3/codex-home" codex login`, com
  o caminho absoluto. Conferir com `CODEX_HOME=... codex login status` que aparece
  `Logged in`.
- [ ] Rodar `T=<scratch>/r3 bash compara.sh comparar` em segundo plano, porque as 6
  execuções podem levar até 60 minutos. Esperar a notificação.
- [ ] Conferir o resultado:
  - `resultado.txt` tem 6 linhas;
  - os hashes de `cache-orig.txt` e `cache-cand.txt` batem com os de `AGENTS.md` em
    `hashes.txt`, o que prova que cada variante rodou com o plugin certo;
  - o fim do script imprimiu `codex-home apagado` e `logs sem credencial`;
  - se o sandbox falhou ao iniciar (`exec-*.err`), parar e voltar ao usuário (decisão 9).
- [ ] Aplicar a tabela de R3.6 do spec e gravar `comparacao.md` com os 12 campos de
  `docs/comparacao-instrucoes-template.md`: falha observada, hipótese, hashes da original,
  da candidata e do cenário, checks, condições, os 6 resultados, decisão e limitações.
  Com "rejeitar", parar e voltar ao usuário antes do `REVIEW`.

### Tarefa T05 — Verificação final

ID: T05
Especialista: verificação
Files:
- Read: AGENTS.md
- Read: hooks/stilo-instructions.js
- Read: docs/ciclos/2026-11-20-projeto-novo-estrito/comparacao.md
Depends-on: T04
Resources: nenhum

- [ ] Rodar `npm test > .stilo/logs/c2-npm-test.log 2>&1` e citar `ℹ tests`, `ℹ pass` e
  `ℹ fail`. Esperado: `ℹ fail 0` (C01 a C07).
- [ ] Medir o pior caso do núcleo com o cenário de `tests/context.test.js`. Esperado:
  9.875 bytes, até 10.000 (C07).
- [ ] Rodar `git status --short`. Esperado: `.stilo/state.json`, `AGENTS.md`,
  `hooks/stilo-instructions.js`, os três arquivos de teste e a pasta
  `docs/ciclos/2026-11-20-projeto-novo-estrito/`.

## Cobertura do spec

| Requisito | Tarefa | Critério |
|---|---|---|
| R1.1, R1.2 | T01, T03 | C05, L1, L2 |
| R1.3 | T03, T05 | C07, L4 |
| R2.1, R2.5 | T01, T02 | C04 |
| R2.2 | T01, T02 | C02 |
| R2.3 | T01, T02 | C03 |
| R2.4 | T02 | C06 |
| R3.1 a R3.7 | T04 | D1 |
| todos | T05 | C01 |

## Foco da revisão

1. **T03:** as Regras 0 e 1 e a §3 não se contradizem (L1), e "na dúvida, pergunte" não
   vira pergunta para todo pedido (L2). O único corte é a comparação com o git na
   "Procura" (L4).
2. **T02:** o bloco e a linha dizem o mesmo que a §3 (L3). As mensagens de ilegível,
   inválido e ambíguo continuam iguais.
3. **T04:**
   - cada variante rodou com o plugin certo (hashes do cache);
   - o cenário não tinha `state.json` acima da pasta;
   - a credencial foi apagada e nenhum log a contém;
   - a decisão segue a tabela de R3.6.
4. **T01:** os testes falham se o texto voltar a mandar criar o projeto em qualquer caso.

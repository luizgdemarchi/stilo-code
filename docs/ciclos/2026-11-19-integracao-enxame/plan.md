# Integração com o companion `enxame` — Plano de implementação

Ciclo: `2026-11-19-integracao-enxame` · Spec: `docs/ciclos/2026-11-19-integracao-enxame/spec.md`
Base: commit `6efa72a` · primeiro review do ciclo: `review-25`
Tecnologia: Markdown, CommonJS, `node:test`, Node.js >=20, sem dependências npm.

## Decisões fechadas

Estas decisões não se reabrem durante a execução. Se uma delas se mostrar errada, parar e
voltar ao `PLAN`.

1. **Argumentos.** `--json` é reconhecido só pela string exata `--json`, em qualquer
   posição. Mais de um `--json` ou mais de um argumento restante é erro de uso (saída 2).
   Qualquer outro argumento é caminho, como na 0.2.0 (spec R2.6).
2. **Linha de uso.** `Uso: node scripts/validate-plan.js [arquivo.md] [--json]`, no mesmo
   padrão de `scripts/medir-tokens.js`. A variante sem caminho mantém o sufixo
   ` (<motivo>)`.
3. **Formato do JSON.** `console.log(JSON.stringify(saida, null, 2))`, como em
   `medir-tokens.js`. As chaves vêm nesta ordem: `valid`, `errors`, `warnings`, `waves`.
   `waves` lista os IDs (strings) e é `[]` quando `valid` é `false`.
4. **Saída 2 não muda.** Erros de uso e de leitura continuam em texto no stderr, com
   stdout vazio, com ou sem `--json`.
5. **Modo texto intocado.** O caminho sem `--json` só muda na linha de uso. O código que
   imprime `Aviso:`, `Plano inválido:`, `- ...`, `Plano válido:` e `Onda N:` não é editado.
6. **Testes.** Os testes novos vão no fim de `tests/validate-plan.test.js` e usam os
   helpers `tarefa`, `plano` e `validar` que já existem lá. C07 fica fora do `npm test`,
   porque precisa de `git` e do commit-base, e uma cópia instalada do plugin não tem
   `.git`. Ele roda pelo script de T02, salvo em `.stilo/logs/`, que não é versionado.
7. **Classificação** (de `orquestracao.md`): T01 e T02 são lógica comum com teste (modelo
   médio, esforço médio). T03 e T04 são edição mecânica verificável (menor modelo, esforço
   baixo). T05 fica com o coordenador.
8. **Sem commit nem subida de versão neste plano.** Commit só com autorização do usuário.
   A versão sobe no `DONE`.

## Ondas

```text
Onda 1: T01, T03, T04
Onda 2: T02
Onda 3: T05
```

Paralelo é opcional. O ciclo é pequeno, e o coordenador pode rodar as ondas em série, na
ordem do plano. Se delegar, registre classificação, modelo e esforço solicitados e a
aplicação confirmada, como manda `orquestracao.md`.

## Tarefas

### Tarefa T01 — Testes do `--json` e das linhas extras (vermelho)

ID: T01
Especialista: testes Node (`node:test`)
Files:
- Modify: tests/validate-plan.test.js
Depends-on: nenhum
Resources: nenhum

**Classificação:** lógica comum com teste, esforço médio.

- [ ] Acrescentar no fim de `tests/validate-plan.test.js`, depois do último teste, o bloco
  abaixo, sem mudar nada acima dele:

```js
// Ciclo 2026-11-19-integracao-enxame: saída --json (spec R2) e linhas extras (spec R3).
function cli(args, opcoes = {}) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', ...opcoes });
}

function planosDeTeste(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stilo-validate-json-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const escreve = (nome, texto) => {
    const arquivo = path.join(dir, nome);
    fs.writeFileSync(arquivo, texto, 'utf8');
    return arquivo;
  };
  return {
    dir,
    valido: escreve('valido.md', plano(tarefa('T01'), tarefa('T02', { dependsOn: 'T01' }), tarefa('T03', { dependsOn: 'T01' }))),
    invalido: escreve('invalido.md', plano(tarefa('T01', { dependsOn: 'T09' }))),
    legado: escreve('legado.md', plano(tarefa('A'), tarefa('B', { resources: null }), tarefa('C'))),
  };
}

function linhasComPrefixo(texto, prefixo) {
  return texto.split(/\r?\n/).filter((linha) => linha.startsWith(prefixo)).map((linha) => linha.slice(prefixo.length));
}

test('C02: --json antes e depois do caminho imprime o JSON do plano válido', (t) => {
  const { valido } = planosDeTeste(t);
  for (const args of [['--json', valido], [valido, '--json']]) {
    const r = cli(args);
    assert.strictEqual(r.status, 0, r.stdout + r.stderr);
    assert.strictEqual(r.stderr, '');
    assert.deepStrictEqual(JSON.parse(r.stdout), {
      valid: true, errors: [], warnings: [], waves: [['T01'], ['T02', 'T03']],
    });
  }
});

test('C03 e C04: --json traz os mesmos erros e avisos do modo texto', (t) => {
  const { invalido, legado } = planosDeTeste(t);

  const erro = cli(['--json', invalido]);
  assert.strictEqual(erro.status, 1, erro.stdout + erro.stderr);
  assert.strictEqual(erro.stderr, '');
  const jsonErro = JSON.parse(erro.stdout);
  assert.deepStrictEqual(Object.keys(jsonErro), ['valid', 'errors', 'warnings', 'waves']);
  assert.strictEqual(jsonErro.valid, false);
  assert.deepStrictEqual(jsonErro.waves, []);
  const textoErro = linhasComPrefixo(cli([invalido]).stderr, '- ');
  assert.ok(textoErro.length > 0);
  assert.deepStrictEqual(jsonErro.errors, textoErro);

  const aviso = cli([legado, '--json']);
  assert.strictEqual(aviso.status, 0, aviso.stdout + aviso.stderr);
  assert.strictEqual(aviso.stderr, '');
  const jsonAviso = JSON.parse(aviso.stdout);
  const textoAviso = linhasComPrefixo(cli([legado]).stderr, 'Aviso: ');
  assert.strictEqual(textoAviso.length, 1);
  assert.deepStrictEqual(jsonAviso.warnings, textoAviso);
  assert.deepStrictEqual(jsonAviso.waves, [['A'], ['B'], ['C']]);
});

test('C05 e C06: --json sem caminho usa o ciclo ativo; uso e leitura continuam em texto', (t) => {
  const { dir, valido } = planosDeTeste(t);
  const projeto = path.join(dir, 'projeto');
  const ciclo = path.join(projeto, 'docs', 'ciclos', '2026-11-19-x');
  fs.mkdirSync(path.join(projeto, '.stilo'), { recursive: true });
  fs.mkdirSync(ciclo, { recursive: true });
  fs.writeFileSync(path.join(projeto, '.stilo', 'state.json'), JSON.stringify({
    version: 1, project: 'p', phase: 'PLAN', cycle: '2026-11-19-x', reviewRound: 0,
  }));
  fs.copyFileSync(valido, path.join(ciclo, 'plan.md'));
  const ativo = cli(['--json'], { cwd: projeto });
  assert.strictEqual(ativo.status, 0, ativo.stdout + ativo.stderr);
  assert.strictEqual(JSON.parse(ativo.stdout).valid, true);

  // `vazio` não tem projeto acima nem abaixo: a busca só desce um nível a partir do cwd.
  const vazio = path.join(dir, 'vazio');
  fs.mkdirSync(vazio);
  for (const [args, opcoes, mensagem] of [
    [['--json', path.join(dir, 'ausente.md')], {}, /Não foi possível ler/],
    [['--json'], { cwd: vazio }, /Uso:/],
    [['--json', '--json', valido], {}, /Uso:/],
    [['--json', valido, valido], {}, /Uso:/],
  ]) {
    const r = cli(args, opcoes);
    assert.strictEqual(r.status, 2, args.join(' '));
    assert.strictEqual(r.stdout, '', args.join(' '));
    assert.match(r.stderr, mensagem, args.join(' '));
  }
});

test('C08: linhas extras depois de Resources não mudam validade nem ondas', () => {
  const extras = ['Nível: barato', 'Esforço: baixo', 'Orçamento: 8k tokens', 'Risco: baixo', 'Tempo: 3 min'];
  const ids = (resultado) => resultado.waves.map((onda) => onda.map((tarefaDaOnda) => tarefaDaOnda.id));
  // `tarefa` termina em `Resources: nenhum\n`, então o sufixo fica depois do contrato.
  const montar = (sufixo) => plano(
    tarefa('T01') + sufixo,
    tarefa('T02', { dependsOn: 'T01' }) + sufixo,
    tarefa('T03', { dependsOn: 'T01' }) + sufixo,
  );
  const sem = validar(montar(''));
  assert.strictEqual(sem.valid, true, sem.errors.join('\n'));
  for (const sufixo of [`${extras.join('\n')}\n`, `${extras.map((linha) => `- ${linha}`).join('\n')}\n`]) {
    const com = validar(montar(sufixo));
    assert.strictEqual(com.valid, true, com.errors.join('\n'));
    assert.deepStrictEqual(com.errors, []);
    assert.deepStrictEqual(ids(com), ids(sem));
  }
  // Controle: as mesmas linhas como itens entre Files e Depends-on são lidas como Files.
  const foraDoLugar = validar(plano(tarefa('T01', { files: ['Modify: src/T01.js', ...extras] })));
  assert.strictEqual(foraDoLugar.valid, false);
  assert.match(foraDoLugar.errors.join('\n'), /entrada de Files inválida/);
});
```

- [ ] Rodar `node --test tests/validate-plan.test.js > .stilo/logs/t01-vermelho.log 2>&1`
  e citar as linhas `# pass` e `# fail`. Esperado: falham os três testes de C02 a C06,
  porque hoje `--json` com caminho dá dois argumentos e sai com 2 (`Uso:`). Passam o C08,
  porque o comportamento já existe desde a 0.2.0 e a asserção de controle prova que o
  teste detecta uma mudança, e os testes anteriores. Se o C08 falhar ou um teste anterior
  quebrar, parar e diagnosticar com `depuracao.md`.

### Tarefa T02 — `--json` em `validate-plan.js` (verde)

ID: T02
Especialista: scripts Node (CLI)
Files:
- Modify: scripts/validate-plan.js
- Create: .stilo/logs/c07-compara.js
Depends-on: T01
Resources: nenhum

**Classificação:** lógica comum com teste, esforço médio. O JSON vira contrato consumido
pelo `enxame`: revisar com atenção.

- [ ] Em `scripts/validate-plan.js`, substituir só o trecho de `main` que vai do início
  da função até a leitura do arquivo (`const planPath = ...` exclusive) por:

```js
function main(argv = process.argv.slice(2)) {
  const uso = 'Uso: node scripts/validate-plan.js [arquivo.md] [--json]';
  const json = argv.includes('--json');
  const caminhos = argv.filter((arg) => arg !== '--json');
  if (argv.length - caminhos.length > 1 || caminhos.length > 1) {
    console.error(uso);
    return 2;
  }

  let alvo = caminhos[0];
  if (caminhos.length === 0) {
    const ativo = planoDoCicloAtivo(process.cwd());
    if (ativo.erro) {
      console.error(`${uso} (${ativo.erro})`);
      return 2;
    }
    alvo = ativo.plano;
  }
```

- [ ] Logo depois de `const result = validatePlan(text);`, antes da linha que imprime
  `Aviso:`, inserir:

```js
  if (json) {
    console.log(JSON.stringify({
      valid: result.valid,
      errors: result.errors,
      warnings: result.warnings,
      waves: result.valid ? result.waves.map((wave) => wave.map((task) => task.id)) : [],
    }, null, 2));
    return result.valid ? 0 : 1;
  }
```

  O resto de `main`, `validatePlan`, `parsePlan` e `module.exports` não muda.
- [ ] Rodar `node --test tests/validate-plan.test.js > .stilo/logs/t02-verde.log 2>&1` e
  citar `# pass` e `# fail`. Esperado: `# fail 0`.
- [ ] Gravar o script abaixo em `.stilo/logs/c07-compara.js` e rodar
  `node .stilo/logs/c07-compara.js` na raiz do repositório. Esperado: quatro linhas
  `igual` (`valido` 0/0, `invalido` 1/1, `legado` 0/0, `ausente` 2/2) e saída 0. O
  script foi testado no `PLAN` contra a árvore do commit-base, com o mesmo resultado.

```js
// C07 do ciclo 2026-11-19-integracao-enxame: sem --json, o modo texto é idêntico ao do commit-base.
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const raiz = process.cwd();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stilo-c07-'));
const base = path.join(dir, 'base.js');
fs.writeFileSync(base, execFileSync('git', ['show', '6efa72a:scripts/validate-plan.js'], { cwd: raiz }));
const tarefa = (id, dep, res = 'Resources: nenhum\n') =>
  `### ${id} — x\n\nID: ${id}\nEspecialista: Node.js\nFiles:\n- Modify: src/${id}.js\nDepends-on: ${dep}\n${res}`;
const planos = {
  valido: [tarefa('T01', 'nenhum'), tarefa('T02', 'T01'), tarefa('T03', 'T01')],
  invalido: [tarefa('T01', 'T09')],
  legado: [tarefa('A', 'nenhum'), tarefa('B', 'nenhum', ''), tarefa('C', 'nenhum')],
};
const casos = Object.entries(planos).map(([nome, tarefas]) => {
  const arquivo = path.join(dir, `${nome}.md`);
  fs.writeFileSync(arquivo, `# Plano\n\n${tarefas.join('\n')}`);
  return [nome, [arquivo]];
});
casos.push(['ausente', [path.join(dir, 'ausente.md')]]);
let falhas = 0;
for (const [nome, args] of casos) {
  const a = spawnSync(process.execPath, [base, ...args], { encoding: 'utf8' });
  const b = spawnSync(process.execPath, [path.join(raiz, 'scripts', 'validate-plan.js'), ...args], { encoding: 'utf8' });
  const igual = a.status === b.status && a.stdout === b.stdout && a.stderr === b.stderr;
  if (!igual) falhas += 1;
  console.log(`${igual ? 'igual' : 'DIFERENTE'} ${nome}: saída ${a.status} / ${b.status}`);
  if (!igual) console.log(JSON.stringify({ base: [a.stdout, a.stderr], atual: [b.stdout, b.stderr] }));
}
fs.rmSync(dir, { recursive: true, force: true });
process.exitCode = falhas ? 1 : 0;
```

### Tarefa T03 — Linhas extras no contrato da tarefa

ID: T03
Especialista: documentação de instruções
Files:
- Modify: modules/orquestracao.md
Depends-on: nenhum
Resources: nenhum

**Classificação:** edição mecânica verificável, esforço baixo.

- [ ] Em `modules/orquestracao.md`, seção "## Contrato da tarefa", logo depois do
  parágrafo que começa com "Caminho incerto" e antes de "## Ondas", inserir este
  parágrafo, separado por linha em branco:

```text
Linhas depois de `Resources:` são permitidas, e o validador as ignora: não mudam a validade
nem as ondas. É ali que o companion `enxame` põe `Nível:`, `Esforço:`, `Orçamento:`,
`Risco:` e `Tempo:`. `Resources:` ocupa uma linha só; já um item de lista entre `Files:` e
`Depends-on:` é lido como arquivo.
```

- [ ] Rodar `node --test tests/orchestration.test.js tests/context.test.js > .stilo/logs/t03.log 2>&1`
  e citar `# pass` e `# fail`. Esperado: `# fail 0`.

### Tarefa T04 — Companion `enxame` na §11 do `AGENTS.md`

ID: T04
Especialista: documentação de instruções
Files:
- Modify: AGENTS.md
Depends-on: nenhum
Resources: nenhum

**Classificação:** edição mecânica verificável, esforço baixo.

- [ ] Em `AGENTS.md`, seção "## 11. Companions", logo depois do item que começa com
  "- `playwright` (MCP):", inserir estas duas linhas:

```text
- `enxame`: ondas paralelas, nível de modelo/esforço e orçamento por subagente em `EXECUTE`;
  enriquece as tarefas do `plan.md` no `PLAN`.
```

  O resto da §11 não muda (spec R1.2).
- [ ] Rodar `node --test tests/context.test.js tests/estrutura.test.js > .stilo/logs/t04.log 2>&1`
  e citar `# pass` e `# fail`. Esperado: `# fail 0`. Os testes
  `<fase> com checkpoint no limite cabe sem compactar (<caractere>)` cobrem C09. Se algum
  estourar 10.000, parar e voltar ao usuário antes de mudar o texto do item (spec C09).

### Tarefa T05 — Verificação final

ID: T05
Especialista: verificação
Files:
- Read: scripts/validate-plan.js
- Read: tests/validate-plan.test.js
- Read: modules/orquestracao.md
- Read: AGENTS.md
Depends-on: T02, T03, T04
Resources: nenhum

**Classificação:** coordenador.

- [ ] Rodar `npm test > .stilo/logs/execute-npm-test.log 2>&1` e citar `# pass` e
  `# fail`. Esperado: `# fail 0` (C01, C09, C10).
- [ ] Rodar `node .stilo/logs/c07-compara.js`. Esperado: quatro linhas `igual` e saída 0
  (C07).
- [ ] Rodar `node scripts/validate-plan.js docs/ciclos/2026-11-19-integracao-enxame/plan.md`
  e `node scripts/validate-plan.js --json docs/ciclos/2026-11-19-integracao-enxame/plan.md`.
  Esperado: saída 0 nas duas; o texto lista as mesmas ondas que o campo `waves` do JSON:
  `[["T01","T03","T04"],["T02"],["T05"]]`.
- [ ] Rodar `git status --short`. Esperado: só `AGENTS.md`, `modules/orquestracao.md`,
  `scripts/validate-plan.js`, `tests/validate-plan.test.js` e a pasta do ciclo
  `docs/ciclos/2026-11-19-integracao-enxame/`.

## Cobertura do spec

| Requisito | Tarefa | Critério |
|---|---|---|
| R1.1, R1.2 | T04 | C09, L1 |
| R2.1, R2.2 | T01, T02 | C02, C05 |
| R2.3, R2.4 | T01, T02 | C03, C04 |
| R2.5, R2.6 | T01, T02 | C06 |
| R2.7 | T02 | C07, L3 |
| R2.8 | T02 | C10 |
| R3.1 | T03 | C09, L2 |
| R3.2 | T01 | C08 |
| todos | T05 | C01 |

## Foco da revisão

1. **T02, modo `--json`:** nada vai para o stderr nas saídas 0 e 1; `waves` é `[]` em
   plano inválido; `--json` repetido e dois caminhos saem com 2; a linha de uso aparece
   igual nas duas mensagens.
2. **T02, modo texto:** C07 prova a igualdade byte a byte. Conferir também no diff que o
   bloco de impressão do modo texto não foi tocado.
3. **T01:** C03 e C04 derivam o esperado do modo texto, sem texto fixo, e falham se os dois
   divergirem. O conjunto de chaves é conferido exatamente.
4. **T03:** o parágrafo diz onde as linhas extras podem ficar e que elas não mudam
   validade nem ondas (L2).
5. **T04:** formato igual ao dos outros companions (L1) e a folga de bytes do núcleo (C09).

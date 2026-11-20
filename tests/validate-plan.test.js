const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const RAIZ = path.join(__dirname, '..');
const SCRIPT = path.join(RAIZ, 'scripts', 'validate-plan.js');

function tarefa(id, { especialista = 'Node.js', files = [`Modify: src/${id}.js`], dependsOn = 'nenhum', resources = 'nenhum' } = {}) {
  const blocoFiles = files === null
    ? ''
    : `\nFiles:\n${files.map((arquivo) => `- ${arquivo}`).join('\n')}`;

  return `### ${id} — tarefa\n\nID: ${id}\nEspecialista: ${especialista}.${blocoFiles}\n- Depends-on: ${dependsOn}\n${resources === null ? '' : `Resources: ${resources}\n`}`;
}

function plano(...tarefas) {
  return `# Plano\n\n${tarefas.join('\n')}`;
}

test('parsePlan extrai o contrato e validatePlan forma ondas pelas dependências', () => {
  const { parsePlan, validatePlan } = require(SCRIPT);
  const texto = plano(
    tarefa('T1'),
    tarefa('T2', { dependsOn: 'T1' }),
    tarefa('T3', { dependsOn: 'T1' }),
  );

  const parsed = parsePlan(texto);
  assert.deepStrictEqual(parsed.errors, []);
  assert.deepStrictEqual(parsed.tasks.map(({ id, specialist, files, dependsOn }) => ({
    id,
    specialist,
    files: files.map(({ action, path: filePath }) => ({ action, path: filePath })),
    dependsOn,
  })), [
    { id: 'T1', specialist: 'Node.js.', files: [{ action: 'Modify', path: 'src/T1.js' }], dependsOn: [] },
    { id: 'T2', specialist: 'Node.js.', files: [{ action: 'Modify', path: 'src/T2.js' }], dependsOn: ['T1'] },
    { id: 'T3', specialist: 'Node.js.', files: [{ action: 'Modify', path: 'src/T3.js' }], dependsOn: ['T1'] },
  ]);

  const result = validatePlan(texto);
  assert.strictEqual(result.valid, true);
  assert.deepStrictEqual(result.errors, []);
  assert.deepStrictEqual(result.waves.map((wave) => wave.map((task) => task.id)), [['T1'], ['T2', 'T3']]);
});

test('rejeita ID duplicado', () => {
  const { validatePlan } = require(SCRIPT);
  const result = validatePlan(plano(tarefa('T1'), tarefa('T1', { files: ['Modify: src/outro.js'] })));

  assert.strictEqual(result.valid, false);
  assert.match(result.errors.join('\n'), /ID duplicado.*T1/i);
});

test('rejeita dependência inexistente', () => {
  const { validatePlan } = require(SCRIPT);
  const result = validatePlan(plano(tarefa('T1', { dependsOn: 'T9' })));

  assert.strictEqual(result.valid, false);
  assert.match(result.errors.join('\n'), /dependência inexistente.*T9/i);
});

test('rejeita ciclo A-B-A', () => {
  const { validatePlan } = require(SCRIPT);
  const result = validatePlan(plano(
    tarefa('A', { dependsOn: 'B' }),
    tarefa('B', { dependsOn: 'A' }),
  ));

  assert.strictEqual(result.valid, false);
  assert.match(result.errors.join('\n'), /ciclo.*A.*B.*A/i);
});

test('rejeita arquivo compartilhado por tarefas da mesma onda após normalização', () => {
  const { validatePlan } = require(SCRIPT);
  const result = validatePlan(plano(
    tarefa('T1', { files: ['Modify: ./src/recurso.js'] }),
    tarefa('T2', { files: ['Create: SRC\\recurso.js'] }),
  ));

  assert.strictEqual(result.valid, false);
  assert.match(result.errors.join('\n'), /arquivo compartilhado.*src\/recurso\.js.*T1.*T2/i);
});

test('parsePlan aponta a linha aproximada quando Files está ausente', () => {
  const { parsePlan } = require(SCRIPT);
  const result = parsePlan(plano(tarefa('T1', { files: null })));

  assert.match(result.errors.join('\n'), /linha \d+.*T1.*Files/i);
});

test('tarefa com caminho incerto depende de todas as anteriores e roda sozinha', () => {
  const { validatePlan } = require(SCRIPT);
  const semSerializacao = validatePlan(plano(
    tarefa('T1'),
    tarefa('T2'),
    tarefa('T3', { files: ['Modify: src/*.js'], dependsOn: 'T1' }),
  ));
  assert.strictEqual(semSerializacao.valid, false);
  assert.match(semSerializacao.errors.join('\n'), /T3.*incerta.*T2/i);

  const serializado = validatePlan(plano(
    tarefa('T1'),
    tarefa('T2', { dependsOn: 'T1' }),
    tarefa('T3', { files: ['Modify: src/*.js'], dependsOn: 'T1, T2' }),
  ));
  assert.strictEqual(serializado.valid, true);
  assert.deepStrictEqual(serializado.waves.map((wave) => wave.map((task) => task.id)), [['T1'], ['T2'], ['T3']]);
});

test('CLI retorna 0 para plano válido, 1 para erro de validação e 2 para uso ou arquivo inválido', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stilo-validate-plan-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const valido = path.join(dir, 'valido.md');
  const invalido = path.join(dir, 'invalido.md');
  fs.writeFileSync(valido, plano(tarefa('T1')), 'utf8');
  fs.writeFileSync(invalido, plano(tarefa('T1', { dependsOn: 'T9' })), 'utf8');

  const ok = spawnSync(process.execPath, [SCRIPT, valido], { encoding: 'utf8' });
  assert.strictEqual(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /Plano válido.*1 tarefa.*1 onda/i);

  const erro = spawnSync(process.execPath, [SCRIPT, invalido], { encoding: 'utf8' });
  assert.strictEqual(erro.status, 1, erro.stdout + erro.stderr);
  assert.match(erro.stderr, /Plano inválido/i);

  // Sem argumento e sem projeto no diretório, não há plano ativo para validar.
  const uso = spawnSync(process.execPath, [SCRIPT], { cwd: dir, encoding: 'utf8' });
  assert.strictEqual(uso.status, 2, uso.stdout + uso.stderr);
  assert.match(uso.stderr, /Uso:/i);

  // Sem argumento num projeto com ciclo, valida o plan.md do ciclo ativo.
  const projeto = path.join(dir, 'projeto');
  const ciclo = path.join(projeto, 'docs', 'ciclos', '2026-11-02-x');
  fs.mkdirSync(path.join(projeto, '.stilo'), { recursive: true });
  fs.mkdirSync(ciclo, { recursive: true });
  fs.writeFileSync(path.join(projeto, '.stilo', 'state.json'), JSON.stringify({
    version: 1, project: 'p', phase: 'PLAN', cycle: '2026-11-02-x', reviewRound: 0,
  }));
  fs.copyFileSync(valido, path.join(ciclo, 'plan.md'));
  const ativo = spawnSync(process.execPath, [SCRIPT], { cwd: projeto, encoding: 'utf8' });
  assert.strictEqual(ativo.status, 0, ativo.stdout + ativo.stderr);
  assert.match(ativo.stdout, /Plano válido.*1 tarefa/i);

  // Trilha curta não tem plan.md: o script diz isso em vez de validar outro arquivo.
  fs.writeFileSync(path.join(ciclo, 'ciclo.md'), '## Spec\n\n## Plano\n');
  const curta = spawnSync(process.execPath, [SCRIPT], { cwd: projeto, encoding: 'utf8' });
  assert.strictEqual(curta.status, 2, curta.stdout + curta.stderr);
  assert.match(curta.stderr, /trilha curta/i);

  const ausente = spawnSync(process.execPath, [SCRIPT, path.join(dir, 'ausente.md')], { encoding: 'utf8' });
  assert.strictEqual(ausente.status, 2, ausente.stdout + ausente.stderr);
  assert.match(ausente.stderr, /Não foi possível ler/i);
});

const { validatePlan: validar, parsePlan: ler } = require(SCRIPT);
test('recursos exclusivos rejeitam colisões e aceitam dependências ou recursos distintos', () => {
  for (const [a, b] of [
    ['db:app','db:app'], ['profile:web','profile:web'],
    ['port:localhost:4173','port:127.0.0.1:4173'],
    ['port:0.0.0.0:4173','port:192.168.0.2:4173'],
    ['port:[::]:4173','port:localhost:4173'],
    ['dir:./out','dir:OUT/cache'], ['dir:C:\\out','dir:c:/out/cache'],
    ['dir:out/cache/..','dir:out'], ['dir:.','dir:src']
  ]) {
    const result = validar(plano(tarefa('A',{resources:a}),tarefa('B',{resources:b})));
    assert.equal(result.valid, false, a+' / '+b);
    assert.match(result.errors.join(' '), /recurso compartilhado/i);
    assert.equal(validar(plano(tarefa('A',{resources:a}),tarefa('B',{resources:b,dependsOn:'A'}))).valid,true);
  }
  assert.equal(validar(plano(tarefa('A',{resources:'db:a'}),tarefa('B',{resources:'db:b'}))).valid,true);
  assert.deepEqual(ler(plano(tarefa('A',{resources:'db:a, profile:b'}))).tasks[0].resources,['db:a','profile:b']);
});
test('recursos malformados não concedem independência', () => {
  for (const resources of ['', 'other:a','db:*','nenhum, db:a','port:localhost:0','port:localhost:65536','dir:','db:a,,db:b']) {
    assert.equal(validar(plano(tarefa('A',{resources}))).valid,false,resources);
  }
});
test('legado é válido com aviso e barreira conservadora sem ocultar colisão antiga', () => {
  const result=validar(plano(tarefa('A'),tarefa('B',{resources:null}),tarefa('C')));
  assert.equal(result.valid,true); assert.equal(result.warnings.length,1);
  assert.deepEqual(result.waves.map(w=>w.map(t=>t.id)),[['A'],['B'],['C']]);
  assert.equal(validar(plano(tarefa('A',{resources:null,files:['Modify: x.js']}),tarefa('B',{files:['Modify: x.js']}))).valid,false);
  const future=validar(plano(tarefa('A',{resources:null,dependsOn:'B'}),tarefa('B')));
  assert.equal(future.valid,false); assert.match(future.errors.join(' '),/legado|ambiguidade/i);
});

test('plano misto aceita recurso repetido em ondas efetivamente seriais por barreira legada', () => {
  const result=validar(plano(tarefa('A',{resources:'db:teste'}),tarefa('L',{resources:null}),tarefa('B',{resources:'db:teste'})));
  assert.equal(result.valid,true,result.errors.join('\n'));
  assert.deepEqual(result.waves.map(w=>w.map(t=>t.id)),[['A'],['L'],['B']]);
});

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

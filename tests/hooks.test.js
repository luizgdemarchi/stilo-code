const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { EventEmitter } = require('node:events');
const { installStdoutGuard } = require('../hooks/stilo-runtime.js');

const HOOKS = path.join(__dirname, '..', 'hooks');

test('stdout fechado não transforma EPIPE em falha do processo', () => {
  const stdout = new EventEmitter();
  installStdoutGuard(stdout);
  assert.doesNotThrow(() => stdout.emit('error', Object.assign(new Error('pipe fechado'), { code: 'EPIPE' })));
});

function tmpdir() {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'stilo-hook-')));
}

function cenario(state) {
  const raiz = tmpdir();
  const projeto = path.join(raiz, 'projeto');
  const statePath = path.join(projeto, '.stilo', 'state.json');
  if (state !== null) {
    fs.mkdirSync(path.dirname(statePath), { recursive: true });
    fs.writeFileSync(
      statePath,
      typeof state === 'string'
        ? state
        : JSON.stringify(Object.assign({ version: 1, project: 'meu-app', phase: 'PLAN', reviewRound: 0 }, state))
    );
  } else fs.mkdirSync(projeto, { recursive: true });
  return { raiz, projeto, statePath, home: path.join(raiz, 'home-stilo'), dados: path.join(raiz, 'dados-plugin') };
}

// O diretório de dados fica fora do projeto e é isolado por teste; sem ele, o
// rastreio de sessão iria para o diretório de dados real de quem roda a suíte.
function rodaHook(arquivo, { cwd, home, stdin, env, args = [] }) {
  return spawnSync(process.execPath, [path.join(HOOKS, arquivo), ...args], {
    cwd,
    input: stdin === undefined ? '' : stdin,
    encoding: 'utf8',
    env: Object.assign(
      {},
      process.env,
      { STILO_HOME: home, CLAUDE_PLUGIN_DATA: path.join(path.dirname(home), 'dados-plugin') },
      env || {}
    ),
  });
}

function modulo(nome) {
  return fs.readFileSync(path.join(__dirname, '..', 'modules', nome), 'utf8').trim();
}

// Lista recursiva, para provar que um hook não grava nada dentro do projeto.
function listagem(dir) {
  const itens = [];
  for (const nome of fs.readdirSync(dir).sort()) {
    const caminho = path.join(dir, nome);
    itens.push(caminho);
    if (fs.statSync(caminho).isDirectory()) itens.push(...listagem(caminho));
  }
  return itens;
}

function grava(c, overrides) {
  fs.writeFileSync(
    c.statePath,
    JSON.stringify(Object.assign({ version: 1, project: 'meu-app', phase: 'PLAN', reviewRound: 0 }, overrides))
  );
}

test('SessionStart injeta contexto e estado do projeto', () => {
  const c = cenario({ phase: 'PLAN', enxuto: 'auto' });
  const r = rodaHook('stilo-activate.js', { cwd: c.projeto, home: c.home });
  assert.strictEqual(r.status, 0);
  assert.match(r.stdout, /Stilo Code — pipeline de projeto/);
  assert.match(r.stdout, /\*\*Fase:\*\* PLAN/);
  assert.match(r.stdout, /escrever plan\.md/);
});

test('SessionStart em duas partes: núcleo e fase, cada uma dentro do limite do host', () => {
  const c = cenario({ phase: 'REVIEW', reviewRound: 3 });
  const stdin = JSON.stringify({ session_id: 'sessao-partes', cwd: c.projeto });
  const nucleo = rodaHook('stilo-activate.js', { cwd: c.projeto, home: c.home, stdin, args: ['nucleo'] });
  const daFase = rodaHook('stilo-activate.js', { cwd: c.projeto, home: c.home, stdin, args: ['fase'] });
  assert.strictEqual(nucleo.status, 0);
  assert.strictEqual(daFase.status, 0);
  assert.match(nucleo.stdout, /Stilo Code — pipeline de projeto/);
  assert.doesNotMatch(nucleo.stdout, /## Estado do Stilo Code/);
  assert.match(daFase.stdout, /\*\*Fase:\*\* REVIEW/);
  assert.ok(daFase.stdout.includes(modulo('revisor.md')));
  assert.doesNotMatch(daFase.stdout, /## Regra 0/);
  for (const saida of [nucleo.stdout, daFase.stdout]) {
    assert.ok(saida.length <= 10000 && Buffer.byteLength(saida, 'utf8') <= 10000, String(saida.length));
  }
  // Só a parte da fase registra a sessão: o núcleo não traz módulos.
  assert.deepStrictEqual(fs.readdirSync(path.join(c.dados, 'sessoes')).length, 1);
});

test('SessionStart ignora flag legado e continua automático', () => {
  const c = cenario({ phase: 'PLAN' });
  fs.mkdirSync(c.home, { recursive: true });
  fs.writeFileSync(path.join(c.home, 'off'), '');
  const r = rodaHook('stilo-activate.js', { cwd: c.projeto, home: c.home });
  assert.strictEqual(r.status, 0);
  assert.match(r.stdout, /Stilo Code — pipeline de projeto/);
});

test('state.json corrompido não quebra e orienta correção', () => {
  const c = cenario('{ isto não é json');
  const r = rodaHook('stilo-activate.js', { cwd: c.projeto, home: c.home });
  assert.strictEqual(r.status, 0);
  assert.match(r.stdout, /state\.json/);
  assert.match(r.stdout, /ilegível/);
});

test('SessionStart reporta ambiguidade sem mandar criar projeto', () => {
  const raiz = tmpdir();
  for (const nome of ['app-a', 'app-b']) {
    const dir = path.join(raiz, nome, '.stilo');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'state.json'), JSON.stringify({ phase: 'PLAN' }));
  }
  const r = rodaHook('stilo-activate.js', { cwd: raiz, home: path.join(raiz, 'home-stilo') });
  assert.strictEqual(r.status, 0);
  assert.match(r.stdout, /mais de um projeto encontrado/);
  assert.doesNotMatch(r.stdout, /Nenhum `\.stilo\/state\.json` encontrado/);
});

test('SubagentStart envelopa o contexto reduzido do subagente', () => {
  const c = cenario({ phase: 'EXECUTE' });
  const r = rodaHook('stilo-subagent.js', { cwd: c.projeto, home: c.home });
  const saida = JSON.parse(r.stdout);
  assert.strictEqual(saida.hookSpecificOutput.hookEventName, 'SubagentStart');
  const contexto = saida.hookSpecificOutput.additionalContext;
  assert.match(contexto, /\*\*Fase:\*\* EXECUTE/);
  assert.ok(contexto.includes(modulo('subagente.md')));
  assert.ok(!contexto.includes('## Regra 0'));
});

test('UserPromptSubmit injeta a linha na mensagem comum e em prompt com barra', () => {
  const c = cenario({ phase: 'PLAN', enxuto: 'pleno' });
  for (const prompt of ['como está o projeto?', '/stilo-off', '/qualquer coisa']) {
    const r = rodaHook('stilo-prompt.js', {
      cwd: c.projeto,
      home: c.home,
      stdin: JSON.stringify({ prompt, cwd: c.projeto }),
    });
    assert.strictEqual(r.status, 0);
    assert.match(r.stdout, /fase=PLAN/);
  }
  assert.strictEqual(fs.existsSync(path.join(c.home, 'off')), false);
  assert.strictEqual(JSON.parse(fs.readFileSync(c.statePath, 'utf8')).phase, 'PLAN');
});

test('prompt arbitrário não grava estado nem ciclo', () => {
  const c = cenario({ phase: 'REVIEW', reviewRound: 7, enxuto: 'auto' });
  const antes = fs.readFileSync(c.statePath, 'utf8');
  const r = rodaHook('stilo-prompt.js', {
    cwd: c.projeto,
    home: c.home,
    stdin: JSON.stringify({ prompt: '/stilo ciclo automatico-sem-comandos', cwd: c.projeto }),
  });
  assert.strictEqual(r.status, 0);
  assert.strictEqual(fs.readFileSync(c.statePath, 'utf8'), antes);
  assert.strictEqual(fs.existsSync(path.join(c.projeto, '.stilo', 'cycle.json')), false);
});

test('variáveis de agentes removidos não mudam a saída do Claude Code', () => {
  // Spec § 18: só Claude Code e Codex são reconhecidos.
  const c = cenario({ phase: 'PLAN', enxuto: 'auto' });
  // PLUGIN_DATA vazio isola o teste de um shell do Codex que exporte a variável.
  const claude = { PLUGIN_DATA: '' };
  const stdin = JSON.stringify({ prompt: 'oi', cwd: c.projeto });
  for (const hook of ['stilo-activate.js', 'stilo-prompt.js', 'stilo-subagent.js']) {
    const base = rodaHook(hook, { cwd: c.projeto, home: c.home, stdin, env: claude });
    assert.strictEqual(base.status, 0, hook);
    assert.match(base.stdout, /Stilo Code|stilo: projeto=/, hook);
    for (const extra of [{ QODER_SESSION_ID: 'abc' }, { COPILOT_PLUGIN_DATA: 'x' }]) {
      const env = Object.assign({}, claude, extra);
      const r = rodaHook(hook, { cwd: c.projeto, home: c.home, stdin, env });
      assert.strictEqual(r.status, 0, `${hook} ${JSON.stringify(extra)}`);
      assert.strictEqual(r.stdout, base.stdout, `${hook} ${JSON.stringify(extra)}`);
    }
  }
});

test('Codex recebe envelope JSON no SessionStart e no UserPromptSubmit', () => {
  const c = cenario({ phase: 'PLAN', enxuto: 'auto' });
  const env = { PLUGIN_DATA: path.join(c.home, 'plugin-data') };
  const inicio = JSON.parse(rodaHook('stilo-activate.js', { cwd: c.projeto, home: c.home, env }).stdout);
  assert.strictEqual(inicio.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.match(inicio.hookSpecificOutput.additionalContext, /Stilo Code — pipeline de projeto/);
  const prompt = JSON.parse(rodaHook('stilo-prompt.js', {
    cwd: c.projeto,
    home: c.home,
    stdin: JSON.stringify({ prompt: 'oi', cwd: c.projeto }),
    env,
  }).stdout);
  assert.strictEqual(prompt.hookSpecificOutput.hookEventName, 'UserPromptSubmit');
  assert.match(prompt.hookSpecificOutput.additionalContext, /^stilo: projeto=/);
  const sub = JSON.parse(rodaHook('stilo-subagent.js', {
    cwd: c.projeto,
    home: c.home,
    stdin: JSON.stringify({ cwd: c.projeto }),
    env,
  }).stdout);
  assert.strictEqual(sub.hookSpecificOutput.hookEventName, 'SubagentStart');
  assert.match(sub.hookSpecificOutput.additionalContext, /\*\*Fase:\*\* PLAN/);
});

test('stdin vazio ou inválido não quebra o hook', () => {
  const c = cenario({ phase: 'PLAN' });
  for (const entrada of ['', 'isto não é json', '﻿{"prompt":"oi"}']) {
    const r = rodaHook('stilo-prompt.js', { cwd: c.projeto, home: c.home, stdin: entrada });
    assert.strictEqual(r.status, 0);
  }
});

test('cwd inválido no payload cai no cwd do processo', () => {
  const c = cenario({ phase: 'PLAN', enxuto: 'auto' });
  const r = rodaHook('stilo-prompt.js', {
    cwd: c.projeto,
    home: c.home,
    stdin: JSON.stringify({ prompt: 'oi', cwd: '/nao/existe' }),
  });
  assert.match(r.stdout, /fase=PLAN/);
});

test('SessionStart resolve o projeto pelo cwd do payload', () => {
  const c = cenario({ phase: 'SPEC' });
  const fora = tmpdir();
  const r = rodaHook('stilo-activate.js', {
    cwd: fora,
    home: c.home,
    stdin: JSON.stringify({ session_id: 'sessao-cwd', cwd: c.projeto }),
  });
  assert.strictEqual(r.status, 0);
  assert.match(r.stdout, /\*\*Fase:\*\* SPEC/);
});

test('C24: troca de fase na sessão injeta os módulos da fase nova uma vez', () => {
  const c = cenario({ phase: 'PLAN' });
  const antes = listagem(c.projeto);
  const sessao = JSON.stringify({ session_id: 'sessao-1', cwd: c.projeto, prompt: 'oi' });

  const nucleo = rodaHook('stilo-activate.js', { cwd: c.projeto, home: c.home, stdin: sessao, args: ['nucleo'] });
  assert.strictEqual(nucleo.status, 0);
  assert.strictEqual(fs.existsSync(path.join(c.dados, 'sessoes')), false);
  const inicio = rodaHook('stilo-activate.js', { cwd: c.projeto, home: c.home, stdin: sessao, args: ['fase'] });
  assert.strictEqual(inicio.status, 0);
  assert.ok(inicio.stdout.includes(modulo('plano.md')));

  const mesmaFase = rodaHook('stilo-prompt.js', { cwd: c.projeto, home: c.home, stdin: sessao });
  assert.match(mesmaFase.stdout, /^stilo: projeto=meu-app · fase=PLAN/);
  assert.strictEqual(mesmaFase.stdout.includes('\n'), false);

  grava(c, { phase: 'EXECUTE' });
  const troca = rodaHook('stilo-prompt.js', { cwd: c.projeto, home: c.home, stdin: sessao });
  assert.strictEqual(troca.status, 0);
  assert.match(troca.stdout, /^stilo: projeto=meu-app · fase=EXECUTE/);
  for (const nome of ['execucao.md', 'tdd.md']) assert.ok(troca.stdout.includes(modulo(nome)), nome);
  assert.ok(!troca.stdout.includes(modulo('plano.md')));

  const depois = rodaHook('stilo-prompt.js', { cwd: c.projeto, home: c.home, stdin: sessao });
  assert.match(depois.stdout, /fase=EXECUTE/);
  assert.strictEqual(depois.stdout.includes('\n'), false);
  assert.ok(!depois.stdout.includes(modulo('execucao.md')));

  // Outra sessão no mesmo projeto não herda o registro da primeira.
  const outra = rodaHook('stilo-prompt.js', {
    cwd: c.projeto,
    home: c.home,
    stdin: JSON.stringify({ session_id: 'sessao-2', cwd: c.projeto }),
  });
  assert.ok(outra.stdout.includes(modulo('execucao.md')));

  assert.deepStrictEqual(listagem(c.projeto), antes);
  assert.ok(fs.readdirSync(path.join(c.dados, 'sessoes')).every((nome) => /^[0-9a-f]{16}\.json$/.test(nome)));
});

test('C24: sem session_id, a linha cita os caminhos dos módulos da fase', () => {
  const c = cenario({ phase: 'EXECUTE' });
  const antes = listagem(c.projeto);
  const r = rodaHook('stilo-prompt.js', {
    cwd: c.projeto,
    home: c.home,
    stdin: JSON.stringify({ prompt: 'oi', cwd: c.projeto }),
  });
  assert.strictEqual(r.status, 0);
  assert.strictEqual(r.stdout.includes('\n'), false);
  assert.match(r.stdout, / · módulos: /);
  for (const nome of ['execucao.md', 'tdd.md']) {
    assert.ok(r.stdout.includes(path.join(__dirname, '..', 'modules', nome)), nome);
  }
  assert.deepStrictEqual(listagem(c.projeto), antes);
  assert.strictEqual(fs.existsSync(c.dados), false);
});

test('falha ao gravar o registro da sessão cai nos caminhos dos módulos', () => {
  const c = cenario({ phase: 'FIX' });
  // Um arquivo no lugar do diretório de dados impede criar a pasta de sessões.
  fs.writeFileSync(c.dados, 'não é diretório');
  const r = rodaHook('stilo-prompt.js', {
    cwd: c.projeto,
    home: c.home,
    stdin: JSON.stringify({ session_id: 'sessao-x', cwd: c.projeto }),
  });
  assert.strictEqual(r.status, 0);
  assert.strictEqual(r.stdout.includes('\n'), false);
  assert.ok(r.stdout.includes(path.join(__dirname, '..', 'modules', 'correcao.md')));
});

test('registro de sessão poda arquivos antigos e ignora o que não é dele', () => {
  const { registrarFase, faseMudou, dadosDir } = require('../hooks/stilo-sessao.js');
  const anterior = process.env.CLAUDE_PLUGIN_DATA;
  const dados = tmpdir();
  process.env.CLAUDE_PLUGIN_DATA = dados;
  try {
    assert.strictEqual(dadosDir(), dados);
    const sessoes = path.join(dados, 'sessoes');
    fs.mkdirSync(sessoes);
    const velho = path.join(sessoes, '0123456789abcdef.json');
    const alheio = path.join(sessoes, 'notas.json');
    for (const arquivo of [velho, alheio]) {
      fs.writeFileSync(arquivo, '{}');
      const oitoDias = new Date(Date.now() - 8 * 24 * 3600 * 1000);
      fs.utimesSync(arquivo, oitoDias, oitoDias);
    }
    assert.strictEqual(faseMudou('s', { phase: 'PLAN' }), true);
    assert.strictEqual(registrarFase('s', { phase: 'PLAN' }), true);
    assert.strictEqual(faseMudou('s', { phase: 'PLAN' }), false);
    assert.strictEqual(faseMudou('s', { phase: 'EXECUTE' }), true);
    assert.strictEqual(fs.existsSync(velho), false);
    assert.strictEqual(fs.existsSync(alheio), true);
    assert.strictEqual(registrarFase('', { phase: 'PLAN' }), false);
    assert.doesNotThrow(() => faseMudou(undefined, null));
  } finally {
    if (anterior === undefined) delete process.env.CLAUDE_PLUGIN_DATA;
    else process.env.CLAUDE_PLUGIN_DATA = anterior;
  }
});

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

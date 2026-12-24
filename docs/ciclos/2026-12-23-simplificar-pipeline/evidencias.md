# Medições de contexto

Base 8974ef1, Node v24.22.3, Linux. O diff inicial contém somente estado e documentos do ciclo. Os dois arquivos de testes de estado e instruções passaram com node --test tests/state.test.js tests/instructions.test.js. Suíte completa fora do sandbox, 178 de 178. O sandbox retornou EPERM em spawnSync.

## Base

Caracteres UTF-16 por evento, sem nota opcional, projeto sintético sem design. As duas partes da abertura coincidiram integralmente com buildFullContext. A medida não estima tokens.

Fase | Núcleo | Módulos e estado | Próximo prompt | Subagente
---|---:|---:|---:|---:
BRAINSTORM | 8733 | 2902 | 138 | 1154
SPEC | 8733 | 4313 | 167 | 1422
PLAN | 8733 | 6611 | 126 | 1422
EXECUTE | 8733 | 5776 | 137 | 2324
REVIEW | 8733 | 6693 | 175 | 2659
FIX | 8733 | 5640 | 132 | 2320
EDITORIAL_REVIEW | 8733 | 6376 | 153 | 2220
EDITORIAL_FIX | 8733 | 6369 | 139 | 1431
DONE | 8733 | 3843 | 122 | 1148

## Reprodução na raiz

```sh
node <<\EOF
const h=require('./hooks/stilo-instructions'), {registrarFase}=require('./hooks/stilo-sessao'), {contextoDoPrompt}=require('./hooks/stilo-prompt')
process.env.CLAUDE_PLUGIN_DATA=require('fs').mkdtempSync('/tmp/stilo-med-')
for(const phase of Object.keys(h.MODULOS_POR_FASE)){
 const s={version:1,project:'x',cycle:'teste',phase,reviewRound:1,editorialReviewRound:0,updated:'2026-01-01T00:00:00Z'}
 const parts=['nucleo','fase'].map(p=>{
 const a=h.buildInjectedContext(s,[],p)
 if(a!==h.buildFullContext(s,[],p)||a.length>10000)throw Error(phase)
 return a.length})
 if(!registrarFase('teste',s))throw Error('sessão')
 console.log([phase,...parts,contextoDoPrompt({session_id:'teste'},s,[]).length,h.buildSubagentContext(s,[]).length].join(' | '))
}
EOF
```

## Resultado local da versão 0.3.0

Fase | Núcleo | Módulos e estado | Próximo prompt | Subagente
---|---:|---:|---:|---:
BRAINSTORM | 8709 | 2902 | 138 | 1154
SPEC | 8709 | 4313 | 167 | 1422
PLAN | 8709 | 6606 | 126 | 1422
EXECUTE | 8709 | 5776 | 137 | 2324
REVIEW | 8709 | 6693 | 175 | 2659
FIX | 8709 | 5640 | 132 | 2320
EDITORIAL_REVIEW | 8709 | 6376 | 153 | 2220
EDITORIAL_FIX | 8709 | 6369 | 139 | 1431
DONE | 8709 | 3843 | 122 | 1148

O núcleo caiu 24 unidades após corrigir a descrição da seleção. O cabeçalho de PLAN perdeu cinco unidades. As demais colunas
ficaram iguais no ciclo completo. O ganho no ciclo curto está em comparacao.md.

O teste novo falhou na base em `assert.ok(!fase.includes(modulo('orquestracao.md')))`.
Com a seleção condicional, passou. A primeira suíte acusou somente C02, que esperava
0.2.0 nos três manifestos. O plano incorporou a atualização desse valor sem mudar
as asserções. O teste de estrutura passou isoladamente e a suíte final passou
com 179 testes, zero falhas e zero ignorados. O npm 11.6.2 foi extraído no diretório
de logs ignorado e executado com Node v24.22.3 via npm-cli.js. O registro local
confere com a versão 0.3.0. Nenhum pacote foi publicado.

## Medição em diretório real

Executar duas vezes em cada revisão. A saída da base foi `6486 true true true`
e a final foi `4123 false true true`. A última coluna confirma igualdade com
o contexto integral da respectiva seleção.

```sh
node <<\EOF
const fs=require('fs'), h=require('./hooks/stilo-instructions')
const dir=fs.mkdtempSync('/tmp/stilo-ciclo-')
fs.mkdirSync(dir+'/docs/ciclos/teste',{recursive:true})
fs.writeFileSync(dir+'/docs/ciclos/teste/ciclo.md','## Spec\n## Plano\n')
const s={version:1,project:'x',cycle:'teste',phase:'PLAN',reviewRound:1,editorialReviewRound:0,updated:'2026-01-01T00:00:00Z'}
const c=[]; c.statePath=dir+'/.stilo/state.json'
const a=h.buildInjectedContext(s,c,'fase')
console.log(a.length,a.includes('## Contrato da tarefa'),a.includes('**Trilha:** curta'),a===h.buildFullContext(s,c,'fase'))
EOF
```

## Conferência no Claude Code

`npm test` passou com 179 testes e zero falhas em 23/12/2026, na árvore com o conteúdo
distribuído `082e15683a8c`. `npm run verificar-publicacao` e `git diff --check 8974ef1`
terminaram com código 0. Os casos nativos estão em [avaliacao.md](avaliacao.md) e a
medição da trilha curta no cliente, em [comparacao.md](comparacao.md).

'use strict';
const { test } = require('node:test'), ok = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const { abrir, mesmos } = require('./apoio/pagina');
const raiz = path.join(__dirname, '..'), ler = (f) => fs.readFileSync(path.join(raiz, f), 'utf8'), html = ler('index.html');
const listar = (d) => fs.readdirSync(path.join(raiz, d), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? listar(d + '/' + x.name) : [d + '/' + x.name]));
const versao = ler('js/versao.js').match(/VERSAO = '([^']+)'/)[1], usados = [...html.matchAll(/(?:src|href)="([^"?]+\.(?:js|css))(?:\?v=([^"]*))?"/g)];

test('todo arquivo é carregado uma vez, e nenhum listado falta', () => mesmos(usados.map((m) => m[1]).sort(), [...listar('js'), ...listar('css')].sort()));
test('a versão é a mesma na página, nos arquivos e no histórico', () => { ok.equal(html.match(/data-versao="([^"]+)"/)[1], versao); usados.forEach((m) => ok.equal(m[2], versao, m[1])); ok.equal(ler('CHANGELOG.md').match(/^## (\S+)/m)[1], versao); });
test('a página não traz código solto nem busca nada fora, além da cotação', () => { ok.doesNotMatch(html, /<script(?![^>]*src=)/); ok.doesNotMatch(html.match(/Content-Security-Policy" content="([^"]+)"/)[1].match(/script-src[^;]+/)[0], /unsafe|http/); for (const f of [...listar('js'), ...listar('css'), 'index.html']) [...ler(f).matchAll(/https?:\/\/[\w./-]+/g)].forEach(([u]) => ok.match(u, /www\.w3\.org|open\.er-api\.com|exchangerate-api\.com|github\.com\/Wellingtn\/pocketful/, f)); });
test('as contas funcionam sem tela, sem navegador e sem armazenamento', () => {
  const ctx = vm.createContext({ Intl }); [...listar('js').filter((f) => f.startsWith('js/dominio/')).map((f) => f.split('/').pop())].forEach((f) => ok.ok(html.includes('js/dominio/' + f)));
  usados.map((m) => m[1]).filter((f) => /dominio|validacao|catalogo|formato4|migracao/.test(f)).forEach((f) => { ok.doesNotMatch(ler(f), /\b(document|localStorage|window|location|navigator)\b/, f); vm.runInContext(ler(f), ctx, { filename: f }); });
  const T = vm.runInContext("usarMoeda('BRL', false); JSON.stringify(new Calculo(conferir({ itens: [{ id: 'a', kind: 'despesa', tipo: 'fixa', nome: 'Luz', valor: 99.9, cat: 'Contas', data: '2026-10-31', forma: 'pix', parcelas: 1, fim: null }], cartoes: [], caixas: [] })).tot(2027 * 12 + 1))", ctx); ok.equal(JSON.parse(T).desp, 99.9);
});
test('arquivos de versões misturadas: recarrega uma vez e, se continuar, para sem tocar nos dados', () => {
  const antigo = process.env.POCKETFUL_INDICE, tmp = path.join(raiz, 'index-teste-' + process.pid + '.html'); fs.writeFileSync(tmp, html.replace(/data-versao="[^"]+"/, 'data-versao="0.0.0"'));
  try { const { execFileSync } = require('child_process'); const r = execFileSync(process.execPath, ['-e', "const {abrir}=require('./testes/apoio/pagina');try{abrir({guardado:{'controle-de-gastos':'x'}});console.log('abriu')}catch(e){console.log(e.message)}"], { cwd: raiz, env: { ...process.env, POCKETFUL_INDICE: tmp } }).toString(); ok.match(r, /versões misturadas: página 0\.0\.0/); } finally { fs.unlinkSync(tmp); if (antigo) process.env.POCKETFUL_INDICE = antigo; }
});
test('dados quebrados: o app abre vazio, avisa e guarda uma cópia', () => { const p = abrir({ guardado: { 'controle-de-gastos': '{quebrado' } }); ok.match(p.app.state.aviso, /Não consegui ler/); ok.equal(p.memoria.get('controle-de-gastos-com-problema'), '{quebrado'); });

'use strict';
/* Análises: comparar meses e anos, e o patrimônio. As contas esperadas foram feitas à mão. */
const { test } = require('node:test'), ok = require('node:assert/strict');
const { abrir, mesmos } = require('./apoio/pagina'), { DEZ, HOJE, renda, fixa, compra, cartao, caixinha, usar } = require('./apoio/dados');
const com = (d, o) => usar(abrir(o), { itens: [], caixas: [], pagoDesde: '2025-01-01', ...d }), todos = (p, sel) => p.documento.todos(sel).map((e) => p.limpo(e.textContent)), gasto = (id, cat, valor, data) => ({ ...compra(id, cat, valor, data), cat });
const mov = (tipo, valor, data, mais) => ({ id: tipo + data + valor, tipo, valor, data, em: 1, nota: '', ...mais }), junta = (p, ...l) => p.app.setState({ movimentos: [...p.app.state.movimentos, ...l] });

/* ---------- Mês ---------- */
const tres = () => com({ itens: [renda('s', 'Salário', 3000, '2025-12-05'), gasto('a', 'Mercado', 500, '2026-12-03'), gasto('b', 'Mercado', 430, '2026-11-03'), gasto('c', 'Lazer', 90, '2026-12-04'), gasto('d', 'Saúde', 200, '2026-10-04'), gasto('e', 'Mercado', 300, '2025-12-04')] });
test('mês: compara com o anterior, com outro qualquer e com o mesmo do ano anterior', () => {
  const p = tres(); p.ir('mes'); ok.equal(p.texto('h1'), 'Você gastou R$ 160,00 a mais que em novembro'); ok.match(p.texto('.abertura p'), /Entraram R\$ 3\.000,00 e saíram R\$ 590,00\. Em novembro, R\$ 3\.000,00 e R\$ 430,00\. O mês ainda não terminou/); mesmos(todos(p, '.comparadas li'), ['LazerR$ 90,00Novembro: R$ 0,00Não havia em novembro', 'MercadoR$ 500,00Novembro: R$ 430,00R$ 70,00 a mais']);
  p.escolher('comparar', 'Outubro de 2026'); ok.equal(p.texto('h1'), 'Você gastou R$ 390,00 a mais que em outubro'); mesmos(todos(p, '.fatos b').slice(1), ['Mercado', 'Saúde']); ok.match(p.texto('.ritmo') + p.texto('.bloco .nota'), /no mesmo ponto de outubro/);
  p.escolher('comparar', 'Mesmo mês do ano anterior'); ok.equal(p.texto('h1'), 'Você gastou R$ 290,00 a mais que em dezembro de 2025'); p.tocar('Mês anterior'); ok.match(p.texto('h1'), /novembro de 2025|em novembro$/, 'acompanha a troca de mês');
});
test('mês: o comparado nunca é ele mesmo', () => { const p = tres(); p.app.setState({ comparar: String(DEZ), mes: DEZ }); p.ir('mes'); ok.match(p.texto('h1'), /que em novembro/); });

/* ---------- Evolução ---------- */
test('evolução: tendência com três meses contra três, sem o mês em andamento', () => {
  const v = { '06': 100, '07': 200, '08': 300, '09': 300, 10: 400, 11: 500, 12: 9999 }, p = com({ itens: Object.entries(v).map(([m, x]) => gasto('i' + m, m > '08' ? 'Lazer' : 'Mercado', x, '2026-' + m + '-03')) }), t = p.contas.tendencia();
  mesmos([t.k, t.a.desp, t.b.desp, t.cats.map((c) => [c.cat, c.dif])], [3, 1200, 600, [['Lazer', 1200], ['Mercado', -600]]]); p.ir('evolucao'); mesmos(todos(p, '.fatos b'), ['Nenhum', 'Subindo', 'Lazer']); ok.match(p.texto('.fatos'), /R\$ 200,00 a mais por mês: set a nov contra jun a ago.*R\$ 400,00 a mais por mês/);
});
test('evolução: com pouco histórico, explica em vez de inventar', () => { const p = com({ itens: [gasto('a', 'Lazer', 50, '2026-12-03')] }); mesmos(p.contas.tendencia(), null); p.ir('evolucao'); ok.equal(p.texto('h1'), 'A evolução aparece com dois meses terminados'); mesmos(todos(p, '.fatos b'), ['Ainda não dá', 'Ainda não dá', 'Ainda não dá']); p.tocar('Ano contra ano'); ok.equal(p.texto('h1'), 'Ainda não dá para comparar anos'); ok.match(p.texto('.abertura p'), /dezembro de 2026\. A comparação começa quando dezembro de 2027 terminar/); });

test('evolução: com muitos meses, os números em destaque nunca são vizinhos', () => {
  const v = [500, 500, 500, 100, 90, 300, 480, 200, 200, 200], p = com({ itens: v.map((x, k) => ({ ...renda('r' + k, 'Freela', x, '2026-' + String(k + 3).padStart(2, '0') + '-03'), tipo: 'momento' })) }), marcos = () => p.documento.todos('.coluna').map((b, k) => (/marco/.test(b.getAttribute('class')) ? k : -1)).filter((k) => k >= 0); p.app.configurar({ periodo: '12' }); p.ir('evolucao'); mesmos(marcos(), [0, 4, 9], 'o maior aparece uma vez, mais o menor e dezembro'); p.app.setState({ mes: DEZ - 8 }); mesmos(marcos(), [1, 4], 'abril escolhido, vizinho do maior');
});

/* ---------- Anos ---------- */
const anos = () => com({ itens: [renda('s', 'Salário', 1000, '2025-11-05'), gasto('a', 'Lazer', 100, '2025-11-10'), gasto('b', 'Lazer', 150, '2026-11-10'), gasto('c', 'Saúde', 80, '2025-12-10'), gasto('d', 'Mercado', 60, '2026-01-10'), gasto('e', 'Mercado', 75, '2027-02-10'), gasto('f', 'Mercado', 999, '2027-03-02')] }, { agora: '2027-03-15T10:00:00' });
test('anos: só os meses que existem e já terminaram nos dois', () => {
  const p = anos(), c = p.contas; mesmos([...c.anosComparaveis()], [2027, 2026]); const a = c.anoContraAno(2027), b = c.anoContraAno(2026); mesmos([a.de % 12, a.ate % 12, a.a.desp, a.b.desp], [0, 1, 75, 60], 'janeiro e fevereiro; março ainda não terminou'); mesmos([b.de % 12, b.ate % 12, b.a.desp, b.b.desp, b.a.renda], [10, 11, 150, 180, 2000]); mesmos(b.cats.map((x) => [x.cat, x.dif]), [['Saúde', -80], ['Lazer', 50]]); mesmos(c.anoContraAno(2025), null);
});
test('anos: tela, troca de ano e de lado', () => {
  const p = anos(); p.ir('evolucao'); p.tocar('Ano contra ano'); ok.equal(p.texto('h1'), 'Em 2027 você gastou R$ 15,00 a mais que em 2026'); ok.match(p.texto('.abertura p'), /De janeiro a fevereiro dos dois anos\. Março entra quando terminar/); ok.match(p.texto('.faixa'), /ReceitasR\$ 2\.000,00R\$ 2\.000,00 em 2026.*DespesasR\$ 75,00R\$ 60,00 em 2026/); mesmos(p.documento.todos('.anos [role=img]').map((d) => p.limpo(d.getAttribute('aria-label'))), ['Janeiro, despesas: R$ 0,00 em 2027 e R$ 60,00 em 2026', 'Fevereiro, despesas: R$ 75,00 em 2027 e R$ 0,00 em 2026']);
  p.tocar('Receitas'); ok.match(p.documento.querySelector('.anos [role=img]').getAttribute('aria-label'), /Janeiro, receitas/); p.escolher('ano', '2026 contra 2025'); ok.equal(p.texto('h1'), 'Em 2026 você gastou R$ 30,00 a menos que em 2025'); ok.match(p.texto('.abertura p'), /De novembro a dezembro dos dois anos\. Antes disso, não há lançamentos em 2025/); p.tocar('12 meses'); ok.equal(p.documento.querySelector('.anos'), null);
});

/* ---------- Patrimônio ---------- */
const rico = () => { const p = com({ itens: [renda('s', 'Salário', 3000, '2026-10-05'), compra('f', 'Sofá', 900, '2026-11-10', 'credito', 3)], caixas: [caixinha('r', 'Reserva', 200, { inicio: DEZ - 1, feitos: {} })], saldo: { valor: 8000, data: '2026-12-01', em: 1.7e12 } }); junta(p, mov('deposito', 200, '2026-11-20', { caixa: 'r', mes: DEZ - 1 })); return p; }, pontos = (p, n = 12) => p.contas.patrimonio(n).map((x) => [x.d.slice(5), x.conta, x.caixas, x.cartao, x.total, x.estimado]);
test('patrimônio: conta mais caixinhas menos cartão, no fim de cada mês', () => mesmos(pontos(rico()), [['10-31', 5200, 0, 0, 5200, true], ['11-30', 8000, 200, 300, 7900, true], ['12-30', 11000, 200, 600, 10600, false]]));
test('pagar a fatura, guardar e retirar trocam o dinheiro de lugar, sem mudar o total', () => {
  const p = rico(), total = () => p.contas.patrimonioEm(HOJE).total; p.app.abrirFatura(p.app.state.cartoes[0], DEZ - 1)(); p.salvar(); mesmos([p.contas.patrimonioEm(HOJE).cartao, total()], [300, 10600]); p.app.depositar(p.app.state.caixas[0], DEZ); ok.equal(total(), 10600); junta(p, mov('retirada', 150, '2026-12-30', { caixa: 'r', destino: 'conta', em: 2e12 })); mesmos([p.contas.patrimonioEm(HOJE).caixas, total()], [250, 10600]); junta(p, mov('retirada', 50, '2026-12-30', { caixa: 'r', destino: 'outros', em: 2e12 })); ok.equal(total(), 10550, 'saiu de verdade');
});
test('pagar parte da fatura também não muda o total, nem antes nem depois de quitar', () => { const p = rico(), total = () => p.contas.patrimonioEm(HOJE).total, paga = (v) => { p.app.abrirFatura(p.app.state.cartoes[0], DEZ - 1)(); if (v) p.campo('Quanto pagou', v); p.salvar(); }; paga('120'); mesmos([p.contas.patrimonioEm(HOJE).cartao, total()], [480, 10600]); paga(); mesmos([p.contas.patrimonioEm(HOJE).cartao, total()], [300, 10600]); });
test('atualizar o saldo com o mesmo valor não muda a história', () => { const p = rico(), antes = pontos(p).map((x) => x.slice(0, 5)); p.app.abrir({ k: 'saldo', valor: '' }); p.campo('Quanto tem', '11000'); p.salvar(); mesmos(pontos(p).map((x) => x.slice(0, 5)), antes); mesmos(pontos(p).map((x) => x[5]), [true, true, false]); });
test('patrimônio de hoje bate com o saldo do painel e com as caixinhas', () => { const p = rico(), x = p.contas.patrimonioEm(HOJE); mesmos([x.conta, x.caixas], [p.contas.saldoHoje().saldo, p.contas.totalCaixa(p.app.state.caixas[0], Infinity)]); });
test('patrimônio: tela, mês escolhido e estimativa explicada', () => {
  const p = rico(); p.ir('patrimonio'); ok.equal(p.texto('h1'), 'Você tem R$ 10.600,00'); ok.equal(p.texto('.abertura p'), 'R$ 2.700,00 a mais que no fim de novembro.'); mesmos(todos(p, '.faixa b'), ['R$ 11.000,00', 'R$ 200,00', '\u2212 R$ 600,00', '+ R$ 5.400,00']); ok.match(p.texto('.bloco .nota'), /^Hoje: R\$ 10\.600,00\. Conta/); p.documento.todos('.pat-meses button')[0].click(); ok.match(p.texto('.bloco .nota'), /No fim de outubro de 2026: R\$ 5\.200,00, estimado/); ok.match(p.texto('.faixa'), /Desde o fim de outubro, estimado/); ok.match(p.texto('.pat-nota'), /antes do saldo que você informou em 1 de dezembro/); ok.ok(p.documento.querySelector('.patrimonio .antes').getAttribute('d')); mesmos(todos(p, '.coluna b').filter(Boolean), ['2.700', '2.700']); ok.match(p.texto('.por-caixa'), /ReservaR\$ 200,00R\$ 200,00 a mais que no fim de outubro/);
});
test('patrimônio: sem saldo, no primeiro mês e no vermelho', () => {
  const p = com({ saldo: null }); p.ir('patrimonio'); ok.equal(p.texto('h1'), 'Quanto você tem hoje?'); p.tocar('Informar saldo'); p.campo('Quanto tem', '500'); p.salvar(); ok.equal(p.texto('h1'), 'Você tem R$ 500,00'); ok.match(p.texto(), /O gráfico começa quando este mês terminar/); ok.match(p.texto(), /ainda não tem caixinhas/);
  const q = com({ itens: [compra('x', 'Moto', 9000, '2026-12-10', 'credito')], saldo: { valor: 1000, data: '2026-11-01', em: 1 } }); q.ir('patrimonio'); ok.equal(q.texto('h1'), 'Faltam R$ 8.000,00 para cobrir o cartão'); ok.equal(q.documento.todos('.grade').length > 2, true);
});
test('patrimônio: a estimativa para onde os lançamentos deixam de explicar o saldo', () => {
  const p = com({ itens: [renda('s', 'Salário', 3000, '2026-08-05')], saldo: { valor: 7000, data: '2026-12-10', em: 1.7e12 } }); mesmos(pontos(p).map((x) => [x[0], x[1], x[5]]), [['10-31', 1000, true], ['11-30', 4000, true], ['12-30', 7000, false]], 'em setembro daria -2000'); p.ir('patrimonio'); ok.match(p.texto('.pat-nota'), /começa em outubro porque, antes disso, os lançamentos não explicam o saldo/); ok.match(p.texto('.faixa'), /Desde o fim de outubro, estimado\+ R\$ 6\.000,00/); mesmos(p.documento.todos('.coluna').map((b) => /estimada/.test(b.getAttribute('class'))), [true, true]);
  const q = com({ itens: [renda('s', 'Salário', 3000, '2026-08-05')], saldo: { valor: 100, data: HOJE, em: 1.7e12 } }); q.ir('patrimonio'); ok.equal(q.contas.patrimonio(12).length, 1); ok.match(q.texto('.vazio'), /não explicam o saldo que você informou/);
  const r = com({ itens: [gasto('a', 'Lazer', 900, '2026-12-20')], saldo: { valor: 500, data: '2026-11-01', em: 1 } }); mesmos(pontos(r).map((x) => x[1]), [500, -400], 'negativo depois do saldo informado é de verdade e continua');
});
test('análises com valores ocultos não mostram dinheiro', () => { const p = rico(); p.app.configurar({ ocultar: true }); for (const t of ['mes', 'evolucao', 'patrimonio']) { p.ir(t); ok.doesNotMatch(p.texto() + p.documento.todos('[aria-label]').map((e) => e.getAttribute('aria-label')).join(), /\d\.\d{3}|\d,\d\d/, t); } });

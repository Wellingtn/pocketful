'use strict';
/* Valor pago, fatura em partes, fechamento do cartão, estorno, pausa e recebimento. */
const { test } = require('node:test'), ok = require('node:assert/strict');
const { abrir, mesmos } = require('./apoio/pagina'), { DEZ, HOJE, renda, fixa, compra, cartao, usar } = require('./apoio/dados');
const conta = { saldo: { valor: 1000, data: '2026-12-01', em: 1.7e12 }, pagoDesde: '2026-12-01', caixas: [] };
const com = (dados, estado) => usar(abrir(), { ...conta, ...dados }, estado), saldo = (p) => p.contas.saldoHoje().saldo, desp = (p, m = DEZ) => p.contas.tot(m).desp;
const cartoes = (p) => { const [c] = p.app.state.cartoes; return p.app.abrirFatura(c, DEZ); }, falta = (p, m = DEZ) => p.contas.fatura(p.app.state.cartoes[0], m).falta, pagar = (p, nome) => p.linha(nome).querySelector('.situacao-pg').click();
const reabre = (p) => mesmos(abrir({ guardado: Object.fromEntries(p.memoria) }).dados(), p.dados());
const duas = () => [compra('a', 'TV', 300, '2026-12-05', 'credito'), compra('b', 'Tênis', 100, '2026-12-10', 'credito')];

test('conta paga com outro valor: o mês conta o que foi pago, os próximos não mudam', () => {
  const p = com({ itens: [fixa('l', 'Luz', 100, '2026-12-10')] }, { tela: 'lancamentos' }); pagar(p, 'Luz'); p.campo('Quanto pagou', '112,50'); ok.match(p.texto('.janela'), /O previsto era R\$ 100,00.*os próximos não mudam/); p.salvar();
  mesmos([saldo(p), desp(p), desp(p, DEZ + 1)], [887.5, 112.5, 100]); ok.match(p.linha('Luz').textContent, /previsto R\$.100,00/); reabre(p);
});
test('parcela paga com juros não muda as outras', () => {
  const p = com({ itens: [compra('t', 'TV', 1200, '2026-12-02', 'pix', 12)] }, { tela: 'lancamentos' }); pagar(p, 'TV'); p.campo('Quanto pagou', '110'); p.salvar();
  mesmos([saldo(p), desp(p), desp(p, DEZ + 1), desp(p, DEZ + 11)], [890, 110, 100, 100]); reabre(p);
});
test('total corrigido depois de pagar: o que falta é dividido entre as parcelas em aberto, e a soma fecha', () => {
  const p = com({ itens: [compra('t', 'TV', 1200, '2026-12-02', 'pix', 12)] }, { tela: 'lancamentos' }); pagar(p, 'TV'); p.salvar(); p.app.editarItem(p.app.state.itens[0]); p.campo('Valor total', '1000'); p.salvar();
  const l = Array.from({ length: 12 }, (_, k) => desp(p, DEZ + k)); mesmos([l[0], l[1], Math.round(l.reduce((a, b) => a + b) * 100)], [100, 81.81, 100000]); ok.equal(saldo(p), 900);
});
test('corrigir a compra não pode contradizer o que já foi pago', () => {
  const p = com({ itens: [compra('t', 'TV', 300, '2026-10-02', 'pix', 3)] }), abre = () => p.app.editarItem(p.app.state.itens[0]); mesmos(p.contas.quitadas(p.app.state.itens[0]).map((q) => q.v), [100, 100]);
  abre(); p.campo('Valor total', '150'); p.salvar(); ok.match(p.erro(), /Já foram quitados R\$ 200,00/); p.campo('Valor total', '260'); p.salvar(); ok.equal(desp(p), 60); abre(); p.campo('Quantos meses', '2'); p.salvar(); ok.match(p.erro(), /somando R\$ 200,00/); p.tocar('Fechar');
  p.ir('lancamentos'); pagar(p, 'TV'); p.salvar(); abre(); p.campo('Quantos meses', '2'); p.salvar(); ok.match(p.erro(), /A parcela 3 já foi paga/);
});
test('fatura: uma parte, depois o resto', () => {
  const p = com({ itens: duas() }); cartoes(p)(); p.campo('Quanto pagou', '150'); ok.match(p.texto('.janela'), /Ficam faltando R\$ 250,00/); p.salvar(); mesmos([saldo(p), falta(p), desp(p)], [850, 250, 400]);
  ok.equal(p.contas.contasAPagar('2027-01-31')[0].valor, 250); ok.equal(p.contas.previsto('2027-01-31').saldo, 600); reabre(p);
  cartoes(p)(); p.salvar(); mesmos([saldo(p), falta(p), desp(p), p.contas.contasAPagar('2027-01-31').length], [600, 0, 400, 0]); reabre(p);
  p.app.setState({ itens: [...p.app.state.itens, { ...p.app.state.itens[0], id: 'c', nome: 'Livro', valor: 50, data: '2026-12-20' }] }); ok.equal(falta(p), 50, 'compra nova na mesma fatura deve só ela');
});
test('fatura com desconto divide o desconto; com juros, cria a despesa', () => {
  const p = com({ itens: duas() }); cartoes(p)(); p.campo('Quanto pagou', '380'); p.tocar('Foi desconto'); p.salvar(); mesmos([saldo(p), falta(p), desp(p), p.contas.ocorr(DEZ).map((x) => x.valor)], [620, 0, 380, [285, 95]]); reabre(p);
  p.tocar('Desfazer'); cartoes(p)(); p.campo('Quanto pagou', '430'); ok.match(p.texto('.janela'), /R\$ 30,00 de juros/); p.salvar(); mesmos([saldo(p), falta(p), desp(p)], [570, 0, 430]); ok.ok(p.contas.ocorr(DEZ).some((x) => x.i.nome.startsWith('Juros da fatura'))); reabre(p);
  cartoes(p)(); p.tocar('Ainda não paguei'); mesmos([saldo(p), falta(p), desp(p), p.app.state.itens.length], [1000, 400, 400, 2], 'os juros somem junto');
});
test('mudar uma fatura já paga refaz o pagamento, sem somar', () => { const p = com({ itens: duas() }); cartoes(p)(); p.salvar(); cartoes(p)(); ok.equal(p.texto('.janela h2'), 'Pagamento'); p.campo('Quando pagou', '2026-12-29'); p.salvar(); mesmos([saldo(p), p.app.state.movimentos.filter((v) => v.tipo === 'fatura').length, p.app.state.movimentos.find((v) => v.tipo === 'fatura').data], [600, 1, '2026-12-29']); });
test('compra paga dentro da fatura abre a fatura inteira em Lançamentos', () => { const p = com({ itens: duas() }); cartoes(p)(); p.salvar(); p.ir('lancamentos'); pagar(p, 'Tênis'); ok.match(p.texto('.alvo'), /Fatura Banco Aurora de dezembro/); });
test('fechamento: a compra depois dele cai na fatura seguinte', () => {
  const p = com({ cartoes: [{ ...cartao(), vence: 5 }], itens: [compra('a', 'Antes', 100, '2026-12-24', 'credito'), compra('b', 'No dia', 30, '2026-12-25', 'credito'), compra('d', 'Virada', 200, '2026-11-26', 'credito')] }); p.app.setState({ cartoes: p.app.state.cartoes.map((c) => ({ ...c, fecha: 25 })) });
  const f = (m) => { const t = p.contas.fatura(p.app.state.cartoes[0], m); return [t.total, t.vence]; }; mesmos([f(DEZ - 1), f(DEZ), f(DEZ + 1)], [[0, '2026-12-05'], [300, '2027-01-05'], [30, '2027-02-05']]); mesmos([desp(p, DEZ - 1), desp(p)], [200, 130], 'o mês da despesa é o da compra');
  const g = (fecha, vence, m, d) => p.contas.mesDaFatura({ fecha, vence }, m, d) - DEZ; mesmos([g(1, 8, DEZ, 28), g(3, 28, DEZ, 2), g(3, 28, DEZ, 3), g(31, 10, DEZ + 2, 27), g(31, 10, DEZ + 2, 28), g(0, 8, DEZ, 28)], [0, -1, 0, 2, 3, 0]);
});
test('formulário do cartão confere vencimento e fechamento', () => { const p = com({}); p.ir('cartoes', 'c1'); p.tocar('Editar cartão'); p.campo('Dia do fechamento', '8'); p.salvar(); ok.match(p.erro(), /no mesmo dia/); p.campo('Dia do fechamento', '1'); p.salvar(); ok.equal(p.app.state.cartoes[0].fecha, 1); reabre(p); });
test('estorno: as parcelas em aberto somem e o que voltou entra como receita', () => {
  const p = com({ itens: [compra('t', 'TV', 1200, '2026-12-02', 'pix', 12)] }, { tela: 'lancamentos' }); pagar(p, 'TV'); p.salvar(); p.app.editarItem(p.app.state.itens[0]); p.tocar('Estornar ou excluir'); ok.match(p.texto('.janela'), /Você pagou R\$ 100,00/); p.campo('Quanto voltou', '150'); p.salvar(); ok.match(p.erro(), /não pode passar do que foi pago/); p.campo('Quanto voltou', '100'); p.salvar();
  mesmos([saldo(p), desp(p), p.contas.tot(DEZ).renda, desp(p, DEZ + 1), p.contas.contasAPagar('2027-12-31').length], [1000, 100, 100, 0, 0]); ok.match(p.linha('Estorno de TV').textContent, /voltou para a conta/); reabre(p);
  p.app.editarItem(p.app.state.itens[0]); p.tocar('Desfazer estorno'); mesmos([saldo(p), desp(p, DEZ + 1)], [900, 100]);
});
test('estorno na fatura abate o que falta pagar, sem mexer na conta', () => {
  const p = com({ itens: duas(), }); cartoes(p)(); p.salvar(); p.app.setState({ itens: [...p.app.state.itens, { ...p.app.state.itens[1], id: 'c', nome: 'Livro', valor: 80, data: '2026-12-20' }] }); p.app.editarItem(p.app.state.itens[1]); p.tocar('Estornar'); p.salvar();
  mesmos([saldo(p), falta(p), p.contas.tot(DEZ).renda], [600, 0, 100]); reabre(p);
});
test('cancelar compra que ainda não foi paga', () => { const p = com({ itens: [compra('t', 'TV', 1200, '2026-12-02', 'credito', 12)] }); p.app.editarItem(p.app.state.itens[0]); p.tocar('Estornar ou excluir'); ok.match(p.texto('.janela'), /é só cancelar.*Cancelar compra/); p.salvar(); mesmos([saldo(p), desp(p), p.app.state.movimentos.length], [1000, 0, 0]); });
test('pausar, retomar e encerrar uma conta fixa', () => {
  const p = com({ itens: [fixa('g', 'Academia', 90, '2026-10-05')] }), meses = () => [0, 1, 2].map((n) => desp(p, DEZ + n)), abre = (m) => { p.app.setState({ mes: m }); p.app.editarItem(p.app.state.itens[0]); p.tocar('Pausar ou excluir'); };
  abre(DEZ + 1); p.tocar('Pausar'); p.app.salvar(); mesmos(meses(), [90, 0, 0]); p.ir('fixas'); ok.match(p.texto('.paradas'), /AcademiaPausada desde janeiro/); reabre(p);
  p.app.setState({ mes: DEZ + 2 }); p.tocar('Retomar'); ok.match(p.texto('.janela'), /Janeiro em diante volta a entrar/, 'em Fixas não há mês escolhido: vale o da pausa'); p.app.fechar(); abre(DEZ + 2); ok.match(p.texto('.janela'), /Fevereiro em diante volta a entrar/); p.app.salvar(); mesmos(meses(), [90, 0, 90]);
  abre(DEZ + 2); p.tocar('Encerrar'); p.app.salvar(); mesmos(meses(), [90, 0, 0]); abre(DEZ); ok.match(p.texto('.janela'), /Janeiro em diante|Dezembro em diante/); p.app.salvar(); ok.ok(meses()[2] === 90 || meses()[1] === 90); reabre(p);
});
test('conta fixa que mudou de valor: retomar e excluir valem para a conta inteira, sem duplicar', () => {
  const p = com({ itens: [fixa('g', 'Academia', 90, '2026-10-05')] }), abre = (m, k = 0) => { p.app.setState({ mes: m }); p.app.editarItem(p.app.state.itens[k]); }; abre(DEZ + 1); p.campo('Descrição', 'Academia nova'); p.campo('Valor', '100'); p.salvar(); mesmos([desp(p), desp(p, DEZ + 1)], [90, 100]);
  abre(DEZ - 1); p.tocar('Pausar ou excluir'); ok.ok(!p.texto('.janela').includes('Retomar')); p.tocar('Encerrar'); ok.match(p.texto('.janela'), /a partir de dezembro\. O valor marcado para janeiro é descartado/); p.app.salvar(); mesmos([desp(p), desp(p, DEZ + 1)], [0, 0]); abre(DEZ); p.tocar('Pausar ou excluir'); p.app.salvar(); mesmos([desp(p), desp(p, DEZ + 1), desp(p, DEZ + 2)], [90, 90, 90]);
  abre(DEZ); p.tocar('Pausar ou excluir'); p.tocar('Apagar tudo'); p.app.salvar(); mesmos([p.app.state.itens.length, p.app.state.movimentos.length, saldo(p)], [0, 0, 1000]);
  const v4 = com({ itens: [fixa('x', 'Luz', 80, '2026-10-05', 'pix', { fim: DEZ - 1 }), fixa('y', 'Luz', 95, '2026-12-05')] }); mesmos(v4.contas.cadeia(v4.app.state.itens[0]).map((i) => i.id), ['x', 'y'], 'reconhece os pedaços da versão antiga');
});
test('salário: entra sozinho, aceita outro valor e pode ainda não ter caído', () => {
  const p = com({ itens: [renda('s', 'Salário', 3000, '2026-12-05')] }, { tela: 'lancamentos' }); ok.equal(saldo(p), 4000); pagar(p, 'Salário'); ok.equal(p.texto('.janela h2'), 'Recebimento'); p.campo('Quanto recebeu', '2850,75'); p.salvar(); mesmos([saldo(p), p.contas.tot(DEZ).renda, p.contas.tot(DEZ + 1).renda], [3850.75, 2850.75, 3000]);
  pagar(p, 'Salário'); p.tocar('Ainda não recebi'); mesmos([saldo(p), p.linha('Salário').querySelector('.situacao-pg').textContent], [1000, 'Marcar recebido']); ok.equal(p.contas.previsto('2026-12-31').saldo, 4000, 'o que falta receber entra na previsão'); reabre(p);
  pagar(p, 'Salário'); p.campo('Quando recebeu', '2026-12-28'); p.salvar(); mesmos([saldo(p), p.app.state.itens[0].pendentes], [4000, {}]);
});
test('o que acontece sozinho é registrado uma vez, mesmo abrindo dias depois', () => {
  const p = com({ itens: [renda('s', 'Salário', 3000, '2026-12-05'), compra('x', 'Show', 80, '2027-01-03', 'pix')] }); ok.equal(saldo(p), 4000); const q = abrir({ agora: '2027-02-06T09:00:00', guardado: Object.fromEntries(p.memoria) }); ok.equal(saldo(q), 9920, 'dois salários e o show');
  const n = q.app.state.movimentos.length; q.app.registrarDia(); q.app.setState({ itens: [...q.app.state.itens] }); const r = abrir({ agora: '2027-02-06T10:00:00', guardado: Object.fromEntries(q.memoria) }); mesmos([q.app.state.movimentos.length, r.app.state.movimentos.length, saldo(r)], [n, n, 9920]);
});
test('corrigir uma compra à vista corrige o pagamento dela', () => { const p = com({ itens: [compra('x', 'Mercado', 50, '2026-12-10')] }); p.app.editarItem(p.app.state.itens[0]); p.campo('Valor', '65'); p.campo('Data', '2026-12-12'); p.salvar(); mesmos([saldo(p), desp(p), p.app.state.movimentos.map((v) => v.data)], [935, 65, ['2026-12-12']]); p.app.editarItem(p.app.state.itens[0]); p.app.muda({ forma: 'credito' }); p.salvar(); mesmos([saldo(p), falta(p)], [1000, 65], 'no crédito, espera a fatura'); });
test('uma previsão só: painel e simulação mostram o mesmo número', () => {
  const p = com({ itens: [renda('s', 'Salário', 3000, '2026-10-05'), fixa('a', 'Aluguel', 1000, '2026-10-10'), ...duas()], caixas: [{ id: 'r', nome: 'Reserva', valor: 200, inicio: DEZ, ajustes: [], feitos: {} }] }); const fim = p.contas.previsto('2027-01-31').saldo; ok.equal(p.contas.projetar(false, { diaADia: false, guardar: true })[1].fim, fim); ok.equal(p.texto('.previsto strong'), p.limpo(p.pegar('real')(fim))); 
});
test('valores ficam guardados em centavos inteiros', () => { const p = com({ itens: [compra('x', 'Café', 7.35, '2026-12-10'), compra('t', 'TV', 1000, '2026-12-02', 'credito', 3)] }); const d = JSON.parse(p.memoria.get('pocketful')); mesmos([d.formato, d.itens[0].valor, d.movimentos[0].valor, d.saldo.valor], [7, 735, 735, 100000]); ok.ok(!/"valor":\d+\.\d/.test(p.memoria.get('pocketful'))); });
test('pagamento repetido em um backup é separado', () => { const p = com({ itens: [compra('x', 'Café', 10, '2026-12-10')] }), d = JSON.parse(p.memoria.get('pocketful')); d.movimentos.push({ ...d.movimentos[0], id: 'outro' }); const q = abrir({ guardado: { pocketful: d } }); mesmos([saldo(q), q.app.state.separados.map((x) => x.motivo)], [990, ['pagamento repetido']]); });
test('converter e voltar à moeda de antes devolve os centavos', () => { const p = com({ itens: [compra('x', 'X', 10.03, '2026-12-10')] }), antes = p.dados(); p.app.trocarMoeda({ para: 'USD', cotacao: '5,5', inversa: true }, 0, ok.fail); ok.equal(p.app.state.itens[0].valor, 1.82); p.app.escolherMoeda('BRL'); mesmos(p.dados(), antes); });
test('apagar tudo leva também as cópias antigas', () => { const p = abrir({ guardado: { 'controle-de-gastos': { itens: [compra('a', 'Bom', 50, '2026-12-03')], cartoes: [cartao()], caixas: [] } } }); ok.ok(p.memoria.has('controle-de-gastos')); p.app.abrir({ k: 'apagar' }); p.app.salvar(); mesmos([p.memoria.has('controle-de-gastos'), p.app.state.itens.length], [false, 0]); });

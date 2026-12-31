'use strict';
/* Dados de versões antigas: convertidos em outra chave, conferidos, e a antiga nunca é tocada. */
const { test } = require('node:test'), ok = require('node:assert/strict');
const { abrir, mesmos } = require('./apoio/pagina'), { DEZ, HOJE, renda, fixa, compra, cartao, caixinha, pago } = require('./apoio/dados');
const ANTIGA = 'controle-de-gastos', NOVA = 'pocketful', t = (dia, hora = 12) => new Date(2026, 11, dia, hora).getTime();
const v4 = (dados) => ({ itens: [], cartoes: [cartao()], caixas: [], moeda: 'BRL', pagoDesde: '2026-12-20', saldo: { valor: 1000, data: '2026-12-15', em: t(15) }, ...dados });
const abre = (dados, mais) => abrir({ guardado: { [ANTIGA]: v4(dados) }, ...mais }), saldo = (p) => p.contas.saldoHoje().saldo, mov = (p, tipo) => p.app.state.movimentos.filter((v) => v.tipo === tipo);

test('o que já tinha acontecido vira movimento, com a mesma data, origem e valor', () => {
  const p = abre({ itens: [renda('s', 'Salário', 3000, '2026-11-20'), fixa('l', 'Luz', 100, '2026-12-22', 'pix', { pagos: { [DEZ]: { data: '2026-12-23', origem: 'outros', nota: 'Vale', em: t(23) } } }), fixa('a', 'Aluguel', 900, '2026-12-25'), compra('m', 'Mercado', 50, '2026-12-18', 'dinheiro')] });
  mesmos(mov(p, 'receita').map((v) => [v.chave, v.data, v.valor]), [[String(DEZ - 1), '2026-11-20', 3000], [String(DEZ), '2026-12-20', 3000]]); mesmos(mov(p, 'pagamento').map((v) => [v.item, v.data, v.origem, v.nota, v.valor]), [['l', '2026-12-23', 'outros', 'Vale', 100], ['m', '2026-12-18', 'conta', '', 50]]);
  ok.equal(saldo(p), 3950); ok.ok(p.contas.contasAPagar('2026-12-31').some((c) => c.nome === 'Aluguel')); ok.match(p.app.state.aviso, /formato novo/);
});
test('"ainda não paguei" continua valendo', () => { const p = abre({ itens: [compra('m', 'Boleto', 50, '2026-12-16', 'pix', 1, { pagos: { [DEZ]: { aberta: true } } })] }); mesmos([saldo(p), p.contas.contasAPagar(HOJE).length], [1000, 1]); });
test('depósitos: os que contavam no saldo continuam contando, e os outros não', () => {
  const p = abre({ caixas: [caixinha('r', 'Reserva', 200, { inicio: DEZ - 2, ajustes: [{ de: DEZ - 1, ate: DEZ - 1, valor: 150 }], feitos: { [DEZ - 2]: true, [DEZ - 1]: t(28), [DEZ]: t(29) }, retiradas: [{ id: 'x', data: '2026-12-29', valor: 30, destino: 'conta', nota: '', em: t(29, 13) }] })] });
  mesmos([saldo(p), p.contas.totalCaixa(p.app.state.caixas[0], Infinity), mov(p, 'deposito').map((v) => v.valor)], [830, 520, [200, 150, 200]]);
});
test('parcela antecipada com desconto e na fatura', () => {
  const p = abre({ itens: [compra('t', 'TV', 1200, '2026-12-05', 'credito', 12, { pagas: { 10: { data: '2026-12-28', valor: 90, naFatura: false, em: t(28) }, 11: { data: '2026-12-28', valor: 95, naFatura: true, em: t(28, 14) } } })] });
  mesmos([saldo(p), p.contas.tot(DEZ).desp, p.contas.fatura(p.app.state.cartoes[0], DEZ).falta, p.contas.tot(DEZ + 1).desp], [910, 285, 195, 100]);
});
test('a chave antiga fica idêntica, e a nova é usada dali em diante', () => {
  const dados = v4({ itens: [compra('m', 'Mercado', 50, '2026-12-18')] }), p = abrir({ guardado: { [ANTIGA]: dados } }); p.app.setState({ itens: [] }); mesmos(JSON.parse(p.memoria.get(ANTIGA)), dados); const q = abrir({ guardado: Object.fromEntries(p.memoria) }); mesmos([q.app.state.itens.length, q.app.state.aviso], [0, '']);
});
test('sem espaço para as duas cópias: para antes de gravar e entrega os dados', () => {
  const dados = v4({ itens: [compra('m', 'Mercado', 50, '2026-12-18')] }), p = abrir({ guardado: { [ANTIGA]: dados }, cheio: true, tolerar: true }); ok.equal(p.falha.message, 'espaço'); ok.match(p.texto('#app'), /Seus dados estão guardados.*Baixar meus dados/); ok.ok(!p.memoria.has(NOVA));
  p.documento.querySelector('#app button').click(); mesmos(JSON.parse(p.baixados[0].conteudo), dados);
});
test('totais que não batem param a conversão', () => { const p = abrir(); ok.throws(() => { p.ctx.entrada = JSON.stringify(v4({ itens: [renda('s', 'Salário', 3000, '2026-11-20')] })); p.pegar("Calculo4.prototype.tot = () => ({ renda: 1, desp: 0, guard: 0 }); conferir(JSON.parse(entrada))"); }, /migração/); });
test('dados de uma versão mais nova: não abre nem grava por cima', () => { const p = abrir({ guardado: { [NOVA]: { formato: 8, itens: [] } }, tolerar: true }); ok.equal(p.falha.message, 'versão nova'); mesmos(JSON.parse(p.memoria.get(NOVA)), { formato: 8, itens: [] }); });
test('data de corte no futuro, por relógio errado, não trava a abertura', () => { const p = abre({ pagoDesde: '2027-08-01', itens: [fixa('l', 'Luz', 100, '2026-12-22')] }); ok.equal(p.app.state.pagoDesde, HOJE); });
test('backup de qualquer versão antiga pode ser restaurado', async () => { const p = abrir(); await p.app.restaurar({ target: { files: [{ text: async () => JSON.stringify({ app: ANTIGA, versao: 4, ...v4({ itens: [compra('m', 'Mercado', 50, '2026-12-18')] }) }) }], value: '' } }); mesmos([p.app.state.aviso, saldo(p)], ['Backup restaurado', 950]); });
test('ids repetidos ganham outro, para os pagamentos não se misturarem', () => { const p = abre({ itens: [compra('m', 'A', 50, '2026-12-18'), compra('m', 'B', 70, '2026-12-18')] }); mesmos([new Set(p.app.state.itens.map((i) => i.id)).size, saldo(p)], [2, 880]); });

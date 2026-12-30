'use strict';
const { test } = require('node:test'), ok = require('node:assert/strict');
const { abrir, igual, mesmos } = require('./apoio/pagina'), { DEZ, HOJE, renda, fixa, compra, cartao, caixinha, pago, usar } = require('./apoio/dados');
const com = (dados, estado) => usar(abrir(), dados, estado), valores = (p, nome, m) => p.contas.ocorr(m).filter((x) => x.i.nome === nome).map((x) => x.valor);

test('parcelas: a última leva a sobra e a soma bate com o total', () => {
  const p = com({}), dividir = (valor, n) => Array.from({ length: n }, (_, k) => p.contas.valorDaParcela({ valor, parcelas: n }, k)), soma = (l) => Math.round(l.reduce((a, b) => a + b, 0) * 100) / 100;
  mesmos(dividir(100, 3), [33.33, 33.33, 33.34]);
  for (const [v, n] of [[0.05, 12], [0.01, 2], [99999999.99, 120], [1234.56, 7], [10, 3]]) ok.equal(soma(dividir(v, n)), v);
});
test('datas: dia 31 cai no último dia, também em ano bissexto', () => {
  const p = com({ itens: [fixa('f', 'Conta', 10, '2027-01-31')] }), dia = (a, m) => p.contas.ocorr(a * 12 + m - 1)[0].dia;
  mesmos([dia(2027, 2), dia(2027, 4), dia(2028, 2), dia(2027, 12)], [28, 30, 29, 31]);
});
test('parcelas atravessam a virada do ano e acabam no mês certo', () => {
  const p = com({ itens: [compra('t', 'TV', 300, '2026-11-30', 'credito', 3)] });
  mesmos([DEZ - 2, DEZ - 1, DEZ, DEZ + 1, DEZ + 2].map((m) => valores(p, 'TV', m).length), [0, 1, 1, 1, 0]);
});
test('parcelamento longo: 120 vezes', () => {
  const p = com({ itens: [compra('t', 'Terreno', 120000, '2026-12-01', 'pix', 120)] });
  mesmos([valores(p, 'Terreno', DEZ + 119), valores(p, 'Terreno', DEZ + 120)], [[1000], []]);
});
test('resultado do mês separa fixas, parcelas e compras de momento', () => {
  const T = igual(com({ itens: [renda('s', 'Salário', 3000, '2026-10-05'), renda('p', 'Pix', 200, '2026-12-24', 'momento'), fixa('a', 'Aluguel', 1000, '2026-10-10'), compra('t', 'TV', 1200, '2026-12-15', 'credito', 12), compra('m', 'Mercado', 400, '2026-12-15')] }).contas.tot(DEZ));
  mesmos([T.renda, T.desp, T.fixa, T.parcela, T.momento, T.guard, T.res], [3200, 1500, 1000, 100, 400, 200, 1700]);
});
test('saldo: só desconta o que foi pago com a conta', () => {
  const p = com({ saldo: { valor: 1000, data: '2026-12-01', em: 1.7e12 }, pagoDesde: '2026-12-01', itens: [renda('s', 'Salário', 3000, '2026-12-05'), fixa('a', 'Aluguel', 900, '2026-12-10', 'pix', { pagos: { [DEZ]: pago('2026-12-10') } }), fixa('l', 'Luz', 100, '2026-12-12', 'pix', { pagos: { [DEZ]: pago('2026-12-12', 'outros') } }), fixa('i', 'Internet', 80, '2026-12-20')] });
  ok.equal(p.contas.movimento(HOJE).saldo, 3100);
});
test('saldo previsto inclui o que falta receber e pagar, uma vez só', () => {
  const p = com({ itens: [renda('s', 'Salário', 3000, '2026-10-05'), fixa('a', 'Aluguel', 1000, '2026-10-10'), compra('t', 'TV', 1200, '2026-12-15', 'credito', 12)] });
  mesmos(['2026-12-31', '2027-01-07', '2027-01-08', '2027-01-31', '2027-02-28'].map((d) => p.contas.movimento(d, true).saldo), [2000, 5000, 4900, 3900, 5800]);
});
test('pagar a fatura mexe no saldo, mas não na despesa do mês', () => {
  const p = com({ itens: [compra('t', 'TV', 1200, '2026-12-15', 'credito', 12), compra('n', 'Tênis', 300, '2026-12-16', 'credito')] }), antes = p.contas.tot(DEZ).desp, [fatura] = p.contas.contasAPagar('2027-01-31');
  mesmos([fatura.nome, fatura.vence, fatura.valor], ['Fatura Banco Aurora de dezembro', '2027-01-08', 400]);
  p.app.setState({ itens: p.contas.marcar(fatura.alvos, pago()) });
  mesmos([p.contas.tot(DEZ).desp, p.contas.movimento(HOJE).saldo, p.contas.contasAPagar('2027-01-31').length], [antes, 1600, 0]);
});
test('crédito sem dia de vencimento avisa que a fatura não tem data', () => {
  const p = com({ cartoes: [cartao('c1', 'Banco Aurora', 0)], itens: [compra('t', 'Tênis', 300, '2026-12-15', 'credito')] });
  ok.equal(p.contas.movimento('2027-01-31', true).semVencimento, true); ok.equal(p.contas.contasAPagar('2027-01-31')[0].vence, '');
});
test('antecipar: a parcela sai do mês dela e entra no do pagamento, com desconto', () => {
  const p = com({ itens: [compra('t', 'TV', 1200, '2026-12-15', 'credito', 12, { pagas: { 10: { data: HOJE, valor: 90, naFatura: false, em: 7 }, 11: { data: HOJE, valor: 90, naFatura: false, em: 7 } } })] });
  mesmos([valores(p, 'TV', DEZ), valores(p, 'TV', DEZ + 9), valores(p, 'TV', DEZ + 10)], [[100, 180], [100], []]);
  ok.equal(p.contas.movimento(HOJE).saldo, 2000, 'a marca é antiga, então já estava no saldo informado');
});
test('caixinha: plano muda por um mês, por alguns ou para sempre', () => {
  const c = caixinha('r', 'Reserva', 100, { ajustes: [{ de: DEZ + 1, ate: DEZ + 1, valor: 50 }, { de: DEZ + 2, ate: DEZ + 3, valor: 70 }, { de: DEZ + 5, ate: null, valor: 300 }] }), p = com({ caixas: [c] });
  mesmos([0, 1, 2, 3, 4, 5, 6].map((n) => p.contas.plano(p.app.state.caixas[0], DEZ + n)), [100, 50, 70, 70, 100, 300, 300]);
});
test('caixinha: guardado é o que entrou menos retiradas e contas pagas com ela', () => {
  const p = com({ caixas: [caixinha('r', 'Reserva', 200, { retiradas: [{ id: 'x', data: HOJE, valor: 30, destino: 'conta', nota: '', em: 2e12 }, { id: 'y', data: HOJE, valor: 20, destino: 'outros', nota: '', em: 2e12 }] })], itens: [compra('m', 'Mercado', 50, HOJE, 'pix', 1, { pagos: { [DEZ]: pago(HOJE, 'caixa:r') } })] });
  ok.equal(p.contas.totalCaixa(p.app.state.caixas[0], Infinity), 100); ok.equal(p.contas.movimento(HOJE).saldo, 2030, 'só a retirada para a conta volta ao saldo');
});
test('muitas somas seguidas não acumulam erro de centavo', () => {
  const p = com({}), cent = p.pegar('cent'); let a = 0, b = 0, r = 7;
  for (let i = 0; i < 20000; i++) { r = (r * 16807) % 2147483647; const c = r % 500000; a = cent(a + c / 100); b += c; }
  ok.equal(Math.round(a * 100), b);
});

'use strict';
/* O que já aconteceu não muda quando o cadastro muda. Cada teste nasceu de uma falha encontrada na auditoria da versão 2.4.1. */
const { test } = require('node:test'), ok = require('node:assert/strict');
const { abrir, mesmos } = require('./apoio/pagina'), { DEZ, HOJE, renda, fixa, compra, caixinha, pago, usar } = require('./apoio/dados');
const conta = { saldo: { valor: 1000, data: '2026-12-01', em: 1.7e12 }, pagoDesde: '2026-12-01', caixas: [] };
const com = (dados) => usar(abrir(), { ...conta, ...dados }), saldo = (p) => p.contas.saldoHoje().saldo, paga = (d) => ({ pagos: { [DEZ]: pago(d) } });
const editar = (p, campos) => { p.app.editarItem(p.app.state.itens[0]); p.app.muda(campos); p.app.salvar(); ok.equal(p.erro(), ''); }, excluir = (p) => { const l = p.app.perigos(p.app.state.f, DEZ); l[l.length - 1].pick(); };
const cheia = () => com({ caixas: [caixinha('r', 'Reserva', 200, { feitos: { [DEZ]: 2e12 } })] });

test('mudar o plano não muda o depósito já feito', () => { const p = cheia(); p.app.abrir({ k: 'valor', cx: 'r', m: DEZ, valor: '300', escopo: 'sempre', n: '3' }); p.app.salvar(); mesmos([p.contas.totalCaixa(p.app.state.caixas[0], Infinity), saldo(p)], [200, 800]); });
test('mudar o valor de uma conta fixa não muda o que já foi pago', () => { const p = com({ itens: [fixa('l', 'Luz', 100, '2026-09-05', 'pix', paga('2026-12-05'))] }); editar(p, { valor: '150' }); ok.equal(saldo(p), 900); });
test('corrigir o total da compra não muda a parcela paga', () => { const p = com({ itens: [compra('t', 'TV', 1200, '2026-12-02', 'pix', 12, paga('2026-12-02'))] }); editar(p, { valor: '2400' }); ok.equal(saldo(p), 900); });
test('mudar o número de parcelas não muda a parcela paga', () => { const p = com({ itens: [compra('t', 'TV', 1200, '2026-12-02', 'pix', 12, paga('2026-12-02'))] }); editar(p, { parc: '6' }); ok.equal(saldo(p), 900); });
test('novo salário não muda o que já caiu neste mês', () => { const p = com({ itens: [renda('s', 'Salário', 3000, '2026-12-05')] }); editar(p, { valor: '3500' }); ok.equal(saldo(p), 4000); });
test('excluir caixinha com dinheiro não muda o saldo da conta', () => { const p = cheia(); p.app.abrir({ k: 'caixa', id: 'r', nome: 'Reserva', valor: '' }); excluir(p); ok.match(p.texto('.janela'), /Tem R\$ 200,00 guardados/); p.tocar('Outros'); p.app.salvar(); ok.equal(saldo(p), 800); ok.equal(p.app.caixasAtivas().length, 0);
  p.tocar('Desfazer'); p.app.abrir({ k: 'caixa', id: 'r', nome: 'Reserva', valor: '' }); excluir(p); p.app.salvar(); ok.equal(saldo(p), 1000, 'só volta quando a pessoa escolhe a conta'); });
test('excluir conta fixa já paga não devolve o dinheiro', () => { const p = com({ itens: [fixa('l', 'Luz', 100, '2026-09-05', 'pix', paga('2026-12-05'))] }); p.app.editarItem(p.app.state.itens[0]); excluir(p); p.tocar('Encerrar'); p.app.salvar(); ok.equal(saldo(p), 900); mesmos([p.contas.ocorr(DEZ).length, p.contas.ocorr(DEZ + 1).length], [1, 0]);
  p.tocar('Desfazer'); p.app.editarItem(p.app.state.itens[0]); excluir(p); p.tocar('Apagar tudo'); p.app.salvar(); ok.equal(saldo(p), 1000, 'apagar tudo é uma escolha à parte'); });
test('excluir cartão mantém a fatura em aberto', () => { const p = com({ itens: [compra('t', 'TV', 1200, '2026-12-02', 'credito', 12), compra('n', 'Tênis', 300, '2026-12-03', 'credito')] }), ver = () => p.contas.contasAPagar('2027-01-31').map((c) => c.nome + ' ' + c.vence), antes = ver(); p.app.abrir({ k: 'cartao', id: 'c1', nome: 'Banco Aurora', cor: '#6B2FA0', img: '', vence: '8' }); excluir(p); mesmos(ver(), antes); });
test('a origem do pagamento continua com nome depois de excluir a caixinha', () => { const p = cheia(); p.app.abrir({ k: 'caixa', id: 'r', nome: 'Reserva', valor: '' }); excluir(p); p.app.salvar(); ok.match(p.contas.nomeOrigem('caixa:r'), /Reserva/); });
test('depósito atrasado sai do saldo no dia em que foi feito', () => {
  const p = com({ caixas: [caixinha('r', 'Reserva', 200, { inicio: DEZ - 2, feitos: {} })] }); p.app.depositar(p.app.state.caixas[0], DEZ - 1); ok.match(p.texto('.janela h2'), /Depósito de novembro/); p.salvar(); mesmos([saldo(p), p.contas.tot(DEZ - 1).guard], [800, 200]);
  p.tocar('Desfazer'); p.app.depositar(p.app.state.caixas[0], DEZ - 1); p.campo('Quando depositou', '2026-11-20'); p.salvar(); ok.equal(saldo(p), 1000, 'feito antes do saldo informado, já estava nele');
});
test('desfazer volta só a última ação, sem apagar a anterior nem a seguinte', () => {
  const p = com({ itens: [compra('x', 'Pneu', 50, '2026-12-05', 'dinheiro')], caixas: [caixinha('r', 'Reserva', 200, { feitos: {} })] }); p.app.editarItem(p.app.state.itens[0]); excluir(p); ok.equal(p.app.state.itens.length, 0); p.ir('investimentos', 'r'); p.tocar('Marcar depósito'); ok.equal(saldo(p), 800);
  p.tocar('Desfazer'); mesmos([p.app.state.itens.length, saldo(p)], [0, 1000]);
  p.app.avisa('algo', { itens: [...p.app.state.itens] }, true); p.app.setState({ caixas: [...p.app.state.caixas] }); ok.equal(p.app.state.volta, null, 'mudança sem aviso também encerra o desfazer');
});
test('um registro com problema não impede os outros de abrir', () => { const p = abrir({ guardado: { 'controle-de-gastos': { itens: [compra('a', 'Bom', 50, '2026-12-03'), { ...compra('b', 'Ruim', 50, '2026-12-03'), valor: 0 }], cartoes: [], caixas: [] } } }); ok.equal(p.app.state.itens.length, 1); ok.equal(p.app.state.separados[0].registro.nome, 'Ruim'); p.ir('configuracoes', 'dados'); ok.match(p.texto(), /1 registro e deixou de lado.*Ruim/); });
test('backup de uma versão mais nova é recusado com aviso', async () => { const p = com({}); await p.app.restaurar({ target: { files: [{ text: async () => JSON.stringify({ versao: 99, itens: [], cartoes: [], caixas: [] }) }], value: '' } }); ok.match(p.app.state.aviso, /versão mais nova/); });
test('data que não existe é recusada', () => { const p = com({ itens: [compra('x', 'X', 50, '2027-02-31'), compra('y', 'Y', 50, '2028-02-29')] }); mesmos([p.app.state.itens.map((i) => i.nome), p.app.state.separados.length], [['Y'], 1]); });
test('desconto extremo não perde parcelas ao reabrir', () => { const p = com({ itens: [compra('t', 'TV', 1200, '2026-12-02', 'pix', 12)] }); p.app.abrir({ k: 'antecipar', item: 't', data: HOJE, marcadas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], tiradas: [], valor: '0,06', saida: 'hora' }); p.app.salvar(); const q = abrir({ guardado: Object.fromEntries(p.memoria) }); ok.equal(Object.keys(q.app.state.itens[0].pagas).length, 11); });

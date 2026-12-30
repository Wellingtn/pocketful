'use strict';
const { test } = require('node:test'), ok = require('node:assert/strict');
const { abrir, igual, mesmos } = require('./apoio/pagina'), { DEZ, HOJE, renda, fixa, compra, usar } = require('./apoio/dados');
const itens = () => [renda('s', 'Salário', 3000, '2026-10-05'), fixa('a', 'Aluguel', 1000, '2026-10-10'), compra('t', 'TV', 1200, '2026-12-15', 'credito', 12), compra('f', 'Sofá', 600, '2026-10-20', 'pix', 6), compra('n', 'Fone', 200, '2026-12-05', 'pix', 2), compra('m', 'Mercado', 400, '2026-12-15')];
const abre = (estado, dados) => usar(abrir(), { itens: itens(), ...dados }, estado), saldo = (p) => p.contas.saldoHoje().saldo, valor = (p, nome, m) => p.contas.ocorr(m).filter((x) => x.i.nome === nome).map((x) => x.valor);
const situacao = (p, nome) => p.linha(nome).querySelector('.situacao-pg'), pagar = (p, nome) => situacao(p, nome).click(), parcelas = (p) => p.documento.todos('.janela .talao button'), quais = (p) => p.documento.todos('[aria-labelledby=quais-parcelas] button');
const reabre = (p) => mesmos(igual(abrir({ guardado: Object.fromEntries(p.memoria) }).dados()), p.dados());

test('marcar conta fixa como paga e voltar atrás', () => {
  const p = abre(); p.tocar('Marcar Aluguel como pago'); ok.equal(p.texto('.janela h2'), 'Marcar como pago'); p.salvar(); ok.equal(saldo(p), 1000); ok.ok(!p.texto('.contas').includes('Aluguel'));
  p.app.setState({ mes: DEZ + 1 }); p.ir('lancamentos'); pagar(p, 'Aluguel'); ok.equal(p.texto('.janela h2'), 'Pagamento'); p.tocar('Ainda não paguei'); ok.equal(saldo(p), 2000); reabre(p);
});
test('pagar com a caixinha exige dinheiro nela; pagar com outros não mexe no saldo', () => {
  const p = abre(); p.tocar('Marcar Aluguel como pago'); p.escolher('origem', 'Reserva'); p.salvar(); ok.equal(p.erro(), 'A caixinha Reserva tem só R$ 200,00.');
  p.escolher('origem', 'Outros'); p.campo('De onde veio', 'Vale'); p.salvar(); ok.equal(saldo(p), 2000); ok.equal(p.app.state.movimentos.find((v) => v.item === 'a' && v.chave === String(DEZ + 1)).nota, 'Vale');
  p.tocar('Desfazer'); ok.ok(p.texto('.contas').includes('Aluguel'));
});
test('pagamento no futuro é recusado', () => { const p = abre(); p.tocar('Marcar Aluguel como pago'); p.campo('Quando pagou', '2027-01-02'); p.salvar(); ok.match(p.erro(), /não pode ser no futuro/); });
test('fatura inteira pela página do cartão', () => {
  const p = abre(); p.ir('cartoes', 'c1'); ok.match(p.texto('.fatura'), /Fatura de dezembro.*R\$ 100,00.*Vence em 8 de janeiro/); p.tocar('Marcar como paga'); ok.equal(quais(p).length, 0); p.salvar();
  ok.match(p.texto('.fatura'), /Paga em 30 de dezembro, com saldo em conta/); ok.equal(saldo(p), 1900);
});
test('nova despesa: à vista já nasce paga, e dá para dizer que não', () => {
  const p = abre(); p.app.novoItem('despesa')(); p.campo('Descrição', 'Padaria'); p.campo('Valor', '20'); p.salvar(); ok.equal(saldo(p), 1980);
  p.app.novoItem('despesa')(); p.campo('Descrição', 'Boleto'); p.campo('Valor', '70'); p.ligar('Já foi pago', false); p.salvar(); ok.equal(saldo(p), 1980); ok.match(p.texto('.contas'), /BoletoVence hoje/);
  p.app.novoItem('despesa', 'fixa')(); p.campo('Descrição', 'Luz'); p.campo('Valor', '90'); p.ligar('Já foi pago', true); p.escolher('origem', 'Reserva'); p.salvar(); ok.equal(saldo(p), 1980); ok.equal(p.contas.totalCaixa(p.app.state.caixas[0], Infinity), 110);
});
test('parcelas: só esta', () => { const p = abre({ tela: 'lancamentos' }); pagar(p, 'TV'); mesmos(quais(p).map((b) => b.textContent), ['Só esta', 'Algumas', 'Todas']); p.salvar(); mesmos([saldo(p), valor(p, 'TV', DEZ), valor(p, 'TV', DEZ + 1)], [1900, [100], [100]]); ok.equal(situacao(p, 'TV').textContent, 'Pago'); });
test('parcelas: algumas', () => {
  const p = abre({ tela: 'lancamentos' }); pagar(p, 'TV'); quais(p)[1].click(); ok.equal(parcelas(p).length, 12); parcelas(p)[1].click(); parcelas(p)[2].click(); ok.match(p.texto('.alvo'), /TV, 3 parcelasR\$ 300,00/); p.salvar();
  mesmos([saldo(p), valor(p, 'TV', DEZ), valor(p, 'TV', DEZ + 1), valor(p, 'TV', DEZ + 2), valor(p, 'TV', DEZ + 3)], [1700, [100, 200], [], [], [100]]); reabre(p);
  pagar(p, 'Parcela 1 de 12'); quais(p)[1].click(); mesmos(parcelas(p).slice(0, 4).map((b) => b.disabled), [true, true, true, false]); p.salvar(); ok.equal(p.erro(), 'Toque nas parcelas que foram pagas.');
});
test('parcelas: todas, com desconto, e desfazer', () => {
  const p = abre({ tela: 'lancamentos' }), antes = p.dados().itens; pagar(p, 'TV'); quais(p)[2].click(); p.campo('Quanto pagou no total', '100'); p.salvar(); ok.match(p.erro(), /precisa passar de R\$ 100,00/);
  p.campo('Quanto pagou no total', '1000'); ok.match(p.texto('.janela'), /A compra fica quitada.*Desconto de R\$ 200,00/); p.salvar();
  mesmos([saldo(p), valor(p, 'TV', DEZ), valor(p, 'TV', DEZ + 5)], [1000, [100, 900], []]); ok.ok(!p.contas.contasAPagar('2027-12-31').some((c) => c.alvos.some((a) => a.id === 't'))); reabre(p);
  p.tocar('Desfazer'); mesmos([saldo(p), p.dados().itens], [2000, antes]);
});
test('parcelas adiantadas voltam aos meses delas com "Ainda não paguei"', () => {
  const p = abre({ tela: 'lancamentos' }); pagar(p, 'Sofá'); quais(p)[2].click(); p.salvar(); mesmos([saldo(p), valor(p, 'Sofá', DEZ)], [1700, [100, 300]]);
  pagar(p, 'Parcelas 4 a 6'); ok.equal(quais(p).length, 0); p.tocar('Ainda não paguei'); mesmos([saldo(p), valor(p, 'Sofá', DEZ), valor(p, 'Sofá', DEZ + 3)], [2000, [100], [100]]);
});
test('parcelas atrasadas ficam no mês delas', () => {
  const p = abre({ tela: 'lancamentos' }, { pagoDesde: '2026-11-01' }); pagar(p, 'Sofá'); quais(p)[1].click(); parcelas(p)[1].click(); ok.ok(!p.texto('.janela').includes('Quanto pagou no total')); p.salvar();
  mesmos([valor(p, 'Sofá', DEZ - 1), valor(p, 'Sofá', DEZ), saldo(p)], [[100], [100], 1800]);
});
test('a pergunta das parcelas só aparece onde faz sentido', () => {
  const p = abre({ tela: 'lancamentos' }); for (const n of ['Aluguel', 'Mercado']) { pagar(p, n); ok.equal(quais(p).length, 0, n); p.tocar('Fechar'); }
  p.app.setState({ mes: DEZ + 1 }); pagar(p, 'Fone'); ok.equal(quais(p).length, 0, 'última parcela'); p.tocar('Fechar'); p.app.setState({ mes: DEZ }); p.ir('painel'); p.tocar('Marcar Sofá como pago'); ok.equal(quais(p).length, 3);
});
test('retirar da caixinha: para a conta, para outros, tudo e excluir', () => {
  const p = abre(); p.ir('investimentos', 'r'); p.tocar('Retirar dinheiro'); p.campo('Quanto vai', '300'); p.salvar(); ok.equal(p.erro(), 'A caixinha tem só R$ 200,00.');
  p.campo('Quanto vai', '50'); p.salvar(); mesmos([p.texto('.guardado'), saldo(p)], ['R$ 150,00', 2050]);
  p.tocar('Retirar dinheiro'); p.tocar('Retirar tudo'); p.tocar('Outros'); p.campo('Para onde', 'Viagem'); p.salvar(); mesmos([p.texto('.guardado'), saldo(p)], ['R$ 0,00', 2050]); ok.match(p.texto('.saidas'), /Foi para Viagem/); reabre(p);
});
test('antecipar pela janela própria, na próxima fatura', () => {
  const p = abre(); p.app.anteciparDe(p.app.state.itens.find((i) => i.id === 't'))(); parcelas(p)[11].click(); p.tocar('Sai na próxima fatura'); p.campo('Quanto pagou', '95'); p.salvar();
  mesmos([valor(p, 'TV', DEZ), valor(p, 'TV', DEZ + 11), saldo(p)], [[100, 95], [], 2000]); ok.equal(p.contas.contasAPagar('2027-01-31').find((c) => c.nome.startsWith('Fatura')).valor, 195);
});

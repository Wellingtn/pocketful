'use strict';
const { test } = require('node:test'), ok = require('node:assert/strict');
const { abrir, mesmos } = require('./apoio/pagina'), { DEZ, renda, fixa, compra, usar } = require('./apoio/dados');
const abre = (dados) => usar(abrir(), { itens: [renda('s', 'Salário', 3000, '2026-10-05'), fixa('a', 'Aluguel', 1000, '2026-10-10'), compra('t', 'TV', 1200, '2026-12-15', 'credito', 12), compra('m1', 'Mercado', 300, '2026-10-15'), compra('m2', 'Mercado', 500, '2026-11-15'), compra('m3', 'Mercado', 400, '2026-12-15')], ...dados });
const fim = (p, com) => p.contas.projetar(com).map((x) => x.fim), sim = (p, x) => p.app.mudarSim(x);

test('seis meses: o fim de um é o começo do outro', () => { const p = abre(), l = p.contas.projetar(false); mesmos(fim(p, false), [2000, 3900, 5800, 7700, 9600, 11500]); l.slice(1).forEach((x, i) => ok.equal(x.ini, l[i].fim)); });
test('dia a dia e caixinhas entram só quando ligados', () => { const p = abre(); ok.equal(p.contas.mediaDoDia(), 400); sim(p, { diaADia: true }); ok.equal(fim(p, false)[1], 3487.1); sim(p, { guardar: true }); ok.equal(fim(p, false)[1], 3287.1); });
test('entrada, gasto, parcelado e fixo simulados, sem tocar nos dados', () => {
  const p = abre(), antes = JSON.stringify([p.dados().itens, p.dados().caixas]); p.tocar('Previsto para'); ok.equal(p.texto('h1'), 'Em janeiro dá para pagar tudo');
  p.tocar('Entrar dinheiro'); p.campo('Descrição', 'Freela'); p.campo('Valor', '500'); p.campo('Quando entra', '2027-01-15'); p.salvar(); mesmos([fim(p, true)[1], fim(p, false)[1]], [4400, 3900]);
  p.tocar('Ter um gasto'); p.campo('Descrição', 'Viagem'); p.campo('Valor', '2500'); p.campo('Quando sai', '2027-01-03'); p.salvar(); ok.equal(p.texto('h1'), 'Em janeiro dá, mas aperta no dia 3');
  p.ligar('Considerar Viagem', false); ok.equal(p.texto('h1'), 'Em janeiro dá para pagar tudo'); p.ligar('Considerar Viagem', true);
  p.tocar('Ter um gasto'); p.campo('Descrição', 'Moto'); p.campo('Valor', '6000'); p.tocar('Parcelado'); p.campo('Em quantas', '6'); p.campo('Quando sai', '2027-01-10'); p.salvar(); mesmos(fim(p, true).slice(1, 3), [900, 1800]);
  p.tocar('Ter um gasto'); p.campo('Descrição', 'Aluguel novo'); p.campo('Valor', '1000'); p.tocar('Todo mês'); p.campo('Quando sai', '2027-01-10'); p.salvar(); ok.equal(p.texto('h1'), 'Em janeiro faltam R$ 100,00');
  ok.equal(JSON.stringify([p.dados().itens, p.dados().caixas]), antes); ok.equal(p.dados().sim.lista.length, 4);
});
test('antecipar na simulação economiza e livra os meses certos', () => {
  const p = abre(); p.ir('simulacao'); p.tocar('Antecipar parcelas'); p.documento.todos('[role=dialog] .pe-carne button')[0].click(); p.tocar('Parcela 11,'); p.tocar('Parcela 12,'); p.campo('Quando pagaria', '2027-01-20'); p.campo('Quanto pagaria', '180'); p.salvar();
  ok.equal(fim(p, true)[1], 3720); ok.match(p.texto('.hipoteses'), /2 parcelas por R\$ 180,00, em 20 de janeiro\. Livra de outubro a novembro de 2027 e economiza R\$ 20,00\./); mesmos(p.contas.ocorr(DEZ).filter((x) => x.i.id === 't').length, 1);
});
test('sem saldo informado, avisa que começa do zero', () => { const p = abre({ saldo: null }); p.ir('simulacao'); ok.match(p.texto(), /começa do zero/); ok.equal(fim(p, false)[1], 1900); });
test('editar uma hipótese abre com os dados dela e troca o valor', () => {
  const p = abre(); p.ir('simulacao'); p.tocar('Entrar dinheiro'); p.campo('Descrição', 'Freela'); p.campo('Valor', '500'); p.campo('Quando entra', '2027-01-15'); p.salvar(); p.documento.querySelector('.hipoteses .hip').click();
  ok.equal(p.texto('.janela h2'), 'Editar entrada simulada'); p.campo('Valor', '700'); p.salvar(); mesmos([p.app.state.sim.lista.length, fim(p, true)[1]], [1, 4600]);
});

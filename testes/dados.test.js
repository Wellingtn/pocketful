'use strict';
const { test } = require('node:test'), ok = require('node:assert/strict');
const { abrir, igual, mesmos } = require('./apoio/pagina'), { DEZ, HOJE, renda, fixa, compra, cartao, caixinha, usar } = require('./apoio/dados');
const cheio = () => usar(abrir(), { itens: [renda('s', 'Salário', 3000, '2026-10-05'), fixa('a', 'Aluguel', 1000, '2026-10-10'), compra('t', 'TV', 1200, '2026-12-15', 'credito', 12), compra('m', 'Mercado', 400.55, '2026-12-15')] });
const CHAVE = 'controle-de-gastos';

test('versão 1: sem moeda, saldo, categorias nem marca de pago', () => {
  const v1 = { itens: [{ id: 'a', kind: 'renda', tipo: 'fixa', nome: 'Salário', valor: 3000, cat: 'Salário', data: '2026-10-05', forma: 'pix', parcelas: 1, fim: null }, { id: 'b', kind: 'despesa', tipo: 'momento', nome: 'TV', valor: 1200, cat: 'Sala', data: '2026-12-15', forma: 'c9', parcelas: 12, fim: null }], cartoes: [{ id: 'c9', nome: 'Banco', cor: '#6B2FA0', img: '' }], caixas: [{ id: 'r', nome: 'Reserva', valor: 200, inicio: DEZ, ajustes: [], feitos: { [DEZ]: true } }] };
  const p = abrir({ guardado: { [CHAVE]: v1 } }), d = p.dados();
  mesmos([d.itens[1].forma, d.itens[1].banco, d.moeda, d.saldo, d.pagoDesde], ['credito', 'c9', 'BRL', null, HOJE]); ok.ok(d.cats.some((c) => c.nome === 'Sala'), 'categoria usada não se perde');
  ok.equal(JSON.parse(p.memoria.get('pocketful')).pagoDesde, HOJE, 'a data de corte é gravada logo'); mesmos(JSON.parse(p.memoria.get(CHAVE)), v1, 'a chave antiga não é tocada'); ok.ok(p.contas.contasAPagar(HOJE).every((c) => !c.vencida), 'o passado não aparece vencido');
});
test('versão 2.1: a forma guardava o cartão', () => { const p = abrir({ guardado: { [CHAVE]: { itens: [{ ...compra('x', 'Tênis', 90, '2026-12-01'), forma: 'c1', banco: undefined }], cartoes: [cartao()], caixas: [], moeda: 'BRL', pagoDesde: HOJE } } }); mesmos([p.dados().itens[0].forma, p.dados().itens[0].banco], ['credito', 'c1']); });
test('backup: baixar e restaurar devolve tudo igual', async () => {
  const p = cheio(), antes = p.dados(); p.app.baixar(); const [b] = p.baixados; ok.equal(b.nome, 'pocketful-backup-' + HOJE + '.json');
  const q = abrir(); await q.app.restaurar({ target: { files: [{ text: async () => b.conteudo }], value: 'x' } }); mesmos(igual(q.dados()), antes); ok.equal(q.app.state.aviso, 'Backup restaurado');
});
test('backup inválido não altera nada', async () => { const p = cheio(), antes = p.dados(); for (const t of ['{', '{}', '[]', '{"itens":[{"id":1}],"cartoes":[],"caixas":[]}']) { await p.app.restaurar({ target: { files: [{ text: async () => t }], value: '' } }); ok.match(p.app.state.aviso, /não é um backup válido/); } mesmos(p.dados(), antes); });
test('planilha: uma linha por cobrança e fórmulas neutralizadas', () => {
  const p = usar(abrir(), { itens: [compra('t', '=SOMA(1)', 300, '2026-11-15', 'credito', 3)] }); p.app.exportar(); const l = p.limpo(p.baixados[0].conteudo).split('\r\n');
  ok.equal(l.length, 3); ok.match(l[0], /Data";"Descrição/); ok.match(l[1], /"15\/11\/2026";"'=SOMA\(1\)"/); ok.match(l[2], /"2 de 3";"A pagar";"";"100,00"/);
});
test('moeda: converte tudo pela cotação e desfaz', () => {
  const p = cheio(), antes = p.dados(); p.app.trocarMoeda({ para: 'USD', cotacao: '5', inversa: true }, 0, ok.fail); const d = p.dados();
  mesmos([d.moeda, d.saldo.valor, d.itens[0].valor, d.itens[3].valor, d.caixas[0].valor], ['USD', 400, 600, 80.11, 40]); p.tocar('Desfazer'); mesmos(p.dados(), antes);
});
test('moeda sem centavos divide parcelas em inteiros', () => { const p = usar(abrir(), { moeda: 'JPY', itens: [compra('t', 'TV', 1000, '2026-12-15', 'credito', 3)] }); mesmos([0, 1, 2].map((k) => p.contas.valorDaParcela(p.app.state.itens[0], k)), [333, 333, 334]); });
test('valores digitados: vírgula, ponto e milhar', () => { const ler = abrir().pegar('lerValor'); mesmos(['1.234,56', '1234,5', '1.234', '12.5', 'R$ 10', '', 'abc'].map((t) => ler(t)), [1234.56, 1234.5, 1234, 12.5, 10, 0, 0]); });
test('editar conta fixa em mês posterior não muda os meses de antes', () => {
  const p = usar(abrir(), { itens: [fixa('a', 'Aluguel', 1000, '2026-10-10')] }); p.app.editarItem(p.app.state.itens[0]); p.campo('Valor', '1200'); p.salvar();
  mesmos([DEZ - 2, DEZ - 1, DEZ, DEZ + 1].map((m) => p.contas.tot(m).desp), [1000, 1000, 1000, 1200], 'dezembro já estava pago'); ok.match(p.app.state.aviso, /Dezembro já estava pago por R\$.1\.000,00/);
});
test('renomear categoria acompanha os lançamentos; a usada não pode ser excluída', () => {
  const p = cheio(); p.app.salvarCategoria({ kind: 'despesa', antes: 'Moradia', nome: 'Casa', ic: 'Moradia' }, 0, ok.fail); ok.ok(p.dados().itens.filter((i) => i.kind === 'despesa').every((i) => i.cat === 'Casa')); ok.equal(p.app.perigos({ k: 'categoria', kind: 'despesa', antes: 'Casa' }, DEZ).length, 0);
});
test('formulário recusa valor vazio, parcela no débito e dia de vencimento impossível', () => {
  const p = cheio(); p.app.novoItem('despesa')(); p.campo('Descrição', 'X'); p.salvar(); ok.match(p.erro(), /valor maior que zero/); p.campo('Valor', '10'); p.app.muda({ modo: 'parc', forma: 'debito', parc: '3' }); p.salvar(); ok.match(p.erro(), /só pode ser no Pix ou no crédito/); p.tocar('Fechar');
  p.app.novoCartao(); p.campo('Nome do cartão', 'Novo'); p.app.muda({ vence: '32' }); p.salvar(); ok.match(p.erro(), /vai de 1 a 31/);
});
test('sem espaço para gravar, avisa e pede backup', () => { const p = cheio(); p.armazem.cheio = true; p.app.setState({ mes: DEZ, itens: [...p.app.state.itens] }); p.armazem.cheio = false; ok.match(p.app.state.aviso, /Não consegui salvar/); });
test('duas abas: o que uma grava aparece na outra', () => { const p = cheio(), d = JSON.parse(p.memoria.get('pocketful')); d.itens = d.itens.slice(0, 1); p.janela.storage.forEach((f) => f({ key: 'pocketful', newValue: JSON.stringify(d) })); ok.equal(p.app.state.itens.length, 1); });

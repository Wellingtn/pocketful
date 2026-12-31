'use strict';
/* Do formato 4 (versões 1 a 2.5) para o 5. O que já tinha sido recebido, pago, depositado ou retirado vira movimento, com o valor que o app mostrava.
   A migração só vale se os totais de antes e de depois forem iguais. */
const auto = (item, chave) => 'auto:' + item + ':' + chave;

function migrar(bruto) {
  const separados = Array.isArray(bruto.separados) ? [...bruto.separados] : [], d = mapearValores(conferir4(bruto, separados), (v) => (v > 0 ? Math.max(cent(v), 1 / dinheiro.unidade) : cent(v))), velho = new Calculo4(d), h = hoje(), movimentos = [], pendentes = {};
  const marcados = d.itens.flatMap((i) => [...Object.keys(i.pagos).filter((k) => k[0] !== 'a').map(Number), ...Object.values(i.pagas).map((p) => mk(p.data))]);
  for (let m = Math.min(mk(h), ...d.itens.map((i) => mk(i.data))); m <= Math.max(mk(h), ...marcados); m++) velho.ocorr(m).forEach((x) => {
    const dia = iso(m, x.dia), base = { item: x.i.id, chave: x.chave, valor: x.valor };
    if (x.i.kind === 'renda') { if (dia <= h) movimentos.push({ id: auto(x.i.id, x.chave), tipo: 'receita', ...base, data: dia, origem: 'conta', nota: '', em: x.i.criado }); return; }
    const p = velho.situacaoDe(x), marca = x.i.pagos[x.chave];
    if (p.pago) movimentos.push({ id: marca && !marca.aberta ? 'v4:' + x.i.id + ':' + x.chave : auto(x.i.id, x.chave), tipo: 'pagamento', ...base, data: p.data, origem: p.origem, nota: p.nota || '', em: p.em });
    if (marca && marca.aberta) (pendentes[x.i.id] = pendentes[x.i.id] || {})[x.chave] = true;
  });
  /* Até a 2.5, um depósito só saía do saldo se tivesse sido marcado depois de informar o saldo e fosse do mês dele em diante. A data escolhida mantém isso. */
  d.caixas.forEach((c) => {
    Object.keys(c.feitos).forEach((k) => {
      const m = +k, t = c.feitos[k], s = d.saldo, contava = s && t !== true && t > s.em && m >= mk(s.data), quando = t === true ? '' : diaDoInstante(t), menor = (...l) => l.sort()[0];
      movimentos.push({ id: 'v4:' + c.id + ':' + k, tipo: 'deposito', caixa: c.id, mes: m, valor: velho.plano(c, m), data: contava ? (quando < s.data ? s.data : menor(quando, h)) : menor(iso(m, 31), h, s ? s.data : h), nota: '', em: contava ? t : 0 });
    });
    c.retiradas.forEach((x) => movimentos.push({ id: 'v4:' + x.id, tipo: 'retirada', caixa: c.id, valor: x.valor, data: x.data, destino: x.destino, nota: x.nota, em: x.em }));
  });
  const novo = {
    ...d, movimentos: semRepetir(movimentos), separados, sim: { ...d.sim, diaADia: false }, cartoes: d.cartoes.map((c) => ({ ...c, fecha: 0 })), orcamento: {}, saldosAntigos: [], caixas: d.caixas.map(({ feitos, retiradas, ...c }) => ({ ...c, meta: null })),
    itens: d.itens.map(({ pagos, ...i }) => ({ ...i, pendentes: pendentes[i.id] || {}, pausas: [], pagas: Object.fromEntries(Object.entries(i.pagas).map(([k, p]) => [k, { ...p, previsto: velho.valorDaParcela(i, +k) }])) }))
  };
  const dif = diferencas(velho, new Calculo(novo));
  if (dif.length) { const e = new Error('migração'); e.diferencas = dif; throw e; }
  return novo;
}
const diaDoInstante = (t) => { const x = new Date(t); return iso(x.getFullYear() * 12 + x.getMonth(), x.getDate()); };

/* Compara o que o app mostrava com o que vai mostrar: saldo, caixinhas, contas em aberto e cada mês, do primeiro lançamento a dois anos à frente. */
function diferencas(velho, novo) {
  const r = [], d = velho.dados, m0 = mk(hoje()), ver = (nome, a, b) => { if (Math.abs(a - b) * dinheiro.unidade > 0.5) r.push(nome + ': ' + cent(a) + ' virou ' + cent(b)); };
  if (d.saldo) ver('saldo', velho.movimento(hoje()).saldo, novo.saldoHoje().saldo);
  d.caixas.forEach((c, n) => ver('caixinha ' + c.nome, velho.totalCaixa(c, Infinity), novo.totalCaixa(novo.dados.caixas[n], Infinity)));
  const ate = iso(m0 + 24, 31); ver('contas em aberto', soma(velho.contasAPagar(ate), (c) => c.valor), soma(novo.contasAPagar(ate).filter((c) => !antigaDemais(c, d)), (c) => c.valor));
  for (let m = Math.min(m0, ...d.itens.map((i) => mk(i.data)), ...d.caixas.map((c) => c.inicio)); m <= m0 + 24; m++) { const a = velho.tot(m), b = novo.tot(m); ['renda', 'desp', 'guard'].forEach((k) => ver(k + ' de ' + nomeMes(m) + ' de ' + ano(m), a[k], b[k])); }
  if (novo.completar().length) r.push('movimentos faltando: ' + novo.completar().length);
  return r;
}
/* A lista antiga começava um mês antes da data de corte. O que a pessoa marcou como não pago antes disso não aparecia; agora aparece. */
const antigaDemais = (c, d) => c.mes < mk(d.pagoDesde) - 1;

'use strict';
/* Formato 4, usado até a versão 2.5. Este arquivo só serve para ler dados e backups antigos: confere os registros e refaz as contas
   do jeito que eram, para a migração comparar o antes e o depois. Não mude as regras daqui. */
class Calculo4 {
  constructor(dados) { this.dados = dados; }
  ocorr(m) {
    const r = [];
    this.dados.itens.forEach((i) => {
      const ini = mk(i.data), k = m - ini, dia = Math.min(+i.data.slice(8), diasNo(m));
      if (k < 0) return;
      if (i.tipo === 'fixa') { if (i.fim === null || m <= i.fim) r.push({ i, m, chave: String(m), dia, valor: i.valor, g: 'fixa', k }); return; }
      const pagas = i.pagas || {}, juntas = {};
      if (k < i.parcelas && !pagas[k]) r.push({ i, m, chave: String(m), dia, k, g: i.parcelas > 1 ? 'parcela' : 'momento', valor: this.valorDaParcela(i, k) });
      /* Parcela antecipada sai do mês dela e entra no mês em que foi paga. As que foram pagas juntas viram um lançamento só. */
      Object.keys(pagas).filter((j) => mk(pagas[j].data) === m).forEach((j) => { const p = pagas[j]; (juntas[p.data + p.em] = juntas[p.data + p.em] || { ante: p, ks: [], valor: 0 }).ks.push(+j); juntas[p.data + p.em].valor += p.valor; });
      Object.values(juntas).forEach((x) => r.push({ i, m, chave: 'a' + x.ante.em, dia: +x.ante.data.slice(8), k: x.ks[0], g: 'parcela', ...x, valor: cent(x.valor) }));
    });
    return r;
  }
  tot(m) {
    const o = this.ocorr(m), d = o.filter((x) => x.i.kind === 'despesa'), g = (n) => soma(d.filter((x) => x.g === n), (x) => x.valor);
    const renda = soma(o.filter((x) => x.i.kind === 'renda'), (x) => x.valor), desp = soma(d, (x) => x.valor);
    return { o, d, renda, desp, fixa: g('fixa'), parcela: g('parcela'), momento: g('momento'), guard: soma(this.dados.caixas.filter((c) => c.feitos[m]), (c) => this.plano(c, m)), res: cent(renda - desp) };
  }
  valorDaParcela(i, k) {
    const p = Math.floor(i.valor * dinheiro.unidade / i.parcelas + 1e-6) / dinheiro.unidade;
    return k === i.parcelas - 1 ? cent(i.valor - p * (i.parcelas - 1)) : p;
  }
  situacaoDe(x) {
    const s = this.dados, i = x.i, marca = (i.pagos || {})[x.chave], credito = i.forma === 'credito', cartao = credito && s.cartoes.find((c) => c.id === i.banco), proprio = iso(x.m, x.dia);
    const naHora = !marca && (x.ante ? !x.ante.naFatura : x.g === 'momento' && !credito), vence = !credito || (x.ante && !x.ante.naFatura) ? proprio : cartao && cartao.vence ? iso(x.m + 1, cartao.vence) : '';
    if (marca && !marca.aberta) return { vence, pago: true, data: marca.data, origem: marca.origem, nota: marca.nota, em: marca.em };
    if (naHora) return { vence, naHora, pago: proprio <= hoje(), data: proprio, origem: 'conta', em: x.ante ? x.ante.em : i.criado || 0 };
    if (!marca && (vence || iso(x.m + 1, 1)) < s.pagoDesde) return { vence, pago: true, data: vence || iso(x.m + 1, 1), origem: 'conta', em: 0 };
    return { vence, pago: false, vencida: !!vence && vence < hoje() };
  }
  valorDaChave(i, chave) {
    if (chave[0] === 'a') return cent(soma(Object.values(i.pagas || {}).filter((p) => 'a' + p.em === chave), (p) => p.valor));
    return i.tipo === 'fixa' ? i.valor : this.valorDaParcela(i, +chave - mk(i.data));
  }
  plano(c, m) { let v = c.valor; c.ajustes.forEach((a) => { if (m >= a.de && (a.ate === null || m <= a.ate)) v = a.valor; }); return v; }
  totalCaixa(c, ate) { return cent(soma(Object.keys(c.feitos).filter((m) => c.feitos[m] && +m <= ate), (m) => this.plano(c, +m)) - soma(this.saidasDaCaixa(c).filter((x) => mk(x.data) <= ate), (x) => x.valor)); }
  saidasDaCaixa(c) {
    const r = (c.retiradas || []).map((x) => ({ data: x.data, valor: x.valor, nome: x.destino === 'conta' ? 'Voltou para o saldo em conta' : 'Foi para ' + (x.nota || 'outros'), retirada: x.id }));
    this.dados.itens.forEach((i) => Object.entries(i.pagos || {}).forEach(([k, p]) => { if (p.origem === 'caixa:' + c.id) r.push({ data: p.data, valor: this.valorDaChave(i, k), nome: 'Pagou ' + i.nome, retirada: '' }); }));
    return r.sort((a, b) => (a.data < b.data ? 1 : -1));
  }
  contasAPagar(ate) {
    const s = this.dados, g = {};
    for (let m = mk(s.pagoDesde) - 1; m <= mk(ate); m++) this.ocorr(m).filter((x) => x.i.kind === 'despesa').forEach((x) => {
      const p = this.situacaoDe(x), cartao = x.i.forma === 'credito' && s.cartoes.find((c) => c.id === x.i.banco);
      if (p.pago || p.naHora || (p.vence || iso(m + 1, 31)) > ate) return;
      const k = cartao ? 'f' + cartao.id + '|' + m : x.i.id + '|' + x.chave;
      g[k] = g[k] || { nome: cartao ? 'Fatura ' + cartao.nome + ' de ' + nomeMes(m) : x.i.nome, vence: p.vence, vencida: p.vencida, valor: 0, alvos: [], cartao, i: x.i };
      g[k].valor = cent(g[k].valor + x.valor);
      g[k].alvos.push({ id: x.i.id, chave: x.chave });
    });
    return Object.values(g).sort((a, b) => (a.vence || '9') < (b.vence || '9') ? -1 : 1);
  }
  movimento(ate, prever) {
    const s = this.dados, { data, em } = s.saldo, r = { entrou: 0, saiu: 0, guardou: 0, voltou: 0, semVencimento: false }, dentro = (d, q) => d <= ate && (d > data || (d === data && q > em));
    const marcados = s.itens.flatMap((i) => Object.keys(i.pagos || {}).filter((k) => k[0] !== 'a').map(Number));
    for (let m = Math.min(mk(data), mk(s.pagoDesde), ...marcados) - 1; m <= Math.max(mk(ate), ...marcados); m++) this.ocorr(m).forEach((x) => {
      if (x.i.kind === 'renda') { if (dentro(iso(m, x.dia), x.i.criado)) r.entrou += x.valor; return; }
      const p = this.situacaoDe(x);
      if (p.pago || p.naHora) { if (p.origem === 'conta' && dentro(p.data, p.em)) r.saiu += x.valor; return; }
      if (!p.vence) r.semVencimento = true;
      if (prever && (p.vence || iso(m + 1, 31)) <= ate) r.saiu += x.valor;
    });
    s.caixas.forEach((c) => {
      Object.keys(c.feitos).forEach((m) => { if (c.feitos[m] !== true && c.feitos[m] > em && +m >= mk(data)) r.guardou += this.plano(c, +m); });
      (c.retiradas || []).forEach((x) => { if (x.destino === 'conta' && dentro(x.data, x.em)) r.voltou += x.valor; });
    });
    return { ...r, saldo: cent(s.saldo.valor + r.entrou + r.voltou - r.saiu - r.guardou) };
  }
}

/* Um registro com problema fica separado, com o motivo, e os outros seguem. */
function conferir4(d, separados) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.itens) || !Array.isArray(d.cartoes) || !Array.isArray(d.caixas)) throw new Error('formato');
  const txt = (v) => { if (typeof v !== 'string' || !v.trim()) throw new Error('texto'); return v; };
  const din = (v) => { if (typeof v !== 'number' || !(v > 0) || !isFinite(v)) throw new Error('valor'); return v; };
  const mes = (v) => { if (!Number.isInteger(v) || v < 24000 || v > 25300) throw new Error('mês'); return v; };
  const instante = (v) => (Number.isInteger(v) && v > 1e12 ? v : 0);
  const talvez = (v) => (v === null || v === undefined ? null : mes(v));
  const cada = (tipo, lista, ler) => lista.flatMap((registro) => { try { return [ler(registro)]; } catch (e) { separados.push({ tipo, motivo: e.message, registro }); return []; } });
  const itens = semRepetir(cada('lançamento', d.itens, (i) => {
    if (!['renda', 'despesa'].includes(i.kind) || !['fixa', 'momento'].includes(i.tipo) || !dataReal(i.data) || !Number.isInteger(i.parcelas) || i.parcelas < 1 || i.parcelas > 120) throw new Error('lançamento');
    return { id: txt(i.id), kind: i.kind, tipo: i.tipo, nome: txt(i.nome), valor: din(i.valor), cat: txt(i.cat), data: i.data, ...conferirPagamento({ ...i, forma: txt(i.forma) }), parcelas: i.parcelas, fim: talvez(i.fim), criado: instante(i.criado), pagas: conferirPagas4(i), pagos: conferirPagos4(i) };
  }));
  const cats = Array.isArray(d.cats) ? d.cats.filter((c) => c && typeof c.nome === 'string' && c.nome.trim()).map((c) => ({ kind: c.kind === 'renda' ? 'renda' : 'despesa', nome: txt(c.nome), ic: Object.hasOwn(ICONES, c.ic) ? c.ic : 'etiqueta' })) : [...CATS_PADRAO];
  itens.forEach((i) => { if (!cats.some((c) => c.kind === i.kind && c.nome === i.cat)) cats.push({ kind: i.kind, nome: i.cat, ic: 'etiqueta' }); });
  return {
    itens, cats, sim: conferirSim(d.sim), /* Com o relógio do aparelho errado, a data de corte podia ficar no futuro. */
    pagoDesde: dataReal(d.pagoDesde) && d.pagoDesde < hoje() ? d.pagoDesde : hoje(), moeda: MOEDAS.some((x) => x[0] === d.moeda) ? d.moeda : 'BRL',
    cartoes: semRepetir(cada('cartão', d.cartoes, (c) => { if (!COR.test(c.cor) || (c.img && !IMAGEM.test(c.img))) throw new Error('cartão'); return { id: txt(c.id), nome: txt(c.nome), cor: c.cor, img: c.img || '', vence: Number.isInteger(c.vence) && c.vence >= 1 && c.vence <= 31 ? c.vence : 0 }; })),
    saldo: d.saldo && typeof d.saldo.valor === 'number' && isFinite(d.saldo.valor) && DATA.test(d.saldo.data) ? { valor: d.saldo.valor, data: d.saldo.data, em: instante(d.saldo.em) } : null,
    caixas: semRepetir(cada('caixinha', d.caixas, (c) => {
      const feitos = {};
      Object.keys(c.feitos || {}).forEach((m) => { if (c.feitos[m]) feitos[mes(+m)] = instante(c.feitos[m]) || true; });
      return { id: txt(c.id), nome: txt(c.nome), valor: din(c.valor), inicio: mes(c.inicio), feitos, retiradas: (c.retiradas || []).map((x) => { if (!dataReal(x.data)) throw new Error('retirada'); return { id: txt(x.id), data: x.data, valor: din(x.valor), destino: x.destino === 'conta' ? 'conta' : 'outros', nota: typeof x.nota === 'string' ? x.nota : '', em: instante(x.em) }; }), ajustes: (c.ajustes || []).map((a) => ({ de: mes(a.de), ate: talvez(a.ate), valor: din(a.valor) })) };
    }))
  };
}
/* Parcelas antecipadas: { número da parcela: { data, valor, naFatura, em } }. Só vale para parcela que ainda ia vencer depois do mês do pagamento. */
function conferirPagas4({ pagas, parcelas, data }) {
  const r = {};
  Object.entries(pagas || {}).forEach(([k, p]) => {
    if (p && +k >= 0 && +k < parcelas && parcelas > 1 && DATA.test(p.data) && p.data >= data && mk(data) + +k > mk(p.data) && typeof p.valor === 'number' && p.valor >= 0 && isFinite(p.valor)) r[+k] = { data: p.data, valor: p.valor, naFatura: p.naFatura === true, em: Number.isInteger(p.em) ? p.em : 0 };
  });
  return r;
}
/* Marcas de pagamento: a chave é o mês da cobrança, ou "a" + instante para parcelas antecipadas juntas. Descarta as que não têm mais cobrança. */
function conferirPagos4({ pagos, tipo, parcelas, data, fim, pagas }) {
  const r = {}, ini = mk(data), ultimo = tipo === 'fixa' ? (fim === null || fim === undefined ? 1e9 : fim) : ini + parcelas - 1;
  Object.entries(pagos || {}).forEach(([k, p]) => {
    const existe = /^a\d+$/.test(k) ? Object.values(pagas || {}).some((x) => 'a' + x.em === k) : /^\d+$/.test(k) && +k >= ini && +k <= ultimo;
    if (!p || !existe) return;
    if (p.aberta === true) r[k] = { aberta: true };
    else if (DATA.test(p.data) && /^(conta|outros|caixa:.+)$/.test(p.origem)) r[k] = { data: p.data, origem: p.origem, nota: typeof p.nota === 'string' ? p.nota : '', em: Number.isInteger(p.em) ? p.em : 0 };
  });
  return r;
}

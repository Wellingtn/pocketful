'use strict';
/* Confere dados vindos do navegador ou de um backup. O formato atual é o 7: o 5 mais o orçamento, as metas e os saldos informados antes do atual.
   Do 4 para trás, os dados passam pela migração. */
const FORMATO = 7;
const COR = /^#[0-9a-f]{6}$/i, IMAGEM = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const ORIGEM = /^(conta|outros|caixa:.+)$/;
const SIM_VAZIA = { lista: [], diaADia: false, guardar: true };
const vazio = () => ({ itens: [], movimentos: [], cartoes: [], caixas: [], moeda: 'BRL', cats: CATS_PADRAO, saldo: null, saldosAntigos: [], pagoDesde: hoje(), sim: SIM_VAZIA, orcamento: {}, separados: [] });
const soDados = ({ itens, movimentos, cartoes, caixas, moeda, cats, saldo, saldosAntigos, pagoDesde, sim, orcamento, separados }) => ({ itens, movimentos, cartoes, caixas, moeda, cats, saldo, saldosAntigos, pagoDesde, sim, orcamento, separados });
const novoId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/* Dois registros com o mesmo id se confundiriam nos pagamentos, então o segundo ganha outro. */
const semRepetir = (l) => { const vistos = new Set(); return l.map((x) => { const id = vistos.has(x.id) ? novoId('x') : x.id; vistos.add(id); return id === x.id ? x : { ...x, id }; }); };

/* Aplica uma função a todos os valores em dinheiro. Serve para guardar em centavos, ler de volta e trocar de moeda. */
function mapearValores(d, f) {
  const parte = (o, ...campos) => { const r = { ...o }; campos.forEach((c) => { if (r[c] !== undefined && r[c] !== null) r[c] = f(r[c]); }); return r; }, todas = (o, g) => Object.fromEntries(Object.entries(o || {}).map(([k, x]) => [k, g(x)]));
  return {
    ...d, saldo: d.saldo && parte(d.saldo, 'valor'), ...(d.saldosAntigos ? { saldosAntigos: d.saldosAntigos.map((x) => parte(x, 'valor')) } : {}), itens: d.itens.map((i) => ({ ...parte(i, 'valor'), pagas: todas(i.pagas, (p) => parte(p, 'valor', 'previsto')) })),
    ...(d.movimentos ? { movimentos: d.movimentos.map((v) => ({ ...parte(v, 'valor', 'previsto'), ...(v.alvos ? { alvos: v.alvos.map((a) => parte(a, 'valor', 'previsto')) } : {}) })) } : {}),
    ...(d.orcamento ? { orcamento: todas(d.orcamento, (l) => l.map((x) => parte(x, 'valor'))) } : {}),
    caixas: d.caixas.map((c) => ({ ...parte(c, 'valor'), ...(c.meta ? { meta: parte(c.meta, 'valor') } : {}), ajustes: c.ajustes.map((a) => parte(a, 'valor')), ...(c.retiradas ? { retiradas: c.retiradas.map((x) => parte(x, 'valor')) } : {}) })), sim: { ...d.sim, lista: d.sim.lista.map((h) => parte(h, 'valor')) }
  };
}
/* No navegador e no backup, todo valor é um número inteiro de centavos (ou da menor unidade da moeda). */
const compactar = (d) => ({ app: 'pocketful', formato: FORMATO, ...mapearValores(soDados(d), (v) => Math.round(v * dinheiro.unidade)) });

/* Recebe dados de qualquer versão e devolve no formato atual. Um registro com problema não derruba os outros: vai para separados. */
function conferir(d) {
  if (!d || typeof d !== 'object') throw new Error('formato');
  if ((Number.isInteger(d.formato) && d.formato > FORMATO) || (Number.isInteger(d.versao) && d.versao > FORMATO)) throw new Error('versão nova');
  usarMoeda(MOEDAS.some((x) => x[0] === d.moeda) ? d.moeda : 'BRL', dinheiro.oculto);
  const pronto = d.formato >= 5 ? conferir5(d) : migrar(d);
  if (pronto.separados.length && !pronto.itens.length && !pronto.cartoes.length && !pronto.caixas.length) throw new Error('formato');
  return pronto;
}
function conferir5(d) {
  if (![d.itens, d.movimentos, d.cartoes, d.caixas].every(Array.isArray)) throw new Error('formato');
  const separados = Array.isArray(d.separados) ? d.separados.filter((x) => x && x.registro !== undefined) : [], erro = (t) => { throw new Error(t); };
  const txt = (v, t) => (typeof v === 'string' && v.trim() ? v : erro(t || 'sem nome')), dia = (v) => (dataReal(v) ? v : erro('data que não existe')), escolha = (v, l) => (l.includes(v) ? v : erro('tipo desconhecido'));
  const din = (v, zero) => (Number.isInteger(v) && (zero ? v >= 0 : v > 0) && v < 1e15 ? v : erro('valor inválido')), mes = (v) => (Number.isInteger(v) && v >= 24000 && v <= 25300 ? v : erro('mês inválido')), talvez = (v) => (v === null || v === undefined ? null : mes(v));
  const instante = (v) => (Number.isInteger(v) && v > 0 ? v : 0), diaDoMes = (v) => (Number.isInteger(v) && v >= 1 && v <= 31 ? v : 0), nota = (v) => (typeof v === 'string' ? v : '');
  const cada = (tipo, lista, ler) => semRepetir(lista.flatMap((registro) => { try { return [ler(registro)]; } catch (e) { separados.push({ tipo, motivo: e.message, registro }); return []; } }));
  const itens = cada('lançamento', d.itens, (i) => {
    const parcelas = Number.isInteger(i.parcelas) && i.parcelas >= 1 && i.parcelas <= 120 ? i.parcelas : erro('número de parcelas inválido'), pagas = {};
    Object.entries(i.pagas || {}).forEach(([k, p]) => { if (+k >= 0 && +k < parcelas && parcelas > 1 && dataReal(p.data) && p.data >= i.data) pagas[+k] = { data: p.data, valor: din(p.valor, true), previsto: din(p.previsto === undefined ? p.valor : p.previsto, true), naFatura: p.naFatura === true, em: instante(p.em) }; });
    return {
      id: txt(i.id), kind: escolha(i.kind, ['renda', 'despesa']), tipo: escolha(i.tipo, ['fixa', 'momento']), nome: txt(i.nome), valor: din(i.valor), cat: txt(i.cat, 'sem categoria'), data: dia(i.data), ...conferirPagamento({ ...i, forma: txt(i.forma) }), parcelas, fim: talvez(i.fim), criado: instante(i.criado), pagas,
      pendentes: Object.fromEntries(Object.entries(i.pendentes || {}).filter(([k, v]) => v && /^a?\d+$/.test(k)).map(([k]) => [k, true])), pausas: (i.pausas || []).map((p) => ({ de: mes(p.de), ate: talvez(p.ate) })),
      ...(i.arquivado ? { arquivado: true } : {}), ...(dataReal(i.cancelada) ? { cancelada: i.cancelada } : {}), ...(typeof i.juros === 'string' ? { juros: i.juros } : {}), ...(typeof i.segue === 'string' ? { segue: i.segue } : {}), ...(instante(i.lote) ? { lote: i.lote } : {})
    };
  });
  const cats = Array.isArray(d.cats) ? d.cats.filter((c) => c && typeof c.nome === 'string' && c.nome.trim()).map((c) => ({ kind: c.kind === 'renda' ? 'renda' : 'despesa', nome: c.nome, ic: Object.hasOwn(ICONES, c.ic) ? c.ic : 'etiqueta' })) : [...CATS_PADRAO];
  itens.forEach((i) => { if (!cats.some((c) => c.kind === i.kind && c.nome === i.cat)) cats.push({ kind: i.kind, nome: i.cat, ic: 'etiqueta' }); });
  const usadas = new Set();
  const movimentos = cada('movimento', d.movimentos, (v) => {
    const tipo = escolha(v.tipo, ['receita', 'pagamento', 'fatura', 'deposito', 'retirada', 'estorno']), r = { id: txt(v.id), tipo, data: dia(v.data), valor: din(v.valor, true), em: instante(v.em), nota: nota(v.nota), ...(instante(v.lote) ? { lote: v.lote } : {}) }, chave = (k) => (/^a?\d+$/.test(k) ? k : erro('cobrança desconhecida'));
    const unica = (item, k) => { const u = item + '|' + k; if (usadas.has(u)) erro('pagamento repetido'); usadas.add(u); };
    if (tipo === 'receita' || tipo === 'pagamento') { Object.assign(r, { item: txt(v.item), chave: chave(v.chave), origem: ORIGEM.test(v.origem) ? v.origem : 'conta' }); if (v.previsto !== undefined) r.previsto = din(v.previsto, true); unica(r.item, r.chave); }
    if (tipo === 'fatura') {
      Object.assign(r, { cartao: txt(v.cartao), mes: mes(v.mes), origem: ORIGEM.test(v.origem) ? v.origem : 'conta' });
      if (v.parcial) r.parcial = true; else { r.alvos = (v.alvos || []).map((a) => ({ item: txt(a.item), chave: chave(a.chave), valor: din(a.valor, true), previsto: din(a.previsto === undefined ? a.valor : a.previsto, true) })); r.alvos.forEach((a) => unica(a.item, a.chave)); r.quita = (v.quita || []).map((x) => txt(x)); }
    }
    if (tipo === 'deposito') Object.assign(r, { caixa: txt(v.caixa), mes: mes(v.mes), ...(v.extra ? { extra: true } : {}) });
    if (tipo === 'retirada') Object.assign(r, { caixa: txt(v.caixa), destino: v.destino === 'conta' ? 'conta' : 'outros' });
    if (tipo === 'estorno') { Object.assign(r, { item: txt(v.item), destino: escolha(v.destino, ['conta', 'fatura', 'outros']) }); if (r.destino === 'fatura') Object.assign(r, { cartao: txt(v.cartao), mes: mes(v.mes) }); }
    return r;
  });
  const umSaldo = (x) => (x && Number.isInteger(x.valor) && dataReal(x.data) ? { valor: x.valor, data: x.data, em: instante(x.em) } : null);
  const u = dinheiro.unidade, lidos = {
    itens, movimentos, cats, moeda: MOEDAS.some((x) => x[0] === d.moeda) ? d.moeda : 'BRL', pagoDesde: dataReal(d.pagoDesde) ? d.pagoDesde : hoje(), sim: conferirSim(d.sim), separados,
    orcamento: Object.fromEntries(Object.entries(d.orcamento || {}).filter(([k]) => cats.some((c) => c.kind === 'despesa' && c.nome === k)).map(([k, l]) => [k, cada('limite', Array.isArray(l) ? l.map((x, n) => ({ ...x, id: String(n) })) : [], (x) => ({ id: x.id, de: mes(x.de), ate: talvez(x.ate), valor: din(x.valor) })).map(({ id, ...x }) => x)]).filter(([, l]) => l.length)),
    saldo: umSaldo(d.saldo), saldosAntigos: (Array.isArray(d.saldosAntigos) ? d.saldosAntigos : []).map(umSaldo).filter(Boolean).sort((a, b) => (a.data < b.data ? -1 : 1)),
    cartoes: cada('cartão', d.cartoes, (c) => ({ id: txt(c.id), nome: txt(c.nome), cor: COR.test(c.cor) ? c.cor : erro('cor inválida'), img: !c.img || IMAGEM.test(c.img) ? c.img || '' : erro('imagem inválida'), vence: diaDoMes(c.vence), fecha: diaDoMes(c.fecha), ...(c.arquivado ? { arquivado: true } : {}) })),
    caixas: cada('caixinha', d.caixas, (c) => ({ id: txt(c.id), nome: txt(c.nome), valor: din(c.valor, true), inicio: mes(c.inicio), meta: c.meta ? { valor: din(c.meta.valor), prazo: talvez(c.meta.prazo) } : null, ajustes: (c.ajustes || []).map((a) => ({ de: mes(a.de), ate: talvez(a.ate), valor: din(a.valor, true) })), ...(c.arquivada ? { arquivada: true } : {}) }))
  };
  return { ...mapearValores(lidos, (v) => v / u), separados };
}
/* Hipóteses da simulação. São rascunho, então uma inválida é descartada em vez de recusar o arquivo. */
function conferirSim(s) {
  if (!s || !Array.isArray(s.lista)) return SIM_VAZIA;
  const bom = (v) => typeof v === 'number' && v > 0 && isFinite(v), lista = [];
  s.lista.forEach((h) => {
    if (!h || typeof h.id !== 'string' || !DATA.test(h.data) || !bom(h.valor)) return;
    const base = { id: h.id, tipo: h.tipo, valor: h.valor, data: h.data, on: h.on !== false };
    if (h.tipo === 'antecipar' && typeof h.item === 'string' && Array.isArray(h.ks) && h.ks.length && h.ks.every(Number.isInteger)) lista.push({ ...base, item: h.item, ks: h.ks, em: Number.isInteger(h.em) ? h.em : 1 });
    else if (h.tipo === 'lanc' && typeof h.nome === 'string' && h.nome.trim()) lista.push({ ...base, kind: h.kind === 'renda' ? 'renda' : 'despesa', nome: h.nome, repete: ['uma', 'mes', 'parc'].includes(h.repete) ? h.repete : 'uma', parcelas: Number.isInteger(h.parcelas) && h.parcelas >= 1 && h.parcelas <= 120 ? h.parcelas : 1 });
  });
  return { lista, diaADia: s.diaADia !== false, guardar: s.guardar !== false };
}

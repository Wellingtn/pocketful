'use strict';
/* Confere e converte dados de qualquer versão, venham do navegador ou de um backup. */
const COR = /^#[0-9a-f]{6}$/i, IMAGEM = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, DATA = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const SIM_VAZIA = { lista: [], diaADia: true, guardar: true };
const vazio = () => ({ itens: [], cartoes: [], caixas: [], moeda: 'BRL', cats: CATS_PADRAO, saldo: null, pagoDesde: hoje(), sim: SIM_VAZIA });
const soDados = ({ itens, cartoes, caixas, moeda, cats, saldo, pagoDesde, sim }) => ({ itens, cartoes, caixas, moeda, cats, saldo, pagoDesde, sim });
const novoId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/* Confere cada registro, porque um arquivo de backup pode ter sido editado ou estar incompleto.
   Moeda, categorias, saldo e vencimento não existiam na versão 1, então faltarem não é erro. */
function conferir(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.itens) || !Array.isArray(d.cartoes) || !Array.isArray(d.caixas)) throw new Error('formato');
  const txt = (v) => { if (typeof v !== 'string' || !v.trim()) throw new Error('texto'); return v; };
  const din = (v) => { if (typeof v !== 'number' || !(v > 0) || !isFinite(v)) throw new Error('valor'); return v; };
  const mes = (v) => { if (!Number.isInteger(v) || v < 24000 || v > 25300) throw new Error('mês'); return v; };
  const instante = (v) => (Number.isInteger(v) && v > 1e12 ? v : 0);
  const talvez = (v) => (v === null || v === undefined ? null : mes(v));
  const itens = d.itens.map((i) => {
    if (!['renda', 'despesa'].includes(i.kind) || !['fixa', 'momento'].includes(i.tipo) || !DATA.test(i.data) || !Number.isInteger(i.parcelas) || i.parcelas < 1 || i.parcelas > 120) throw new Error('lançamento');
    return { id: txt(i.id), kind: i.kind, tipo: i.tipo, nome: txt(i.nome), valor: din(i.valor), cat: txt(i.cat), data: i.data, ...conferirPagamento({ ...i, forma: txt(i.forma) }), parcelas: i.parcelas, fim: talvez(i.fim), criado: instante(i.criado), pagas: conferirPagas(i), pagos: conferirPagos(i) };
  });
  const cats = Array.isArray(d.cats) ? d.cats.map((c) => ({ kind: c.kind === 'renda' ? 'renda' : 'despesa', nome: txt(c.nome), ic: Object.hasOwn(ICONES, c.ic) ? c.ic : 'etiqueta' })) : [...CATS_PADRAO];
  itens.forEach((i) => { if (!cats.some((c) => c.kind === i.kind && c.nome === i.cat)) cats.push({ kind: i.kind, nome: i.cat, ic: 'etiqueta' }); });
  return {
    itens, cats, sim: conferirSim(d.sim), pagoDesde: DATA.test(d.pagoDesde) ? d.pagoDesde : hoje(), moeda: MOEDAS.some((x) => x[0] === d.moeda) ? d.moeda : 'BRL',
    cartoes: d.cartoes.map((c) => { if (!COR.test(c.cor) || (c.img && !IMAGEM.test(c.img))) throw new Error('cartão'); return { id: txt(c.id), nome: txt(c.nome), cor: c.cor, img: c.img || '', vence: Number.isInteger(c.vence) && c.vence >= 1 && c.vence <= 31 ? c.vence : 0 }; }),
    saldo: d.saldo && typeof d.saldo.valor === 'number' && isFinite(d.saldo.valor) && DATA.test(d.saldo.data) ? { valor: d.saldo.valor, data: d.saldo.data, em: instante(d.saldo.em) } : null,
    caixas: d.caixas.map((c) => {
      const feitos = {};
      Object.keys(c.feitos || {}).forEach((m) => { if (c.feitos[m]) feitos[mes(+m)] = instante(c.feitos[m]) || true; });
      return { id: txt(c.id), nome: txt(c.nome), valor: din(c.valor), inicio: mes(c.inicio), feitos, retiradas: (c.retiradas || []).map((x) => { if (!DATA.test(x.data)) throw new Error('retirada'); return { id: txt(x.id), data: x.data, valor: din(x.valor), destino: x.destino === 'conta' ? 'conta' : 'outros', nota: typeof x.nota === 'string' ? x.nota : '', em: instante(x.em) }; }), ajustes: (c.ajustes || []).map((a) => ({ de: mes(a.de), ate: talvez(a.ate), valor: din(a.valor) })) };
    })
  };
}
/* Parcelas antecipadas: { número da parcela: { data, valor, naFatura, em } }. Só vale para parcela que ainda ia vencer depois do mês do pagamento. */
function conferirPagas({ pagas, parcelas, data }) {
  const r = {};
  Object.entries(pagas || {}).forEach(([k, p]) => {
    if (p && +k >= 0 && +k < parcelas && parcelas > 1 && DATA.test(p.data) && p.data >= data && mk(data) + +k > mk(p.data) && typeof p.valor === 'number' && p.valor >= 0 && isFinite(p.valor)) r[+k] = { data: p.data, valor: p.valor, naFatura: p.naFatura === true, em: Number.isInteger(p.em) ? p.em : 0 };
  });
  return r;
}
/* Marcas de pagamento: a chave é o mês da cobrança, ou "a" + instante para parcelas antecipadas juntas. Descarta as que não têm mais cobrança. */
function conferirPagos({ pagos, tipo, parcelas, data, fim, pagas }) {
  const r = {}, ini = mk(data), ultimo = tipo === 'fixa' ? (fim === null || fim === undefined ? 1e9 : fim) : ini + parcelas - 1;
  Object.entries(pagos || {}).forEach(([k, p]) => {
    const existe = /^a\d+$/.test(k) ? Object.values(pagas || {}).some((x) => 'a' + x.em === k) : /^\d+$/.test(k) && +k >= ini && +k <= ultimo;
    if (!p || !existe) return;
    if (p.aberta === true) r[k] = { aberta: true };
    else if (DATA.test(p.data) && /^(conta|outros|caixa:.+)$/.test(p.origem)) r[k] = { data: p.data, origem: p.origem, nota: typeof p.nota === 'string' ? p.nota : '', em: Number.isInteger(p.em) ? p.em : 0 };
  });
  return r;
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

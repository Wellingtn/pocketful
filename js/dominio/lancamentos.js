'use strict';
/* As contas do app. Recebem os dados e devolvem números e listas; não conhecem a tela nem o armazenamento.
   Item é o que deve acontecer. Movimento é o que aconteceu, com o valor e a data de verdade.
   Mudar um item nunca muda um movimento. Cada arquivo desta pasta acrescenta um assunto ao Calculo. */
class Calculo {
  constructor(dados) { this.dados = dados; }
}
Object.assign(Calculo.prototype, {
  /* O movimento de cada cobrança, e quanto dele é dela: uma fatura paga várias compras de uma vez. */
  feito(item, chave) {
    if (!this.feitos) {
      this.feitos = new Map();
      this.dados.movimentos.forEach((v) => {
        if (v.tipo === 'receita' || v.tipo === 'pagamento') this.feitos.set(v.item + '|' + v.chave, { v, valor: v.valor });
        (v.alvos || []).forEach((a) => this.feitos.set(a.item + '|' + a.chave, { v, valor: a.valor }));
      });
    }
    return this.feitos.get(item + '|' + chave);
  },
  /* Mudar uma conta fixa cria um pedaço novo a partir do mês da mudança. Aqui voltam todos os pedaços da mesma conta, em ordem.
     Os criados até a 2.5 não guardavam a ligação; são reconhecidos pelo nome e pelo mês em que um acaba e o outro começa. */
  cadeia(i) {
    if (i.tipo !== 'fixa') return [i];
    const l = this.dados.itens.filter((x) => x.tipo === 'fixa' && x.kind === i.kind && !x.arquivado), depois = (a) => (a.fim === null ? undefined : l.find((b) => b !== a && (a.segue ? b.id === a.segue : b.nome === a.nome && mk(b.data) === a.fim + 1))), r = [i];
    for (let a = l.find((b) => depois(b) === i); a && !r.includes(a); a = l.find((b) => depois(b) === r[0])) r.unshift(a);
    for (let d = depois(i); d && !r.includes(d); d = depois(d)) r.push(d);
    return r;
  },
  emPausa(i, m) { return (i.pausas || []).some((p) => m >= p.de && (p.ate === null || m <= p.ate)); },
  /* Os dados não mudam durante a vida de um Calculo, então cada mês é montado uma vez só. */
  ocorr(m) { this.meses = this.meses || new Map(); if (!this.meses.has(m)) this.meses.set(m, this.montarMes(m)); return this.meses.get(m); },
  /* As cobranças do mês. A chave é o mês, ou "a" + instante para parcelas antecipadas juntas. O valor é o realizado, quando já aconteceu. */
  montarMes(m) {
    const r = [];
    const por = (x, vale) => {
      const f = this.feito(x.i.id, x.chave);
      if (f) r.push({ ...x, previsto: x.valor, valor: f.valor, feito: f.v });
      else if (vale && !x.i.arquivado && !x.i.cancelada && x.valor > 0) r.push({ ...x, previsto: x.valor });
    };
    this.dados.itens.forEach((i) => {
      const ini = mk(i.data), k = m - ini, dia = Math.min(+i.data.slice(8), diasNo(m));
      if (k < 0) return;
      if (i.tipo === 'fixa') return por({ i, m, chave: String(m), dia, valor: i.valor, g: 'fixa', k }, (i.fim === null || m <= i.fim) && !this.emPausa(i, m));
      const pagas = i.pagas || {}, juntas = {};
      if (!pagas[k]) por({ i, m, chave: String(m), dia, k, g: i.parcelas > 1 ? 'parcela' : 'momento', valor: this.parcela(i, k) }, k < i.parcelas);
      /* Parcela antecipada sai do mês dela e entra no mês em que foi paga. As que foram pagas juntas viram um lançamento só. */
      Object.keys(pagas).filter((j) => mk(pagas[j].data) === m).forEach((j) => { const p = pagas[j]; (juntas[p.data + p.em] = juntas[p.data + p.em] || { ante: p, ks: [], valor: 0 }).ks.push(+j); juntas[p.data + p.em].valor += p.valor; });
      Object.values(juntas).forEach((x) => por({ i, m, chave: 'a' + x.ante.em, dia: +x.ante.data.slice(8), k: x.ks[0], g: 'parcela', ...x, valor: cent(x.valor) }, true));
    });
    /* Estorno é dinheiro que voltou, então entra como receita no mês em que voltou. */
    this.dados.movimentos.filter((v) => v.tipo === 'estorno' && mk(v.data) === m).forEach((v) => {
      const i = this.dados.itens.find((y) => y.id === v.item) || { nome: 'compra', cat: '', forma: 'pix', banco: '', parcelas: 1, data: v.data };
      r.push({ i: { ...i, id: v.id, kind: 'renda', tipo: 'momento', nome: 'Estorno de ' + i.nome }, compra: i, estorno: v, feito: v, m, chave: 'e', dia: +v.data.slice(8), k: 0, g: 'momento', valor: v.valor, previsto: v.valor });
    });
    return r;
  },
  tot(m) {
    const o = this.ocorr(m), d = o.filter((x) => x.i.kind === 'despesa'), g = (n) => cent(soma(d.filter((x) => x.g === n), (x) => x.valor));
    const renda = cent(soma(o.filter((x) => x.i.kind === 'renda'), (x) => x.valor)), desp = cent(soma(d, (x) => x.valor));
    return { o, d, renda, desp, fixa: g('fixa'), parcela: g('parcela'), momento: g('momento'), guard: cent(soma(this.dados.movimentos.filter((v) => v.tipo === 'deposito' && v.mes === m), (v) => v.valor)), res: cent(renda - desp) };
  },
  porCat(d) { const r = {}; d.forEach((x) => { r[x.i.cat] = cent((r[x.i.cat] || 0) + x.valor); }); return r; },
  /* Receita, compra à vista e parcela antecipada já paga acontecem sozinhas no dia. Conta fixa, parcela e crédito esperam a pessoa marcar. */
  sozinho(x) { return x.i.kind === 'renda' || (x.ante ? !x.ante.naFatura : x.g === 'momento' && x.i.forma !== 'credito'); },
  /* Movimentos que faltam registrar: o que aconteceu sozinho até hoje e o que venceu antes de existir a marcação (pagoDesde).
     O id sai da própria cobrança, então rodar de novo, ou em duas abas, não duplica nada. */
  completar() {
    const s = this.dados, h = hoje(), novos = [];
    for (let m = Math.min(mk(h), ...s.itens.map((i) => mk(i.data))); m <= mk(h); m++) this.ocorr(m).forEach((x) => {
      if (x.feito || (x.i.pendentes || {})[x.chave]) return;
      const dia = iso(m, x.dia), p = this.situacaoDe(x), so = this.sozinho(x), antes = x.i.kind === 'despesa' && (p.vence || iso(m + 1, 1)) < s.pagoDesde;
      if (so ? dia > h : !antes) return;
      novos.push({ id: 'auto:' + x.i.id + ':' + x.chave, tipo: x.i.kind === 'renda' ? 'receita' : 'pagamento', item: x.i.id, chave: x.chave, valor: x.valor, data: so ? dia : p.vence || iso(m + 1, 1), origem: 'conta', nota: '', em: !so ? 0 : x.ante ? x.ante.em : x.i.criado || 0 });
    });
    return novos;
  }
});

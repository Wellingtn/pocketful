'use strict';
/* As contas do app. Recebem os dados e devolvem números e listas; não conhecem a tela nem o armazenamento.
   Cada arquivo desta pasta acrescenta um assunto ao Calculo. */
class Calculo {
  constructor(dados) { this.dados = dados; }
}
Object.assign(Calculo.prototype, {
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
  },
  tot(m) {
    const o = this.ocorr(m), d = o.filter((x) => x.i.kind === 'despesa'), g = (n) => soma(d.filter((x) => x.g === n), (x) => x.valor);
    const renda = soma(o.filter((x) => x.i.kind === 'renda'), (x) => x.valor), desp = soma(d, (x) => x.valor);
    return { o, d, renda, desp, fixa: g('fixa'), parcela: g('parcela'), momento: g('momento'), guard: soma(this.dados.caixas.filter((c) => c.feitos[m]), (c) => this.plano(c, m)), res: cent(renda - desp) };
  },
  porCat(d) { const r = {}; d.forEach((x) => { r[x.i.cat] = (r[x.i.cat] || 0) + x.valor; }); return r; }
});

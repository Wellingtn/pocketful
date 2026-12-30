'use strict';
/* Caixinhas: valor planejado em cada mês, depósitos feitos, total guardado e o que já saiu. */
Object.assign(Calculo.prototype, {
  plano(c, m) { let v = c.valor; c.ajustes.forEach((a) => { if (m >= a.de && (a.ate === null || m <= a.ate)) v = a.valor; }); return v; },
  daCaixa(c) {
    if (!this.caixinhas) {
      this.caixinhas = new Map();
      const por = (id, v) => { if (!this.caixinhas.has(id)) this.caixinhas.set(id, []); this.caixinhas.get(id).push(v); };
      this.dados.movimentos.forEach((v) => { if (v.caixa) por(v.caixa, v); else if ((v.origem || '').startsWith('caixa:')) por(v.origem.slice(6), v); });
    }
    return this.caixinhas.get(c.id) || [];
  },
  /* O depósito planejado do mês. Os feitos a mais têm a marca extra e só contam no total. */
  deposito(c, m) { return this.daCaixa(c).find((v) => v.tipo === 'deposito' && v.mes === m && !v.extra); },
  extrasDaCaixa(c) { return this.daCaixa(c).filter((v) => v.extra).sort((a, b) => (a.data < b.data ? 1 : -1)); },
  /* Meta: quanto falta, em que mês chega se o plano for cumprido e quanto por mês seria preciso para chegar no prazo.
     O dinheiro é o da própria caixinha, então não existe em dois lugares. */
  meta(c) {
    if (!c.meta) return null;
    const { valor, prazo } = c.meta, m0 = mk(hoje()), tem = this.totalCaixa(c, Infinity), falta = Math.max(0, cent(valor - tem)), primeiro = Math.max(c.inicio, this.deposito(c, m0) ? m0 + 1 : m0);
    let chega = falta ? null : m0, vai = tem;
    for (let m = primeiro; chega === null && m < m0 + 600; m++) { if (!this.deposito(c, m)) vai = cent(vai + this.plano(c, m)); if (vai >= valor) chega = m; }
    const meses = prazo === null ? 0 : prazo - primeiro + 1;
    return { valor, prazo, tem, falta, parte: Math.min(1, tem / valor), chega, meses, precisa: falta && meses > 0 ? Math.ceil(falta / meses * dinheiro.unidade) / dinheiro.unidade : 0, vencida: prazo !== null && falta > 0 && prazo < m0, noPrazo: prazo === null || !falta || (chega !== null && chega <= prazo) };
  },
  /* O depósito conta no mês a que se refere; o que sai, no dia em que saiu. */
  totalCaixa(c, ate) { return cent(soma(this.daCaixa(c).filter((v) => (v.tipo === 'deposito' ? v.mes : mk(v.data)) <= ate), (v) => (v.tipo === 'deposito' ? v.valor : -v.valor))); },
  saidasDaCaixa(c) {
    const nome = (v) => (v.tipo === 'retirada' ? (v.destino === 'conta' ? 'Voltou para o saldo em conta' : 'Foi para ' + (v.nota || 'outros')) : 'Pagou ' + (v.tipo === 'fatura' ? 'fatura ' + (this.dados.cartoes.find((x) => x.id === v.cartao) || { nome: '' }).nome : (this.dados.itens.find((i) => i.id === v.item) || { nome: 'conta excluída' }).nome));
    return this.daCaixa(c).filter((v) => v.tipo !== 'deposito').map((v) => ({ data: v.data, valor: v.valor, nome: nome(v), retirada: v.tipo === 'retirada' ? v.id : '' })).sort((a, b) => (a.data < b.data ? 1 : -1));
  }
});

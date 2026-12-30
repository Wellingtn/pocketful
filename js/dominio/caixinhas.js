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
  deposito(c, m) { return this.daCaixa(c).find((v) => v.tipo === 'deposito' && v.mes === m); },
  /* O depósito conta no mês a que se refere; o que sai, no dia em que saiu. */
  totalCaixa(c, ate) { return cent(soma(this.daCaixa(c).filter((v) => (v.tipo === 'deposito' ? v.mes : mk(v.data)) <= ate), (v) => (v.tipo === 'deposito' ? v.valor : -v.valor))); },
  saidasDaCaixa(c) {
    const nome = (v) => (v.tipo === 'retirada' ? (v.destino === 'conta' ? 'Voltou para o saldo em conta' : 'Foi para ' + (v.nota || 'outros')) : 'Pagou ' + (v.tipo === 'fatura' ? 'fatura ' + (this.dados.cartoes.find((x) => x.id === v.cartao) || { nome: '' }).nome : (this.dados.itens.find((i) => i.id === v.item) || { nome: 'conta excluída' }).nome));
    return this.daCaixa(c).filter((v) => v.tipo !== 'deposito').map((v) => ({ data: v.data, valor: v.valor, nome: nome(v), retirada: v.tipo === 'retirada' ? v.id : '' })).sort((a, b) => (a.data < b.data ? 1 : -1));
  }
});

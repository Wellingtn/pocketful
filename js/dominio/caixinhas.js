'use strict';
/* Caixinhas: valor planejado em cada mês, total guardado e o que já saiu. */
Object.assign(Calculo.prototype, {
  plano(c, m) { let v = c.valor; c.ajustes.forEach((a) => { if (m >= a.de && (a.ate === null || m <= a.ate)) v = a.valor; }); return v; },
  /* Depósitos até o mês, menos o que já saiu: retiradas e contas pagas com a caixinha. */
  totalCaixa(c, ate) { return cent(soma(Object.keys(c.feitos).filter((m) => c.feitos[m] && +m <= ate), (m) => this.plano(c, +m)) - soma(this.saidasDaCaixa(c).filter((x) => mk(x.data) <= ate), (x) => x.valor)); },
  saidasDaCaixa(c) {
    const r = (c.retiradas || []).map((x) => ({ data: x.data, valor: x.valor, nome: x.destino === 'conta' ? 'Voltou para o saldo em conta' : 'Foi para ' + (x.nota || 'outros'), retirada: x.id }));
    this.dados.itens.forEach((i) => Object.entries(i.pagos || {}).forEach(([k, p]) => { if (p.origem === 'caixa:' + c.id) r.push({ data: p.data, valor: this.valorDaChave(i, k), nome: 'Pagou ' + i.nome, retirada: '' }); }));
    return r.sort((a, b) => (a.data < b.data ? 1 : -1));
  }
});

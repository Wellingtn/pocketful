'use strict';
/* O mês dia a dia: o que já aconteceu e o que ainda vai acontecer, no dia em que o dinheiro se move. */
Object.assign(Calculo.prototype, {
  /* O dia em que uma conta em aberto pesa. Fatura de cartão sem vencimento cai no fim do mês seguinte ao da compra. */
  diaDe(c) { return c.kind === 'renda' || c.naHora ? c.data : c.vence || iso(c.mes + 1, 31); },
  noMes(m) {
    const h = hoje(), lado = (v) => (v.tipo === 'receita' ? 'entra' : v.tipo === 'estorno' ? (v.destino === 'fatura' ? 'nota' : 'entra') : v.tipo === 'deposito' ? 'guarda' : v.tipo === 'retirada' ? 'volta' : 'sai');
    const feitos = this.dados.movimentos.filter((v) => mk(v.data) === m).map((v) => ({ d: v.data, lado: lado(v), valor: v.valor, estado: 'feito', mov: v }));
    const abertos = this.abertos(m).filter((c) => c.valor > 0 && mk(this.diaDe(c)) === m).map((c) => { const d = this.diaDe(c); return { d, lado: c.kind === 'renda' ? 'entra' : 'sai', valor: c.valor, estado: d < h ? 'atraso' : 'previsto', conta: c }; });
    const guardar = m < mk(h) ? [] : this.dados.caixas.filter((c) => !c.arquivada && c.inicio <= m && !this.deposito(c, m) && this.plano(c, m) > 0).map((c) => ({ d: iso(m, 31), lado: 'guarda', valor: this.plano(c, m), estado: 'previsto', caixa: c }));
    const ordem = { atraso: 0, previsto: 1, feito: 2 };
    return [...abertos, ...guardar, ...feitos].sort((a, b) => (a.d !== b.d ? (a.d < b.d ? -1 : 1) : ordem[a.estado] - ordem[b.estado] || b.valor - a.valor));
  },
  /* A cobrança que um pagamento ou recebimento quitou. A parcela antecipada mora no mês em que foi paga. */
  cobrancaDe(v) {
    const i = this.dados.itens.find((x) => x.id === v.item), ante = i && v.chave[0] === 'a' ? Object.values(i.pagas || {}).find((p) => 'a' + p.em === v.chave) : null, m = v.chave[0] === 'a' ? (ante ? mk(ante.data) : null) : +v.chave;
    return i && m !== null ? this.ocorr(m).find((x) => x.feito === v) || null : null;
  }
});

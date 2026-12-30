'use strict';
Object.assign(Calculo.prototype, {
  /* Quanto um movimento muda o saldo da conta. O que foi pago com caixinha ou com outro dinheiro não mexe nela. */
  efeito(v) {
    if (v.tipo === 'receita') return v.valor;
    if (v.tipo === 'pagamento' || v.tipo === 'fatura') return v.origem === 'conta' ? -v.valor : 0;
    if (v.tipo === 'deposito') return -v.valor;
    return v.destino === 'conta' ? v.valor : 0;
  },
  /* Saldo de hoje: o valor informado mais os movimentos depois dele. No mesmo dia, só conta o que foi registrado depois; o resto já estava no valor do banco. */
  saldoHoje() {
    const { valor, data, em } = this.dados.saldo, r = { entrou: 0, saiu: 0, guardou: 0, voltou: 0 }, onde = { receita: 'entrou', estorno: 'entrou', pagamento: 'saiu', fatura: 'saiu', deposito: 'guardou', retirada: 'voltou' };
    this.dados.movimentos.forEach((v) => { if (v.data > data || (v.data === data && v.em > em)) r[onde[v.tipo]] = cent(r[onde[v.tipo]] + Math.abs(this.efeito(v))); });
    return { ...r, saldo: cent(valor + r.entrou + r.voltou - r.saiu - r.guardou) };
  }
});

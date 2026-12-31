'use strict';
/* Patrimônio: o que está na conta e nas caixinhas, menos o que já foi comprado no cartão e ainda não foi pago.
   Cada valor é o do fim de um dia, então dá para refazer qualquer data a partir dos movimentos. */
Object.assign(Calculo.prototype, {
  saldosInformados() { return [...this.dados.saldosAntigos, this.dados.saldo]; },
  /* Cada saldo informado vale para um momento. Um dia parte do último saldo até ele e soma os movimentos seguintes.
     Antes do primeiro saldo, a conta anda para trás: saem os movimentos que ele já incluía. */
  contaEm(d) {
    const l = this.saldosInformados(), { valor, data, em } = l.filter((x) => x.data <= d).pop() || l[0], depois = (v) => v.data > data || (v.data === data && v.em > em);
    return cent(valor + soma(this.dados.movimentos, (v) => (depois(v) ? (v.data <= d ? this.efeito(v) : 0) : v.data > d ? -this.efeito(v) : 0)));
  },
  /* Aqui o depósito conta no dia em que saiu da conta, e não no mês a que se refere, para o dinheiro não sumir nem aparecer em dobro no caminho. */
  caixaEm(c, d) { return cent(soma(this.daCaixa(c).filter((v) => v.data <= d), (v) => (v.tipo === 'deposito' ? v.valor : -v.valor))); },
  comprasNoCartao() {
    if (!this.noCartao) {
      const l = [], de = this.primeiroMes();
      for (let m = de; de !== null && m <= mk(hoje()); m++) l.push(...this.ocorr(m).filter((x) => x.i.kind === 'despesa' && x.i.forma === 'credito' && !(x.ante && !x.ante.naFatura)));
      this.noCartao = l;
    }
    return this.noCartao;
  },
  /* O que se devia no cartão em um dia: compras e parcelas já lançadas e ainda não pagas, menos o que já tinha sido pago em parte. */
  cartaoEm(d) {
    const usados = new Set(this.dados.movimentos.filter((v) => v.quita && v.data <= d).flatMap((v) => v.quita)), partes = this.dados.movimentos.filter((v) => (v.parcial || (v.tipo === 'estorno' && v.destino === 'fatura')) && v.data <= d && !usados.has(v.id));
    return Math.max(0, cent(soma(this.comprasNoCartao().filter((x) => iso(x.m, x.dia) <= d && (!x.feito || x.feito.data > d)), (x) => x.previsto) - soma(partes, (v) => v.valor)));
  },
  patrimonioEm(d) {
    const conta = this.contaEm(d), caixas = cent(soma(this.dados.caixas, (c) => this.caixaEm(c, d))), cartao = this.cartaoEm(d);
    return { d, conta, caixas, cartao, total: cent(conta + caixas - cartao), estimado: d < this.saldosInformados()[0].data };
  },
  inicioDoPatrimonio(n) { const m0 = mk(hoje()); return Math.max(m0 - n + 1, Math.min(m0, mk(this.saldosInformados()[0].data), ...this.dados.movimentos.map((v) => mk(v.data)))); },
  /* O fim de cada mês, e hoje por último. Antes do primeiro saldo informado, o valor é refeito pelos lançamentos.
     Se nessa volta a conta ficaria negativa, faltam lançamentos: dali para trás o número seria inventado, então a lista começa depois. */
  patrimonio(n) {
    const m0 = mk(hoje()), de = this.inicioDoPatrimonio(n), l = Array.from({ length: m0 - de + 1 }, (_, k) => ({ m: de + k, ...this.patrimonioEm(de + k === m0 ? hoje() : iso(de + k, 31)) }));
    return l.slice(l.reduce((corte, p, k) => (p.estimado && p.conta < 0 ? k + 1 : corte), 0));
  }
});

'use strict';
Object.assign(Calculo.prototype, {
  /* Saldo da conta: parte do valor informado e soma o que veio depois. Despesa só desconta quando está paga e o dinheiro saiu da conta.
     Com prever, inclui o que ainda está em aberto e vence até a data; crédito sem vencimento entra no fim do mês seguinte ao da compra.
     No próprio dia em que o saldo foi informado só conta o que foi marcado depois dele; o resto já estava no valor do banco. */
  movimento(ate, prever) {
    const s = this.dados, { data, em } = s.saldo, r = { entrou: 0, saiu: 0, guardou: 0, voltou: 0, semVencimento: false }, dentro = (d, q) => d <= ate && (d > data || (d === data && q > em));
    const marcados = s.itens.flatMap((i) => Object.keys(i.pagos || {}).filter((k) => k[0] !== 'a').map(Number));
    for (let m = Math.min(mk(data), mk(s.pagoDesde), ...marcados) - 1; m <= Math.max(mk(ate), ...marcados); m++) this.ocorr(m).forEach((x) => {
      if (x.i.kind === 'renda') { if (dentro(iso(m, x.dia), x.i.criado)) r.entrou += x.valor; return; }
      const p = this.situacaoDe(x);
      if (p.pago || p.naHora) { if (p.origem === 'conta' && dentro(p.data, p.em)) r.saiu += x.valor; return; }
      if (!p.vence) r.semVencimento = true;
      if (prever && (p.vence || iso(m + 1, 31)) <= ate) r.saiu += x.valor;
    });
    s.caixas.forEach((c) => {
      Object.keys(c.feitos).forEach((m) => { if (c.feitos[m] !== true && c.feitos[m] > em && +m >= mk(data)) r.guardou += this.plano(c, +m); });
      (c.retiradas || []).forEach((x) => { if (x.destino === 'conta' && dentro(x.data, x.em)) r.voltou += x.valor; });
    });
    return { ...r, saldo: cent(s.saldo.valor + r.entrou + r.voltou - r.saiu - r.guardou) };
  }
});

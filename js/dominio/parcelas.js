'use strict';
/* Compras parceladas: valor de cada parcela, antecipação e o que ainda falta pagar. */
Object.assign(Calculo.prototype, {
  /* Divisão do total. A última parcela leva a sobra do arredondamento, para a soma bater. */
  valorDaParcela(i, k) {
    const p = Math.floor(i.valor * dinheiro.unidade / i.parcelas + 1e-6) / dinheiro.unidade;
    return k === i.parcelas - 1 ? cent(i.valor - p * (i.parcelas - 1)) : p;
  },
  /* Valor de uma parcela em aberto. Se o total ou o número de parcelas mudou depois de algum pagamento, o que falta é dividido entre as que restam. */
  parcela(i, k) {
    if (i.parcelas === 1) return i.valor;
    this.abertas = this.abertas || new Map();
    let plano = this.abertas.get(i);
    if (!plano) {
      const quitado = this.quitadas(i), restam = Array.from({ length: i.parcelas }, (_, n) => n).filter((n) => !quitado.some((q) => q.n === n));
      const mudou = cent(soma(quitado, (q) => q.v) - soma(quitado, (q) => this.valorDaParcela(i, q.n))) !== 0, falta = Math.max(0, cent(i.valor - soma(quitado, (q) => q.v)));
      plano = mudou && restam.length ? Object.fromEntries(restam.map((n, j) => [n, this.valorDaParcela({ valor: falta, parcelas: restam.length }, j)])) : {};
      this.abertas.set(i, plano);
    }
    return k in plano ? plano[k] : this.valorDaParcela(i, k);
  },
  /* Parcelas pagas ou antecipadas, com quanto da compra cada uma quitou. */
  quitadas(i) {
    const ini = mk(i.data);
    return Array.from({ length: i.parcelas }, (_, n) => n).flatMap((n) => { const a = (i.pagas || {})[n], f = !a && this.feito(i.id, String(ini + n)); return a || f ? [{ n, v: a ? a.previsto : this.previstoDe(f, i, n) }] : []; });
  },
  /* Quanto da compra o pagamento quitou. Com juros ou desconto, é diferente do valor pago. */
  previstoDe({ v, valor }, i, k) {
    const a = (v.alvos || []).find((x) => x.item === i.id && x.chave === String(mk(i.data) + k)), p = a ? a.previsto : v.previsto;
    return p === undefined ? valor : p;
  },
  rotuloParcela(x) {
    const de = ' de ' + x.i.parcelas;
    return !x.ante ? 'Parcela ' + (x.k + 1) + de : x.ks.length === 1 ? 'Parcela ' + (x.k + 1) + de + ', antecipada' : 'Parcelas ' + emLista(x.ks.map((k) => k + 1)) + de + ', antecipadas';
  },
  /* Parcelas que dá para antecipar: as que ainda iam cair depois do mês do pagamento. */
  marcaveis(i, data) { return !dataReal(data) || i.arquivado || i.cancelada ? [] : Array.from({ length: i.parcelas }, (_, k) => k).filter((k) => mk(i.data) + k > mk(data) && !(i.pagas || {})[k] && !this.jaMarcada(i, k)); },
  jaMarcada(i, k) { return !!this.feito(i.id, String(mk(i.data) + k)); },
  /* Divide um valor em partes proporcionais aos pesos. Trabalha em centavos inteiros e entrega a sobra um a um, então a soma sempre bate e nenhuma parte fica negativa. */
  repartir(valor, pesos) {
    const u = dinheiro.unidade, total = soma(pesos, (p) => p) || 1, inteiro = Math.round(valor * u), partes = pesos.map((p) => Math.floor(inteiro * p / total + 1e-9));
    let sobra = inteiro - soma(partes, (p) => p);
    for (let j = partes.length - 1; sobra > 0; j = (j || partes.length) - 1, sobra--) partes[j]++;
    return partes.map((p) => p / u);
  },
  dividirValor(i, ks, valor, marca) {
    const cheio = ks.map((k) => this.parcela(i, k)), partes = this.repartir(valor, cheio);
    return Object.fromEntries(ks.map((k, j) => [k, { valor: partes[j], previsto: cheio[j], ...marca }]));
  },
  /* Parcelas que ainda não foram pagas nem antecipadas. */
  emAberto(i) { return i.arquivado || i.cancelada ? [] : Array.from({ length: i.parcelas }, (_, k) => k).filter((k) => !(i.pagas || {})[k] && !this.jaMarcada(i, k)); },
  /* O que a janela vai marcar: as parcelas até o mês do pagamento ficam no mês delas, e as dos meses seguintes são antecipadas. */
  parcelasDoPagamento(f) {
    if (!f.parcelada) return null;
    const i = this.dados.itens.find((x) => x.id === f.alvos[0].item), ini = mk(i.data), esta = +f.alvos[0].chave - ini, abertas = this.emAberto(i);
    const ks = f.escopo === 'esta' ? [esta] : abertas.filter((k) => f.escopo === 'todas' || f.ks.includes(k)), limite = Math.max(dataReal(f.data) ? mk(f.data) : 0, ini + esta) - ini, valor = (l) => cent(soma(l, (k) => this.parcela(i, k)));
    return { i, ini, esta, abertas, ks, noMes: ks.filter((k) => k <= limite), adiante: ks.filter((k) => k > limite), valor };
  }
});

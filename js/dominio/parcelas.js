'use strict';
/* Compras parceladas: valor de cada parcela, antecipação e o que ainda falta pagar. */
Object.assign(Calculo.prototype, {
  /* A última parcela leva a sobra do arredondamento, para a soma bater com o total. */
  valorDaParcela(i, k) {
    const p = Math.floor(i.valor * dinheiro.unidade / i.parcelas + 1e-6) / dinheiro.unidade;
    return k === i.parcelas - 1 ? cent(i.valor - p * (i.parcelas - 1)) : p;
  },
  rotuloParcela(x) {
    const de = ' de ' + x.i.parcelas;
    return !x.ante ? 'Parcela ' + (x.k + 1) + de : x.ks.length === 1 ? 'Parcela ' + (x.k + 1) + de + ', antecipada' : 'Parcelas ' + emLista(x.ks.map((k) => k + 1)) + de + ', antecipadas';
  },
  /* Parcelas que dá para antecipar: as que ainda iam cair depois do mês do pagamento. */
  marcaveis(i, data) { return DATA.test(data) ? Array.from({ length: i.parcelas }, (_, k) => k).filter((k) => mk(i.data) + k > mk(data) && !(i.pagas || {})[k] && !this.jaMarcada(i, k)) : []; },
  jaMarcada(i, k) { const p = (i.pagos || {})[mk(i.data) + k]; return !!p && !p.aberta; },
  /* Divide o que foi pago entre as parcelas, na proporção do valor de cada uma; a última leva a sobra do arredondamento. */
  dividirValor(i, ks, valor, marca) {
    const total = soma(ks, (k) => this.valorDaParcela(i, k)), r = {};
    let resta = valor;
    ks.forEach((k, j) => { const v = j === ks.length - 1 ? cent(resta) : cent(valor * this.valorDaParcela(i, k) / total); resta -= v; r[k] = { valor: v, ...marca }; });
    return r;
  },
  /* Parcelas que ainda não foram pagas nem antecipadas. */
  emAberto(i) {
    const ini = mk(i.data);
    return Array.from({ length: i.parcelas }, (_, k) => k).filter((k) => !(i.pagas || {})[k] && !this.situacaoDe({ i, m: ini + k, chave: String(ini + k), dia: Math.min(+i.data.slice(8), diasNo(ini + k)), k, g: 'parcela' }).pago);
  },
  /* O que a janela vai marcar: as parcelas até o mês do pagamento ficam no mês delas, e as dos meses seguintes são antecipadas. */
  parcelasDoPagamento(f) {
    if (!f.parcelada) return null;
    const i = this.dados.itens.find((x) => x.id === f.alvos[0].id), ini = mk(i.data), esta = +f.alvos[0].chave - ini, abertas = this.emAberto(i);
    const ks = f.escopo === 'esta' ? [esta] : abertas.filter((k) => f.escopo === 'todas' || f.ks.includes(k)), limite = Math.max(DATA.test(f.data) ? mk(f.data) : 0, ini + esta) - ini, valor = (l) => cent(soma(l, (k) => this.valorDaParcela(i, k)));
    return { i, ini, esta, abertas, ks, noMes: ks.filter((k) => k <= limite), adiante: ks.filter((k) => k > limite), valor };
  }
});

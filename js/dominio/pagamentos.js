'use strict';
/* Pago ou a pagar, recebido ou a receber, e as faturas dos cartões. */
Object.assign(Calculo.prototype, {
  cartaoDe(i) { return i.kind === 'despesa' && i.forma === 'credito' ? this.dados.cartoes.find((c) => c.id === i.banco) : undefined; },
  /* A "fatura de dezembro" é a que vence em janeiro. Sem dia de fechamento, junta as compras de dezembro.
     Com ele, a compra feita no dia do fechamento ou depois vai para a fatura seguinte. */
  mesDaFatura(cartao, m, dia) {
    if (!cartao || !cartao.fecha || !cartao.vence) return m;
    const fecha = dia < Math.min(cartao.fecha, diasNo(m)) ? m : m + 1;
    return cartao.vence > cartao.fecha ? fecha - 1 : fecha;
  },
  /* Fatura de uma cobrança no crédito: a que foi paga, se já foi, ou aquela em que ela cai. */
  faturaDaCobranca(x) {
    const cartao = this.cartaoDe(x.i);
    if (!cartao || (x.ante && !x.ante.naFatura)) return null;
    return { cartao, mes: x.feito && x.feito.tipo === 'fatura' ? x.feito.mes : this.mesDaFatura(cartao, x.m, x.dia) };
  },
  situacaoDe(x) {
    const f = this.faturaDaCobranca(x), proprio = iso(x.m, x.dia), semCartao = x.i.kind === 'despesa' && x.i.forma === 'credito' && !f && !x.ante, vence = f ? (f.cartao.vence ? iso(f.mes + 1, f.cartao.vence) : '') : semCartao ? '' : proprio;
    if (x.feito) return { vence, pago: true, data: x.feito.data, origem: x.feito.origem || 'conta', nota: x.feito.nota || '', em: x.feito.em };
    const naHora = this.sozinho(x) && !(x.i.pendentes || {})[x.chave];
    return { vence, naHora, pago: false, data: proprio, vencida: !naHora && !!vence && vence < hoje() };
  },
  nomeOrigem(origem, nota) {
    if (origem === 'conta') return 'saldo em conta';
    if (origem === 'outros') return nota || 'outros';
    const c = this.dados.caixas.find((x) => 'caixa:' + x.id === origem);
    return c ? 'caixinha ' + c.nome : 'caixinha removida';
  },
  /* Mensagem de erro quando a caixinha escolhida não tem dinheiro para pagar. O movimento que está sendo trocado não conta. */
  faltaNaCaixa(origem, valor, trocando) {
    const c = this.dados.caixas.find((x) => 'caixa:' + x.id === origem);
    if (!c) return '';
    const atual = trocando && this.dados.movimentos.find((v) => v.id === trocando), tem = cent(this.totalCaixa(c, Infinity) + (atual && atual.origem === origem ? atual.valor : 0));
    return valor > tem ? 'A caixinha ' + c.nome + ' tem só ' + dinheiro.formato.format(tem) + '.' : '';
  },
  /* Pagamentos parciais e estornos na fatura que ainda não foram usados para fechar a conta dela. */
  parciais(cartao, mes) {
    const usados = new Set(this.dados.movimentos.flatMap((v) => v.quita || []));
    return this.dados.movimentos.filter((v) => (v.parcial || (v.tipo === 'estorno' && v.destino === 'fatura')) && v.cartao === cartao && v.mes === mes && !usados.has(v.id));
  },
  /* Tudo o que está em aberto até o mês, com a fatura de cada cartão em uma linha só. */
  abertos(ultimo) {
    const s = this.dados, g = {};
    for (let m = Math.min(mk(hoje()), ...s.itens.map((i) => mk(i.data))); m <= ultimo; m++) this.ocorr(m).forEach((x) => {
      if (x.feito) return;
      const p = this.situacaoDe(x), f = this.faturaDaCobranca(x), simulado = !!(x.i.sim || (x.ante && x.ante.sim)), k = f ? 'f' + f.cartao.id + '|' + f.mes : x.i.id + '|' + x.chave;
      g[k] = g[k] || { kind: x.i.kind, nome: f ? 'Fatura ' + f.cartao.nome + ' de ' + nomeMes(f.mes) : x.ante ? 'Antecipação de ' + x.i.nome : x.i.nome, curto: f ? 'Fatura ' + f.cartao.nome : '', cartao: f && f.cartao, mes: f ? f.mes : m, vence: p.vence, vencida: p.vencida, naHora: p.naHora, data: p.data, bruto: 0, alvos: [], i: x.i, sim: simulado };
      g[k].bruto = cent(g[k].bruto + x.valor);
      g[k].alvos.push({ item: x.i.id, chave: x.chave, valor: x.valor });
    });
    return Object.values(g).map((c) => ({ ...c, valor: c.cartao ? Math.max(0, cent(c.bruto - soma(this.parciais(c.cartao.id, c.mes), (v) => v.valor))) : c.bruto }));
  },
  contasAPagar(ate) {
    return this.abertos(mk(ate)).filter((c) => c.kind === 'despesa' && !c.naHora && (c.vence || iso(c.mes + 1, 31)) <= ate).sort((a, b) => ((a.vence || '9') < (b.vence || '9') ? -1 : 1));
  },
  /* A fatura de um mês: compras, quanto já foi pago e quanto falta. */
  fatura(cartao, mes) {
    const l = [mes - 1, mes, mes + 1].flatMap((m) => this.ocorr(m)).filter((x) => { const f = this.faturaDaCobranca(x); return f && f.cartao.id === cartao.id && f.mes === mes; });
    const abertas = l.filter((x) => !x.feito), parciais = this.parciais(cartao.id, mes), bruto = cent(soma(abertas, (x) => x.valor)), ja = cent(soma(parciais, (v) => v.valor));
    const pagamento = this.dados.movimentos.find((v) => v.tipo === 'fatura' && !v.parcial && v.cartao === cartao.id && v.mes === mes) || null;
    return { compras: l, abertas, parciais, pagamento, total: cent(soma(l, (x) => x.valor)), falta: Math.max(0, cent(bruto - ja)), ja, vence: cartao.vence ? iso(mes + 1, cartao.vence) : '' };
  }
});

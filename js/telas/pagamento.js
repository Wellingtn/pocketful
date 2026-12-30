'use strict';
/* Janela de marcar como pago: de onde saiu o dinheiro e quais parcelas. */
Object.assign(App.prototype, {
  /* Abre a janela de uma cobrança do mês. Se ela foi paga dentro de uma fatura, abre a fatura inteira. */
  abrirPagamento(x) {
    const f = this.calc.faturaDaCobranca(x), v = x.feito, p = this.calc.situacaoDe(x);
    if (v && v.tipo === 'fatura') return this.abrirFatura(f.cartao, f.mes);
    const marca = { data: v ? v.data : hoje(), origem: v ? v.origem : 'conta', nota: v ? v.nota : '', valor: escreve(x.valor) }, previsto = v && v.previsto !== undefined ? v.previsto : v ? v.valor : x.valor;
    return () => this.abrir({ k: 'pagar', kind: x.i.kind, alvos: [{ item: x.i.id, chave: x.chave }], alvo: x.i.nome, total: previsto, previsto, mov: v ? v.id : '', jaPago: p.pago, ...marca, marca, parcelada: x.g === 'parcela' && !x.ante, escopo: 'esta', ks: [] });
  },
  /* Fatura paga pode ser mudada: o que falta é calculado como se o pagamento não existisse. */
  abrirFatura(cartao, mes) {
    const t = this.calc.fatura(cartao, mes), v = t.pagamento && !t.abertas.length ? t.pagamento : null, falta = v ? new Calculo({ ...this.state, ...this.semFatura(v.id) }).fatura(cartao, mes).falta : t.falta;
    return () => this.abrir({ k: 'pagar', kind: 'despesa', fatura: { cartao: cartao.id, mes }, alvo: 'Fatura ' + cartao.nome + ' de ' + nomeMes(mes), total: falta, mov: v ? v.id : '', jaPago: !!v, data: v ? v.data : hoje(), origem: v ? v.origem : 'conta', nota: v ? v.nota : '', valor: escreve(v ? v.valor : falta), resto: v ? 'desconto' : 'aberto', alvos: [], escopo: 'esta', ks: [] });
  },
  mudarParcelas(x) {
    const f = { ...this.state.f, ...x }, p = this.calc.parcelasDoPagamento(f);
    this.muda({ ...x, valor: p.ks.length ? escreve(p.valor(p.ks)) : '' });
  },
  mudarEscopo(escopo) {
    const f = this.state.f;
    if (escopo === f.escopo) return;
    if (escopo === 'esta') return this.muda({ ...(f.jaPago ? f.marca : {}), valor: f.marca.valor, escopo, ks: [] });
    /* Partindo de uma parcela já paga, as outras começam com os dados de hoje, e não com os do pagamento antigo. */
    const marca = f.jaPago && f.escopo === 'esta' ? { data: hoje(), origem: 'conta', nota: '' } : {};
    this.mudarParcelas({ ...marca, escopo, ks: escopo === 'algumas' && !f.jaPago ? [+f.alvos[0].chave - mk(this.state.itens.find((i) => i.id === f.alvos[0].item).data)] : [] });
  },
  escolhaDeParcelas(f) {
    const p = this.calc.parcelasDoPagamento(f);
    if (!p) return { alvoNome: f.alvo, alvoValor: dinheiro.formato.format(f.total), pedeTotal: true };
    const { i, ini } = p, junto = f.escopo !== 'esta', br = (v) => dinheiro.formato.format(v);
    return {
      alvoNome: i.nome + ', ' + (!junto ? 'parcela ' + (p.esta + 1) + ' de ' + i.parcelas : p.ks.length ? plural(p.ks.length, 'parcela', 'parcelas') : 'nenhuma parcela'), alvoValor: br(junto ? p.valor(p.ks) : f.total),
      pedeEscopo: p.abertas.some((k) => k !== p.esta), opQuantas: [['esta', 'Só esta'], ['algumas', 'Algumas'], ['todas', 'Todas']].map(([id, nome]) => ({ nome, on: f.escopo === id, pick: () => this.mudarEscopo(id) })),
      pedeQuais: f.escopo === 'algumas', pedeTotal: !junto || p.adiante.length > 0,
      quaisParcelas: f.escopo !== 'algumas' ? [] : Array.from({ length: i.parcelas }, (_, k) => {
        const antes = !!(i.pagas || {})[k], trava = !p.abertas.includes(k), mes = curto(ini + k) + '/' + String(ano(ini + k)).slice(2), estado = antes ? 'antecipada' : trava ? 'paga' : mes;
        return { n: k + 1, mes: estado, trava, on: p.ks.includes(k), classe: trava ? 'cobrada' : '', alt: 'Parcela ' + (k + 1) + ', ' + estado, pick: () => this.mudarParcelas({ ks: f.ks.includes(k) ? f.ks.filter((x) => x !== k) : [...f.ks, k] }) };
      })
    };
  },
  dicaPagamento(f) {
    const p = f.escopo !== 'esta' && this.calc.parcelasDoPagamento(f), digitado = lerValor(f.valor), dif = cent(digitado - f.total), br = (v) => dinheiro.formato.format(v);
    if (!p) {
      if (!digitado || !dif) return '';
      if (f.fatura) return dif > 0 ? br(dif) + ' de juros entram como despesa em ' + nomeMes(mk(dataReal(f.data) ? f.data : hoje())) + '.' : f.resto === 'aberto' ? 'Ficam faltando ' + br(-dif) + ' na fatura.' : 'O desconto de ' + br(-dif) + ' é dividido entre as compras.';
      return 'O previsto era ' + br(f.total) + '. Este mês passa a contar ' + br(digitado) + (f.parcelada ? ', e as outras parcelas não mudam.' : ', e os próximos não mudam.');
    }
    if (!p.ks.length) return 'Toque nas parcelas que foram pagas.';
    const n = p.adiante.map((k) => k + 1), pago = lerValor(f.valor), cheio = p.valor(p.ks), t = [];
    if (p.ks.length === p.abertas.length) t.push('A compra fica quitada.');
    if (n.length) t.push(n.length > 1 ? 'As parcelas ' + emLista(n) + ' saem dos próximos meses e entram em ' + nomeMes(mk(f.data)) + '.' : 'A parcela ' + n[0] + ' sai de ' + nomeMes(p.ini + p.adiante[0]) + ' e entra em ' + nomeMes(mk(f.data)) + '.', pago && pago < cheio ? 'Desconto de ' + dinheiro.formato.format(cent(cheio - pago)) + '.' : 'Se teve desconto, troque o valor.');
    return t.join(' ');
  },
  listaDeOrigem(f) {
    return this.lista('origem', {
      rotulo: 'De onde saiu o dinheiro', valor: f.origem, escolher: (origem) => this.muda({ origem }),
      opcoes: [{ id: 'conta', nome: 'Saldo em conta', ic: ICONES.debito }, ...this.state.caixas.filter((c) => !c.arquivada || f.origem === 'caixa:' + c.id).map((c) => ({ id: 'caixa:' + c.id, nome: c.nome, ic: ICONES.investimentos, detalhe: real(this.calc.totalCaixa(c, Infinity)) })), { id: 'outros', nome: 'Outros', ic: ICONES.etiqueta }]
    });
  },
  pagoPadrao(f) { return f.tipo === 'momento' && f.modo !== 'parc' && f.forma !== 'credito'; },
  formPagamento(f) {
    const novaDespesa = f.k === 'despesa' && !f.id, ePagar = f.k === 'pagar', eRetirar = f.k === 'retirar', eDeposito = f.k === 'deposito', eExcluir = f.k === 'excluir', renda = ePagar && f.kind === 'renda', pago = novaDespesa && (f.pago === undefined ? this.pagoPadrao(f) : f.pago);
    const c = (eRetirar || (eExcluir && f.alvo === 'caixa')) && this.state.caixas.find((x) => x.id === (f.cx || f.id)), tem = c ? this.calc.totalCaixa(c, Infinity) : 0, x = eExcluir && f.alvo === 'item' ? this.opcoesDeExcluir(f) : {}, pedeDestino = eRetirar || (c && tem > 0), digitado = lerValor(f.valor || '');
    const destinos = [['conta', 'Volta para o saldo em conta', this.state.saldo ? 'Soma no saldo estimado' : 'O dinheiro volta a ficar disponível'], ['outros', 'Outros', 'Saiu da caixinha direto para outro lugar']];
    return {
      ePagar, eRetirar, eDeposito, eExcluir, novaDespesa, pago, alternarPago: () => this.muda({ pago: !pago }), pagoNota: f.tipo === 'fixa' ? 'Vale para o primeiro mês. Os outros você marca quando pagar.' : f.modo === 'parc' ? 'Vale para a primeira parcela. As outras você marca em Lançamentos.' : pago ? '' : 'Fica em Contas a pagar até você marcar.',
      pedeOrigem: (ePagar && !renda) || pago, listaOrigem: (ePagar && !renda) || pago ? this.listaDeOrigem(f) : {}, pedeNota: ((ePagar || pago) && f.origem === 'outros') || (pedeDestino && f.destino === 'outros'), rotNota: pedeDestino ? 'Para onde foi (opcional)' : 'De onde veio (opcional)',
      ...(ePagar ? this.escolhaDeParcelas(f) : {}), retirarTudo: () => this.muda({ valor: escreve(tem) }), temNaCaixa: c ? 'Tem ' + dinheiro.formato.format(tem) + ' guardados.' : '',
      rotTotal: renda ? 'Quanto recebeu' : f.escopo === 'esta' ? 'Quanto pagou' : 'Quanto pagou no total', pedeResto: !!f.fatura && digitado > 0 && digitado < f.total, opResto: ePagar ? [['aberto', 'Continua em aberto'], ['desconto', 'Foi desconto']].map(([id, nome]) => ({ nome, on: f.resto === id, pick: () => this.muda({ resto: id }) })) : [],
      pedeQuando: ePagar || eRetirar || eDeposito, rotQuando: renda ? 'Quando recebeu' : ePagar ? 'Quando pagou' : eRetirar ? 'Quando retirou' : 'Quando depositou',
      pedeDestino, textoCaixa: eExcluir && c ? (tem > 0 ? 'Tem ' + dinheiro.formato.format(tem) + ' guardados. Para onde vai esse dinheiro?' : 'Ela sai da lista. O histórico continua nas contas.') : '',
      opDestino: pedeDestino ? destinos.map(([id, nome, dica]) => ({ nome, dica, on: f.destino === id, pick: () => this.muda({ destino: id }) })) : [], ...x
    };
  },
  /* O que dá para fazer com um lançamento, além de editar. Cada opção diz o que acontece com o passado. */
  opcoesDeExcluir(f) {
    const s = this.state, i = s.itens.find((x) => x.id === f.id), ids = this.calc.cadeia(i).map((x) => x.id), m = i.tipo === 'fixa' ? this.calc.inicioDaAcao(this.calc.cadeia(i), f.m) : f.m, nm = nomeMes(m), pago = this.pagoDoItem(i), daConta = cent(soma(s.movimentos.filter((v) => ids.includes(v.item) && v.tipo !== 'estorno'), (v) => this.calc.efeito(v))), volta = maiusc(nomeMes(Math.max(mk(hoje()), m)));
    const parada = this.parada(i);
    const apagar = ['apagar', 'Apagar tudo', 'Some do histórico, como se nunca tivesse existido.' + (s.saldo && daConta ? ' O que passou pela conta deixa de contar no saldo.' : '')];
    const l = i.tipo === 'fixa' ? [...(parada ? [['retomar', 'Retomar', volta + ' em diante volta a entrar']] : [['pausar', 'Pausar', 'Não entra a partir de ' + nm + ', até você retomar'], ['encerrar', 'Encerrar', 'Não entra mais a partir de ' + nm + (m < mk(i.data) ? '. O valor marcado para ' + nomeMes(mk(i.data)) + ' é descartado' : '')]]), apagar] : f.soEstorno ? [] : [['estornar', 'Estornar ou cancelar', 'As parcelas em aberto somem, e o que voltou entra como receita'], apagar];
    const cartao = i.forma === 'credito' && s.cartoes.find((c) => c.id === i.banco), estorno = f.opcao === 'estornar';
    return {
      temOpcoes: l.length > 0, opExcluir: l.map(([id, nome, dica]) => ({ nome, dica, on: f.opcao === id, pick: () => this.muda({ opcao: id }) })), notaExcluir: i.tipo === 'fixa' && f.opcao !== 'apagar' ? 'O que já ' + (i.kind === 'renda' ? 'foi recebido' : 'foi pago') + ' continua no histórico.' : '',
      pedeEstorno: estorno, pagoNaCompra: estorno ? (pago ? 'Você pagou ' + dinheiro.formato.format(pago) + ' desta compra. Se nada voltou, deixe em zero.' : 'Nada foi pago ainda, então é só cancelar.') : '', opVolta: estorno ? [['conta', 'Conta'], ...(cartao ? [['fatura', 'Fatura do cartão']] : []), ['outros', 'Outros']].map(([id, nome]) => ({ nome, on: f.destino === id, pick: () => this.muda({ destino: id }) })) : []
    };
  },
  parada(i) { return i.tipo === 'fixa' && (i.fim !== null || i.pausas.some((p) => p.ate === null)); },
  /* Conta fixa que já mudou de valor tem vários pedaços: a ação vale para o último, que é o que continua. */
  abrirExclusao(item, escolha, soEstorno, m = this.state.mes) {
    const i = this.calc.cadeia(item).pop(), pago = this.pagoDoItem(i), opcao = escolha || (this.parada(i) ? 'retomar' : 'pausar');
    this.abrir({ k: 'excluir', alvo: 'item', id: i.id, m, opcao, soEstorno: !!soEstorno, valor: escreve(pago), data: hoje(), destino: i.forma === 'credito' && i.banco ? 'fatura' : 'conta', nota: '', kind: i.kind });
  }
});

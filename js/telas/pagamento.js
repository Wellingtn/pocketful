'use strict';
/* Janela de marcar como pago: de onde saiu o dinheiro e quais parcelas. */
Object.assign(App.prototype, {
  abrirPagamento(alvos, nome, valor, sit, sozinha) {
    const marca = { data: sit.pago ? sit.data : hoje(), origem: sit.pago ? sit.origem : 'conta', nota: sit.nota || '' }, i = sozinha && this.state.itens.find((x) => x.id === alvos[0].id);
    return () => this.abrir({ k: 'pagar', alvos, alvo: nome, total: valor, jaPago: !!sit.pago, ...marca, marca, parcelada: !!i && i.tipo === 'momento' && i.parcelas > 1 && alvos[0].chave[0] !== 'a', escopo: 'esta', ks: [], valor: '' });
  },
  mudarParcelas(x) {
    const f = { ...this.state.f, ...x }, p = this.calc.parcelasDoPagamento(f);
    this.muda({ ...x, valor: p.ks.length ? escreve(p.valor(p.ks)) : '' });
  },
  mudarEscopo(escopo) {
    const f = this.state.f;
    if (escopo === f.escopo) return;
    /* Partindo de uma parcela já paga, as outras começam com os dados de hoje, e não com os do pagamento antigo. */
    const marca = !f.jaPago ? {} : escopo === 'esta' ? f.marca : f.escopo === 'esta' ? { data: hoje(), origem: 'conta', nota: '' } : {};
    this.mudarParcelas({ ...marca, escopo, ks: escopo === 'algumas' && !f.jaPago ? [+f.alvos[0].chave - mk(this.state.itens.find((i) => i.id === f.alvos[0].id).data)] : [] });
  },
  escolhaDeParcelas(f) {
    const p = this.calc.parcelasDoPagamento(f);
    if (!p) return { alvoNome: f.alvo, alvoValor: dinheiro.formato.format(f.total) };
    const { i, ini } = p, junto = f.escopo !== 'esta', br = (v) => dinheiro.formato.format(v);
    return {
      alvoNome: i.nome + ', ' + (!junto ? 'parcela ' + (p.esta + 1) + ' de ' + i.parcelas : p.ks.length ? plural(p.ks.length, 'parcela', 'parcelas') : 'nenhuma parcela'), alvoValor: br(p.valor(p.ks)),
      pedeEscopo: p.abertas.some((k) => k !== p.esta), opQuantas: [['esta', 'Só esta'], ['algumas', 'Algumas'], ['todas', 'Todas']].map(([id, nome]) => ({ nome, on: f.escopo === id, pick: () => this.mudarEscopo(id) })),
      pedeQuais: f.escopo === 'algumas', pedeTotal: junto && p.adiante.length > 0,
      quaisParcelas: f.escopo !== 'algumas' ? [] : Array.from({ length: i.parcelas }, (_, k) => {
        const antes = !!(i.pagas || {})[k], trava = !p.abertas.includes(k), mes = curto(ini + k) + '/' + String(ano(ini + k)).slice(2), estado = antes ? 'antecipada' : trava ? 'paga' : mes;
        return { n: k + 1, mes: estado, trava, on: p.ks.includes(k), classe: trava ? 'cobrada' : '', alt: 'Parcela ' + (k + 1) + ', ' + estado, pick: () => this.mudarParcelas({ ks: f.ks.includes(k) ? f.ks.filter((x) => x !== k) : [...f.ks, k] }) };
      })
    };
  },
  dicaPagamento(f) {
    const p = f.escopo !== 'esta' && this.calc.parcelasDoPagamento(f);
    if (!p) return '';
    if (!p.ks.length) return 'Toque nas parcelas que foram pagas.';
    const n = p.adiante.map((k) => k + 1), pago = lerValor(f.valor), cheio = p.valor(p.ks), t = [];
    if (p.ks.length === p.abertas.length) t.push('A compra fica quitada.');
    if (n.length) t.push(n.length > 1 ? 'As parcelas ' + emLista(n) + ' saem dos próximos meses e entram em ' + nomeMes(mk(f.data)) + '.' : 'A parcela ' + n[0] + ' sai de ' + nomeMes(p.ini + p.adiante[0]) + ' e entra em ' + nomeMes(mk(f.data)) + '.', pago && pago < cheio ? 'Desconto de ' + dinheiro.formato.format(cent(cheio - pago)) + '.' : 'Se teve desconto, troque o valor.');
    return t.join(' ');
  },
  listaDeOrigem(f) {
    return this.lista('origem', {
      rotulo: 'De onde saiu o dinheiro', valor: f.origem, escolher: (origem) => this.muda({ origem }),
      opcoes: [{ id: 'conta', nome: 'Saldo em conta', ic: ICONES.debito }, ...this.state.caixas.map((c) => ({ id: 'caixa:' + c.id, nome: c.nome, ic: ICONES.investimentos, detalhe: real(this.calc.totalCaixa(c, Infinity)) })), { id: 'outros', nome: 'Outros', ic: ICONES.etiqueta }]
    });
  },
  pagoPadrao(f) { return f.tipo === 'momento' && f.modo !== 'parc' && f.forma !== 'credito'; },
  formPagamento(f) {
    const novaDespesa = f.k === 'despesa' && !f.id, ePagar = f.k === 'pagar', eRetirar = f.k === 'retirar', pago = novaDespesa && (f.pago === undefined ? this.pagoPadrao(f) : f.pago), c = eRetirar && this.state.caixas.find((x) => x.id === f.cx), tem = c ? cent(this.calc.totalCaixa(c, Infinity)) : 0;
    return {
      ePagar, eRetirar, novaDespesa, pago, alternarPago: () => this.muda({ pago: !pago }), pagoNota: f.tipo === 'fixa' ? 'Vale para o primeiro mês. Os outros você marca quando pagar.' : f.modo === 'parc' ? 'Vale para a primeira parcela. As outras você marca em Lançamentos.' : pago ? '' : 'Fica em Contas a pagar até você marcar.',
      pedeOrigem: ePagar || pago, listaOrigem: ePagar || pago ? this.listaDeOrigem(f) : {}, pedeNota: ((ePagar || pago) && f.origem === 'outros') || (eRetirar && f.destino === 'outros'), rotNota: eRetirar ? 'Para onde foi (opcional)' : 'De onde veio (opcional)',
      ...(ePagar ? this.escolhaDeParcelas(f) : {}), retirarTudo: () => this.muda({ valor: escreve(tem) }), temNaCaixa: c ? 'Tem ' + dinheiro.formato.format(tem) + ' guardados.' : '',
      opDestino: eRetirar ? [['conta', 'Volta para o saldo em conta', this.state.saldo ? 'Soma no saldo estimado' : 'O dinheiro volta a ficar disponível'], ['outros', 'Outros', 'Saiu da caixinha direto para outro lugar']].map(([id, nome, dica]) => ({ nome, dica, on: f.destino === id, pick: () => this.muda({ destino: id }) })) : []
    };
  }
});

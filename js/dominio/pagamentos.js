'use strict';
Object.assign(Calculo.prototype, {
  /* Compra à vista no Pix, débito ou dinheiro sai na hora, então já nasce paga. Conta fixa, parcela e crédito esperam a pessoa marcar.
     O que venceu antes de existir a marcação (pagoDesde) conta como pago, para o histórico não aparecer vencido.
     Cada marca fica no lançamento, em pagos[chave]: { data, origem, nota, em } ou { aberta: true } para "ainda não paguei". */
  situacaoDe(x) {
    const s = this.dados, i = x.i, marca = (i.pagos || {})[x.chave], credito = i.forma === 'credito', cartao = credito && s.cartoes.find((c) => c.id === i.banco), proprio = iso(x.m, x.dia);
    const naHora = !marca && (x.ante ? !x.ante.naFatura : x.g === 'momento' && !credito), vence = !credito || (x.ante && !x.ante.naFatura) ? proprio : cartao && cartao.vence ? iso(x.m + 1, cartao.vence) : '';
    if (marca && !marca.aberta) return { vence, pago: true, data: marca.data, origem: marca.origem, nota: marca.nota, em: marca.em };
    if (naHora) return { vence, naHora, pago: proprio <= hoje(), data: proprio, origem: 'conta', em: x.ante ? x.ante.em : i.criado || 0 };
    if (!marca && (vence || iso(x.m + 1, 1)) < s.pagoDesde) return { vence, pago: true, data: vence || iso(x.m + 1, 1), origem: 'conta', em: 0 };
    return { vence, pago: false, vencida: !!vence && vence < hoje() };
  },
  nomeOrigem(origem, nota) {
    if (origem === 'conta') return 'saldo em conta';
    if (origem === 'outros') return nota || 'outros';
    const c = this.dados.caixas.find((x) => 'caixa:' + x.id === origem);
    return c ? 'caixinha ' + c.nome : 'caixinha removida';
  },
  valorDaChave(i, chave) {
    if (chave[0] === 'a') return cent(soma(Object.values(i.pagas || {}).filter((p) => 'a' + p.em === chave), (p) => p.valor));
    return i.tipo === 'fixa' ? i.valor : this.valorDaParcela(i, +chave - mk(i.data));
  },
  marcar(alvos, marca) { return this.dados.itens.map((i) => { const meus = alvos.filter((a) => a.id === i.id); return meus.length ? { ...i, pagos: { ...i.pagos, ...Object.fromEntries(meus.map((a) => [a.chave, marca])) } } : i; }); },
  /* Mensagem de erro quando a caixinha escolhida não tem dinheiro para pagar. */
  faltaNaCaixa(origem, valor, alvos = []) {
    const c = this.dados.caixas.find((x) => 'caixa:' + x.id === origem);
    if (!c) return '';
    const volta = soma(alvos.filter((a) => { const i = this.dados.itens.find((x) => x.id === a.id), p = i && (i.pagos || {})[a.chave]; return p && p.origem === origem; }), (a) => this.valorDaChave(this.dados.itens.find((x) => x.id === a.id), a.chave));
    const tem = cent(this.totalCaixa(c, Infinity) + volta);
    return valor > tem ? 'A caixinha ' + c.nome + ' tem só ' + dinheiro.formato.format(tem) + '.' : '';
  },
  /* Contas em aberto até a data, com a fatura de cada cartão em uma linha só. */
  contasAPagar(ate) {
    const s = this.dados, g = {};
    for (let m = mk(s.pagoDesde) - 1; m <= mk(ate); m++) this.ocorr(m).filter((x) => x.i.kind === 'despesa').forEach((x) => {
      const p = this.situacaoDe(x), cartao = x.i.forma === 'credito' && s.cartoes.find((c) => c.id === x.i.banco);
      if (p.pago || p.naHora || (p.vence || iso(m + 1, 31)) > ate) return;
      const k = cartao ? 'f' + cartao.id + '|' + m : x.i.id + '|' + x.chave;
      g[k] = g[k] || { nome: cartao ? 'Fatura ' + cartao.nome + ' de ' + nomeMes(m) : x.i.nome, vence: p.vence, vencida: p.vencida, valor: 0, alvos: [], cartao, i: x.i };
      g[k].valor = cent(g[k].valor + x.valor);
      g[k].alvos.push({ id: x.i.id, chave: x.chave });
    });
    return Object.values(g).sort((a, b) => (a.vence || '9') < (b.vence || '9') ? -1 : 1);
  }
});

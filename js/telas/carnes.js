'use strict';
/* Carnês: compras parceladas em aberto e a janela de antecipar. */
Object.assign(App.prototype, {
  /* Compras parceladas em aberto no mês, com cada parcela cobrada, antecipada ou por vir. */
  carnes(m, forma, cartao) {
    return this.state.itens.filter((i) => i.kind === 'despesa' && i.tipo === 'momento' && i.parcelas > 1 && !i.arquivado && !i.cancelada && mk(i.data) <= m && (!cartao || i.banco === cartao)).map((i) => {
      const n = i.parcelas, ini = mk(i.data), pagas = i.pagas || {}, ks = Array.from({ length: n }, (_, k) => k);
      const estado = ks.map((k) => (pagas[k] ? (mk(pagas[k].data) <= m ? 'ante' : '') : ini + k <= m || this.calc.jaMarcada(i, k) ? 'pago' : '')), faltam = ks.filter((k) => !estado[k]), antes = estado.filter((e) => e === 'ante').length, feitas = n - faltam.length;
      if (!faltam.length && !ks.some((k) => (pagas[k] ? mk(pagas[k].data) : ini + k) === m)) return null;
      const fim = ini + faltam[faltam.length - 1], termina = 'ermina em ' + nomeMes(fim) + ' de ' + ano(fim), onde = ' ' + forma(i).frase;
      return {
        nome: i.nome, v: this.calc.valorDaParcela(i, 0), parcela: real(this.calc.valorDaParcela(i, 0)), alt: feitas + ' de ' + n + ' parcelas pagas', antecipar: this.anteciparDe(i, this.state.f), chave: semAcento([i.nome, i.cat, forma(i).nome].join(' ')),
        blocos: ks.map((k) => ({ n: n <= 12 ? k + 1 : '', classe: estado[k] === 'ante' ? 'pago ante' : estado[k] })),
        texto: antes ? feitas + ' de ' + n + ' pagas' + onde + ', ' + plural(antes, 'antecipada', 'antecipadas') + '. ' + (faltam.length ? 'T' + termina + '.' : 'Quitada.') : 'Parcela ' + feitas + ' de ' + n + onde + ', ' + (faltam.length ? 't' + termina : 'termina neste mês')
      };
    }).filter(Boolean).sort((a, b) => b.v - a.v);
  },
  /* A tela mostra os três de maior parcela; o resto fica na janela com busca. */
  primeirosCarnes(m, forma, cartao) {
    const todos = this.carnes(m, forma, cartao);
    return { carnes: todos.slice(0, 3), maisCarnes: todos.length > 3 ? 'Mostrar todos os ' + todos.length + ' carnês' : '', abrirCarnes: () => this.abrir({ k: 'carnes', q: '', cartao: cartao || '' }) };
  },
  buscaCarnes(f, m, forma) {
    const todos = this.carnes(f.sim ? mk(hoje()) : m, forma, f.cartao).filter((c) => !f.sim || c.antecipar), palavras = semAcento(f.q).split(/\s+/).filter(Boolean), lista = todos.filter((c) => palavras.every((p) => c.chave.includes(p)));
    return { listaCarnes: lista, mudarBusca: (e) => this.muda({ q: e.target.value }), resumoCarnes: plural(lista.length, 'carnê', 'carnês') + ', ' + real(soma(lista, (c) => c.v)) + ' por mês em parcelas.', semResultado: !lista.length, temResultado: lista.length > 0 };
  },
  /* Só oferece antecipar quando ainda há parcela para os próximos meses. */
  anteciparDe(i, volta) {
    if (!i || i.cancelada || i.arquivado || !(i.parcelas > 1) || mk(i.data) + i.parcelas - 1 <= mk(hoje())) return null;
    return () => this.abrir({ k: 'antecipar', item: i.id, data: hoje(), marcadas: [], tiradas: [], valor: '', saida: 'hora', sim: !!(volta && volta.sim), volta: volta && volta.k === 'carnes' && !volta.sim ? volta : null });
  },
  /* A janela mostra o carnê inteiro: tocar em uma parcela marca; tocar em uma já antecipada desfaz. */
  talao(f) {
    const s = this.state, i = s.itens.find((x) => x.id === f.item), ini = mk(i.data), livres = this.calc.marcaveis(i, f.data), cartao = i.forma === 'credito' && s.cartoes.find((c) => c.id === i.banco), marcadas = livres.filter((k) => f.marcadas.includes(k));
    const marcar = (lista) => { const l = lista.filter((k) => livres.includes(k)); this.muda({ marcadas: l, valor: l.length ? escreve(soma(l, (k) => this.calc.valorDaParcela(i, k))) : '' }); };
    const alternar = (lista, k) => (lista.includes(k) ? lista.filter((x) => x !== k) : [...lista, k]);
    return {
      anteNota: f.sim ? 'Toque nas parcelas que você anteciparia. Nada muda nas suas contas de verdade.' : 'Toque nas parcelas que você já pagou antes da hora.', rotAnteValor: f.sim ? 'Quanto pagaria por elas' : 'Quanto pagou por elas', rotAnteData: f.sim ? 'Quando pagaria' : 'Quando pagou',
      anteNome: i.nome + ', ' + i.parcelas + ' parcelas de ' + dinheiro.formato.format(this.calc.valorDaParcela(i, 0)),
      parcelasTalao: Array.from({ length: i.parcelas }, (_, k) => {
        const antes = (i.pagas || {})[k] && !f.tiradas.includes(k), cobrada = !(i.pagas || {})[k] && !livres.includes(k), on = marcadas.includes(k), mes = curto(ini + k) + '/' + String(ano(ini + k)).slice(2);
        return { n: k + 1, mes: cobrada ? (this.calc.jaMarcada(i, k) ? 'paga' : 'cobrada') : antes ? 'antecipada' : mes, on: !!(on || antes), trava: cobrada || (f.sim && !!antes) || (antes && (this.calc.feito(i.id, 'a' + i.pagas[k].em) || { v: {} }).v.tipo === 'fatura'), classe: cobrada ? 'cobrada' : antes ? 'antes' : '', alt: 'Parcela ' + (k + 1) + ', ' + (cobrada ? (this.calc.jaMarcada(i, k) ? 'já paga' : 'já cobrada') : antes ? 'antecipada, toque para desfazer' : mes), pick: () => ((i.pagas || {})[k] ? this.muda({ tiradas: alternar(f.tiradas, k) }) : marcar(alternar(marcadas, k))) };
      }),
      marcarTodas: livres.length > 1 ? () => marcar(marcadas.length === livres.length ? [] : livres) : null, marcarTodasNome: marcadas.length === livres.length ? 'Desmarcar todas' : 'Marcar todas as que faltam',
      temMarcadas: marcadas.length > 0, mudarDataPag: (e) => { const data = e.target.value, l = this.calc.marcaveis(i, data).filter((k) => f.marcadas.includes(k)); this.muda({ data, marcadas: l, ...(l.length !== marcadas.length ? { valor: l.length ? escreve(soma(l, (k) => this.calc.valorDaParcela(i, k))) : '' } : {}) }); },
      perguntaSaida: !f.sim && marcadas.length > 0 && !!(cartao && cartao.vence), opSaida: [['hora', 'Já saiu'], ['fatura', 'Sai na próxima fatura']].map(([id, nome]) => ({ nome, on: f.saida === id, pick: () => this.muda({ saida: id }) }))
    };
  },
  dicaAntecipar(f) {
    const i = this.state.itens.find((x) => x.id === f.item), l = this.calc.marcaveis(i, f.data).filter((k) => f.marcadas.includes(k)), total = soma(l, (k) => this.calc.valorDaParcela(i, k)), pago = lerValor(f.valor), br = (v) => dinheiro.formato.format(v);
    if (!l.length) return f.tiradas.length ? 'Ao salvar, ' + (f.tiradas.length > 1 ? 'as parcelas desmarcadas voltam para os meses delas.' : 'a parcela desmarcada volta para o mês dela.') : '';
    const saem = l.length > 1 ? 'Elas saem dos próximos meses e entram no mês do pagamento.' : 'Ela sai do mês dela e entra no mês do pagamento.';
    return pago && pago < total ? 'Desconto de ' + br(cent(total - pago)) + ' sobre ' + br(total) + '. ' + saem : saem + ' Se teve desconto, troque o valor.';
  }
});

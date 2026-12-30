'use strict';
/* Lançamentos do mês, com busca, filtros e situação do pagamento. */
Object.assign(App.prototype, {
  telaLancamentos({ m, T, forma }) {
    const s = this.state, q = semAcento(s.busca.trim()), filtrando = !!(q || s.cat || s.filtro !== 'tudo');
    const passa = { tudo: () => true, receitas: (x) => x.i.kind === 'renda', despesas: (x) => x.i.kind === 'despesa', fixas: (x) => x.g === 'fixa', momento: (x) => x.g === 'momento', parceladas: (x) => x.g === 'parcela' }[s.filtro];
    const passaTudo = (x) => passa(x) && (!s.cat || x.i.cat === s.cat) && (!q || semAcento([x.i.nome, x.i.cat, x.i.kind === 'renda' ? '' : forma(x.i).nome].join(' ')).includes(q)), tudo = q ? this.procurar(passaTudo) : T.o.filter(passaTudo), vis = tudo.slice(0, q ? s.achados : tudo.length);
    const entra = soma(tudo.filter((x) => x.i.kind === 'renda'), (x) => x.valor), sai = soma(tudo.filter((x) => x.i.kind === 'despesa'), (x) => x.valor);
    const linha = (x) => {
      const renda = x.i.kind === 'renda', tipo = x.g === 'fixa' ? 'Fixa' : x.g === 'parcela' ? this.calc.rotuloParcela(x) : renda ? 'De momento' : 'À vista', pag = renda ? (x.feito ? 'Recebido' : 'A receber') : forma(x.i).nome;
      return { nome: x.i.nome, cat: x.i.cat, ic: this.icone(x.i.cat, x.i.kind), tipo, pag, resto: tipo[0].toLowerCase() + tipo.slice(1) + (renda ? '' : ', ' + pag), valor: (renda ? '+ ' : '\u2212 ') + real(x.valor), classe: renda ? 'entra' : '', editar: () => this.editarItem(x.compra || x.i), ...this.selo(x) };
    };
    return {
      titulo: 'Lançamentos',
      texto: !tudo.length ? (q ? 'Nada encontrado em nenhum mês.' : 'Nada para mostrar em ' + nomeMes(m) + '.') : plural(tudo.length, 'lançamento', 'lançamentos') + (q ? ' em todos os meses' : '') + '. ' + [entra && 'Entraram ' + real(entra), sai && (entra ? 'saíram ' : 'Saíram ') + real(sai)].filter(Boolean).join(' e ') + '.',
      busca: s.busca, setBusca: (e) => this.setState({ busca: e.target.value, achados: 60 }), temMes: !q, maisAchados: tudo.length > vis.length ? () => this.setState({ achados: s.achados + 100 }) : null, maisAchadosNome: 'Mostrar mais ' + Math.min(100, tudo.length - vis.length),
      listaFiltro: this.lista('filtro', { rotulo: 'Categoria', valor: s.cat, escolher: (cat) => this.setState({ cat }), opcoes: [{ id: '', nome: 'Todas as categorias', ic: ICONES.lancamentos }, ...['despesa', 'renda'].flatMap((kind) => this.categorias(kind).map((nome) => ({ id: nome, nome, ic: this.icone(nome, kind), grupo: kind === 'renda' ? 'Rendas' : 'Despesas' })))] }),
      filtros: [['tudo', 'Tudo'], ['receitas', 'Receitas'], ['despesas', 'Despesas'], ['fixas', 'Fixas'], ['momento', 'De momento'], ['parceladas', 'Parceladas']].map(([id, nome]) => ({ nome, on: s.filtro === id, pick: () => this.setState({ filtro: id }) })),
      dias: [...new Set(vis.map((x) => iso(x.m, x.dia)))].sort().reverse().map((d) => ({ dia: d.slice(8), semana: q ? curto(mk(d)) + '/' + d.slice(2, 4) : SEMANA[diaDaSemana(d)], linhas: vis.filter((x) => iso(x.m, x.dia) === d).map(linha) })),
      semLinhas: !vis.length, filtrando, semLinhasTexto: filtrando ? 'Nenhum lançamento com esses filtros.' : 'Nenhum lançamento em ' + nomeMes(m) + '. Use o botão Adicionar para criar um.',
      limparFiltros: () => this.setState({ filtro: 'tudo', cat: '', busca: '' })
    };
  },
  /* Procura em tudo o que já aconteceu ou está previsto até o mês aberto, do mais novo ao mais antigo. */
  procurar(passa) {
    const r = [], fim = Math.max(mk(hoje()), this.state.mes);
    for (let m = fim; m >= Math.min(fim, ...this.state.itens.map((i) => mk(i.data))); m--) r.push(...this.calc.ocorr(m).filter(passa));
    return r.sort((a, b) => (iso(a.m, a.dia) < iso(b.m, b.dia) ? 1 : -1));
  },
  /* O botão de situação ao lado de cada lançamento. */
  selo(x) {
    const p = this.calc.situacaoDe(x), renda = x.i.kind === 'renda', nome = x.i.nome;
    if (x.estorno) return { temSit: true, sit: 'Estorno', sitClasse: 'pago', sitIc: VISTO, sitAlt: nome + ', abrir a compra', pagar: () => this.editarItem(x.compra), prazo: { conta: 'voltou para a conta', fatura: 'entrou na fatura', outros: '' }[x.estorno.destino] };
    const porFatura = x.feito && x.feito.tipo === 'fatura', origem = p.pago && !renda ? this.calc.nomeOrigem(p.origem, p.nota) : '', difere = x.feito && !porFatura && x.feito.previsto !== undefined && x.feito.previsto !== x.valor ? 'previsto ' + real(x.feito.previsto) : '';
    return {
      temSit: true, sit: p.pago ? (renda ? 'Recebido' : 'Pago') : p.naHora ? 'Agendado' : renda ? 'Marcar recebido' : 'Marcar pago', sitClasse: p.pago ? 'pago' : p.vencida ? 'vencida' : '', sitIc: p.pago ? VISTO : ICONES.relogio,
      sitAlt: nome + ': ' + (p.pago ? (renda ? 'recebido' : porFatura ? 'pago na fatura' : 'pago com ' + origem) + ', toque para mudar' : renda ? 'marcar como recebido' : p.vencida ? 'vencida, marcar como pago' : 'marcar como pago'), pagar: this.abrirPagamento(x),
      prazo: p.pago ? [difere, renda || p.origem === 'conta' ? '' : 'pago com ' + origem].filter(Boolean).join(', ') : p.naHora ? '' : renda ? 'ainda não caiu' : !p.vence ? '' : (p.vencida ? 'venceu em ' : 'vence em ') + diaMes(p.vence)
    };
  },
  /* m é o mês de onde a pessoa está editando: em conta fixa, a mudança começa nele. */
  editarItem(i, m = this.state.mes) {
    this.abrir({
      k: i.kind, id: i.id, m, nome: i.nome, valor: escreve(i.valor), cat: i.cat, novaCat: '', tipo: i.tipo, forma: i.forma, banco: i.banco || '', modo: i.parcelas > 1 ? 'parc' : 'vista', parc: String(i.parcelas > 1 ? i.parcelas : 2),
      data: i.tipo === 'fixa' && m > mk(i.data) ? iso(m, +i.data.slice(8)) : i.data
    });
  }
});

MODELOS.lancamentos = `
<sc-if value="{{ em.telaLancamentos }}">
<div class="folha">
<div class="filtros">
<label class="com-ic"><span class="sr">Buscar lançamento</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500"></path></svg><input class="campo" type="search" placeholder="Buscar em todos os meses" value="{{ busca }}" onChange="{{ setBusca }}"></label>
<div class="lista flutua {{ listaFiltro.classe }}" data-lista="{{ listaFiltro.id }}" onKeyDown="{{ listaFiltro.tecla }}"><sc-if value="{{ listaFiltro.campo }}"><button type="button" class="campo lista-campo" aria-haspopup="listbox" aria-expanded="{{ listaFiltro.aberta }}" aria-label="{{ listaFiltro.alt }}" onClick="{{ listaFiltro.alternar }}"><sc-if value="{{ listaFiltro.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ listaFiltro.ic }}"></path></svg></sc-if><sc-if value="{{ listaFiltro.sinal }}"><span class="sinal">{{ listaFiltro.sinal }}</span></sc-if><sc-if value="{{ listaFiltro.arte }}"><span class="mini" aria-hidden="true" style="background: {{ listaFiltro.arte }}"></span></sc-if><span class="lista-nome">{{ listaFiltro.nome }}</span><svg class="ic lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9.500 5 5 5-5"></path></svg></button></sc-if><sc-if value="{{ listaFiltro.aberta }}"><div class="lista-painel"><sc-if value="{{ listaFiltro.temBusca }}"><label class="com-ic lista-busca"><span class="sr">Buscar na lista</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500"></path></svg><input class="campo" type="search" placeholder="Buscar" value="{{ listaFiltro.q }}" onChange="{{ listaFiltro.mudarQ }}"></label></sc-if><div class="lista-opcoes" role="listbox" aria-label="{{ listaFiltro.rotulo }}"><sc-for list="{{ listaFiltro.itens }}" as="op"><sc-if value="{{ op.titulo }}"><div class="lista-grupo" role="presentation">{{ op.titulo }}</div></sc-if><button type="button" class="opcao {{ op.classe }}" role="option" aria-selected="{{ op.on }}" onClick="{{ op.pick }}"><span class="selo"><sc-if value="{{ op.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ op.ic }}"></path></svg></sc-if><sc-if value="{{ op.sinal }}"><span class="sinal">{{ op.sinal }}</span></sc-if><sc-if value="{{ op.arte }}"><span class="mini" aria-hidden="true" style="background: {{ op.arte }}"></span></sc-if></span><span class="opcao-nome">{{ op.nome }}</span><sc-if value="{{ op.detalhe }}"><small>{{ op.detalhe }}</small></sc-if><sc-if value="{{ op.on }}"><svg class="ic certo" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg></sc-if></button></sc-for></div><sc-if value="{{ listaFiltro.vazio }}"><p class="nota lista-vazia" role="status">Nada com esse nome.</p></sc-if></div></sc-if></div>
<div class="segmento" role="group" aria-label="Filtrar por tipo"><sc-for list="{{ filtros }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div>
</div>
<sc-for list="{{ dias }}" as="d">
<section class="dia">
<h2>{{ d.dia }}<span>{{ d.semana }}</span></h2>
<ul><sc-for list="{{ d.linhas }}" as="l"><li class="com-sit"><button type="button" class="lanc" onClick="{{ l.editar }}"><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ l.ic }}"></path></svg></span><span><b>{{ l.nome }}</b><small>{{ l.cat }}<span class="so-celular">, {{ l.resto }}</span><sc-if value="{{ l.prazo }}"><span class="prazo {{ l.sitClasse }}">, {{ l.prazo }}</span></sc-if></small></span><span class="det">{{ l.tipo }}</span><span class="det">{{ l.pag }}</span><span class="num {{ l.classe }}">{{ l.valor }}</span><svg class="ic lapis" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20v-4L15.500 4.500l4 4L8 20H4Z"></path></svg><span class="sr">Editar</span></button><sc-if value="{{ l.temSit }}"><button type="button" class="situacao-pg {{ l.sitClasse }}" aria-label="{{ l.sitAlt }}" title="{{ l.sit }}" onClick="{{ l.pagar }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ l.sitIc }}"></path></svg><span class="so-largo">{{ l.sit }}</span></button></sc-if></li></sc-for></ul>
</section>
</sc-for>
<sc-if value="{{ maisAchados }}"><button type="button" class="botao linha mais-achados" onClick="{{ maisAchados }}">{{ maisAchadosNome }}</button></sc-if>
<sc-if value="{{ semLinhas }}"><div class="sem"><span>{{ semLinhasTexto }}</span><sc-if value="{{ filtrando }}"><button type="button" class="botao linha" onClick="{{ limparFiltros }}">Limpar filtros</button></sc-if></div></sc-if>
</div>
</sc-if>
`;

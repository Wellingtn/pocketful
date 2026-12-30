'use strict';
/* Fixas e parcelas: o que já está comprometido nos próximos meses. */
Object.assign(App.prototype, {
  telaFixas({ forma }) {
    const s = this.state, m0 = mk(hoje()), futuro = [0, 1, 2, 3, 4, 5].map((n) => { const T = this.calc.tot(m0 + n); return { m: m0 + n, fixa: T.fixa, parcela: T.parcela, total: cent(T.fixa + T.parcela) }; }), teto = Math.max(1, ...futuro.map((f) => f.total)), prox = futuro[1];
    const ultimo = (l) => l[l.length - 1], acabou = (l) => ultimo(l).fim !== null && ultimo(l).fim < m0, pausa = (l) => this.calc.pausadaDesde(l), todas = this.calc.recorrentes(), ativas = todas.filter((l) => !acabou(l) && pausa(l) === null);
    const linha = ({ l, x }) => {
      const i = x ? x.i : ultimo(l), renda = i.kind === 'renda', muda = x && this.calc.proximosDaFixa(l, 13).find((y) => y.m > x.m && y.estado !== 'pausa' && y.valor !== x.valor);
      return { nome: i.nome, ic: this.icone(i.cat, i.kind), valor: (renda ? '+ ' : '') + real(i.valor), valorClasse: renda ? 'entra' : '', texto: 'Todo dia ' + +i.data.slice(8) + (renda ? '' : ', ' + forma(i).nome), proxima: muda ? 'Muda em ' + nomeMes(muda.m) : !x ? 'Acaba em ' + nomeMes(ultimo(l).fim === null ? m0 : ultimo(l).fim) : x.estado === 'atraso' ? 'Em aberto desde ' + diaMes(x.d) : x.vence !== x.d ? (x.vence ? 'Na fatura de ' + diaMes(x.vence) : 'Na próxima fatura') : 'Próxima em ' + diaMes(x.d), abrir: this.ir('fixas', i.id) };
    };
    const grupo = (nome, kind) => { const g = ativas.filter((l) => ultimo(l).kind === kind).map((l) => ({ l, x: this.calc.proximaDaFixa(l) })); return { nome, soma: real(soma(g, ({ l, x }) => (x ? x.i : ultimo(l)).valor)) + ' por mês', itens: g.sort((a, b) => +ultimo(a.l).data.slice(8) - +ultimo(b.l).data.slice(8)).map(linha) }; };
    const parar = (l, texto) => { const i = ultimo(l); return { nome: i.nome, ic: this.icone(i.cat, i.kind), texto: texto + ', ' + real(i.valor) + ' por mês', abrir: this.ir('fixas', i.id), retomar: () => this.abrirExclusao(i, 'retomar', false, Math.max(m0, pausa(l) || m0)) }; };
    const encerradas = todas.filter((l) => acabou(l) && pausa(l) === null).sort((a, b) => ultimo(b).fim - ultimo(a).fim), mostra = s.fixaTudo ? encerradas : encerradas.slice(0, 6), quando = (m) => nomeMes(m) + ' de ' + ano(m);
    const carnes = this.carnes(m0, forma), paradas = [...todas.filter((l) => pausa(l) !== null).map((l) => parar(l, 'Pausada desde ' + quando(pausa(l)))), ...mostra.map((l) => parar(l, 'Encerrada em ' + quando(ultimo(l).fim)))];
    return {
      titulo: prox.total ? real(prox.total) + ' já comprometidos em ' + nomeMes(prox.m) : 'Nada comprometido em ' + nomeMes(prox.m), texto: 'Contas fixas e parcelas que já estão certas. Toque em um mês para ver o que entra nele.', acaoTopo: { nome: 'Nova conta fixa', pick: this.novoItem('despesa', 'fixa') },
      compromissos: futuro.map((f) => ({ mes: curto(f.m), total: f.total ? inteiro(f.total) : '', fixa: f.fixa / teto * 100 + '%', parcela: f.parcela / teto * 100 + '%', alt: maiusc(nomeMes(f.m)) + ': fixas ' + real(f.fixa) + ', parcelas ' + real(f.parcela) + '. Ver o que compõe', abrir: () => this.abrir({ k: 'doMes', m: f.m }) })),
      abasFixas: [['fixas', 'Fixas'], ['parcelas', 'Parceladas']].map(([id, nome]) => ({ nome, on: s.fixasAba === id, pick: () => this.setState({ fixasAba: id }) })), fixasClasse: 'mostra-' + s.fixasAba,
      maisEncerradas: encerradas.length > mostra.length ? () => this.setState({ fixaTudo: true }) : null, maisEncerradasNome: 'Mostrar todas as ' + encerradas.length + ' encerradas',
      gruposFixas: [grupo('Despesas', 'despesa'), grupo('Receitas', 'renda')].filter((g) => g.itens.length), semFixas: !ativas.length, paradas, temParadas: paradas.length > 0,
      carnes, temCarne: carnes.length > 0, semCarne: !carnes.length, carnesTexto: carnes.length ? real(soma(carnes, (c) => c.v)) + ' por mês em ' + plural(carnes.length, 'compra', 'compras') : ''
    };
  },
  /* Uma conta fixa: o que vem pela frente, o que já aconteceu e o que dá para fazer com ela. */
  fixaAberta({ forma, arte }, l) {
    const s = this.state, c = this.calc, i = l[l.length - 1], m0 = mk(hoje()), renda = i.kind === 'renda', prox = c.proximaDaFixa(l), pausa = c.pausadaDesde(l), acabou = i.fim !== null && i.fim < m0, de = prox ? prox.m : Math.max(m0, mk(i.data)), agora = prox ? prox.i : i;
    const quando = (m) => nomeMes(m) + ' de ' + ano(m), trocar = (aviso, itens) => this.avisa(aviso, { itens }, true), lista = pausa !== null || acabou ? c.proximosDaFixa(l, 1).filter((x) => x.estado === 'atraso') : c.proximosDaFixa(l, s.fixaMeses), hist = c.historicoDaFixa(l), ate = Math.max(m0, mk(l[0].data)), ano1 = pausa !== null || acabou ? 0 : soma(Array.from({ length: 12 }, (_, n) => c.mesDaFixa(l, ate + n)).filter((x) => x && x.estado !== 'pausa'), (x) => x.valor);
    const proximos = lista.map((x, n) => {
      const antes = lista.slice(0, n).reverse().find((y) => y.estado !== 'pausa'), novo = antes && x.estado !== 'pausa' && antes.valor !== x.valor, nm = quando(x.m), aberta = x.estado === 'atraso' || (prox && x.m === prox.m);
      return {
        nome: maiusc(nomeMes(x.m)) + ' ' + ano(x.m), classe: 'e-' + x.estado, situacao: x.estado === 'atraso' ? 'vencida' : '', semEditar: x.estado === 'pausa', valor: real(x.valor), editar: x.estado === 'pausa' ? null : () => this.editarItem(x.i, x.m), editarAlt: 'Mudar ' + i.nome + ' de ' + nm + ' em diante',
        texto: x.estado === 'pausa' ? 'Pulado' : (x.estado === 'atraso' ? (renda ? 'Era para ' : 'Venceu em ') + diaMes(x.vence || x.d) : diaMes(x.d) + (x.vence && x.vence !== x.d ? ', na fatura de ' + diaMes(x.vence) : '')) + (novo ? '. Valor novo' : ''),
        pagar: aberta ? this.abrirPagamento(x.x) : null, acao: renda ? 'Recebi' : 'Pagar', pagarAlt: 'Marcar ' + nm + ' como ' + (renda ? 'recebido' : 'pago'),
        pular: aberta ? null : x.estado === 'pausa' ? () => trocar(maiusc(nomeMes(x.m)) + ' voltou', c.naoPularMes(l, x.m)) : () => trocar(maiusc(nomeMes(x.m)) + ' pulado', c.pularMes(l, x.m)), pularNome: x.estado === 'pausa' ? 'Não pular' : 'Pular', pularAlt: (x.estado === 'pausa' ? 'Voltar a contar ' : 'Pular ') + nm
      };
    });
    const mostra = s.fixaTudo ? hist : hist.slice(0, 6);
    return {
      voltar: this.ir('fixas'), voltarNome: 'Fixas e parcelas', titulo: i.nome, acaoTopo: { nome: 'Editar', pick: () => this.editarItem(agora, de) },
      texto: (renda ? 'Receita' : 'Despesa') + ' fixa, todo dia ' + +agora.data.slice(8) + (renda ? '' : ', ' + forma(agora).frase) + ', desde ' + quando(mk(l[0].data)) + '.',
      faixa: [{ nome: 'Próxima', valor: pausa !== null ? 'Pausada' : acabou || !prox ? 'Encerrada' : +prox.d.slice(8) + ' ' + curto(prox.m) + (ano(prox.m) === ano(m0) ? '' : ' ' + ano(prox.m)) }, { nome: 'Por mês', valor: real(agora.valor) }, { nome: 'Em 12 meses', valor: real(ano1) }, { nome: renda ? 'Já recebido' : 'Já pago', valor: real(soma(hist, (x) => x.valor)) }],
      proximos, temProximos: proximos.length > 0, semProximos: pausa !== null ? 'Pausada desde ' + quando(pausa) + '. Nada novo entra até você retomar.' : acabou ? 'Encerrada em ' + quando(i.fim) + '.' : '', acabaEm: !acabou && i.fim !== null ? 'Acaba em ' + quando(i.fim) + '.' : '',
      maisProximos: pausa === null && !acabou && s.fixaMeses < 24 && !(i.fim !== null && i.fim < ate + s.fixaMeses) ? () => this.setState({ fixaMeses: s.fixaMeses + 6 }) : null,
      acoesFixa: [...(this.parada(i) ? [['retomar', 'Retomar']] : [['pausar', 'Pausar'], ['encerrar', 'Encerrar']]), ['apagar', 'Excluir']].map(([id, nome]) => ({ nome, pick: () => this.abrirExclusao(i, id, false, id === 'retomar' ? Math.max(m0, pausa || m0) : de) })),
      historicoFixa: mostra.map((x) => { const n = hist.indexOf(x), y = hist[n + 1], dif = y ? cent(x.valor - y.valor) : 0; return { nome: maiusc(nomeMes(x.m)) + ' ' + ano(x.m), texto: (renda ? 'Recebido em ' : 'Pago em ') + diaMes(x.x.feito.data) + (dif ? ', ' + real(Math.abs(dif)) + (dif > 0 ? ' a mais' : ' a menos') : ''), valor: real(x.valor), abrir: this.abrirPagamento(x.x), alt: 'Ver ' + (renda ? 'recebimento' : 'pagamento') + ' de ' + quando(x.m) }; }),
      semHistorico: !hist.length, histTitulo: renda ? 'Já recebido' : 'Já pago', maisHistorico: hist.length > mostra.length ? () => this.setState({ fixaTudo: true }) : null, maisHistoricoNome: 'Mostrar os ' + hist.length + ' meses'
    };
  },
  /* O que compõe uma barra de "já comprometidos": a soma das linhas é o número da barra. */
  formDoMes(f, forma) {
    if (f.k !== 'doMes') return {};
    const T = this.calc.tot(f.m), linha = (x) => ({ dia: String(x.dia).padStart(2, '0'), nome: x.i.nome, texto: x.g === 'parcela' ? this.calc.rotuloParcela(x) + ', ' + forma(x.i).nome : x.i.kind === 'renda' ? (x.feito ? 'Recebido' : 'A receber') : forma(x.i).nome + (x.feito ? ', pago' : ''), valor: real(x.valor), classe: x.i.kind === 'renda' ? 'entra' : '' });
    const grupo = (nome, l) => ({ nome, soma: real(soma(l, (x) => x.valor)), linhas: [...l].sort((a, b) => a.dia - b.dia || b.valor - a.valor).map(linha) });
    const grupos = [grupo('Fixas', T.d.filter((x) => x.g === 'fixa')), grupo('Parcelas', T.d.filter((x) => x.g === 'parcela')), grupo('Receitas fixas', T.o.filter((x) => x.i.kind === 'renda' && x.g === 'fixa'))].filter((g) => g.linhas.length);
    return { eDoMes: true, gruposDoMes: grupos, semDoMes: !grupos.length, notaDoMes: real(cent(T.fixa + T.parcela)) + ' comprometidos. A compra parcelada no crédito conta no mês da parcela, e o dinheiro sai no dia da fatura.', verNoCalendario: () => { const { config } = this.state; this.ir('contas', '', { mes: f.m, contasDia: '', config: { ...config, contas: 'calendario' } })(); } };
  }
});

MODELOS.fixas = `
<sc-if value="{{ em.telaFixas }}">
<section class="escuro compromissos"><div class="nomes"><span><i class="t-fixa"></i>Fixas</span><span><i class="t-parcela"></i>Parcelas</span></div>
<div class="pilhas"><sc-for list="{{ compromissos }}" as="f"><button type="button" aria-label="{{ f.alt }}" onClick="{{ f.abrir }}"><b>{{ f.total }}</b><span class="pilha"><i class="t-parcela" style="height: {{ f.parcela }}"></i><i class="t-fixa" style="height: {{ f.fixa }}"></i></span><span>{{ f.mes }}</span></button></sc-for></div></section>
<div class="segmento largo so-fone" role="group" aria-label="O que mostrar"><sc-for list="{{ abasFixas }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div>
<div class="metades {{ fixasClasse }}">
<section class="folha bloco m-fixas"><h2>Fixas</h2>
<sc-for list="{{ gruposFixas }}" as="g"><div class="titulo-acao menor"><h3>{{ g.nome }}</h3><span class="suave">{{ g.soma }}</span></div><ul class="fixas"><sc-for list="{{ g.itens }}" as="i"><li><button type="button" onClick="{{ i.abrir }}"><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ i.ic }}"></path></svg></span><span><b>{{ i.nome }}</b><small>{{ i.texto }}</small></span><span class="fixa-valor"><b class="num {{ i.valorClasse }}">{{ i.valor }}</b><small>{{ i.proxima }}</small></span></button></li></sc-for></ul></sc-for>
<sc-if value="{{ semFixas }}"><p class="vazio">Aluguel, internet, assinaturas e salário aparecem aqui quando você cadastra como fixos.</p></sc-if>
<sc-if value="{{ temParadas }}"><div class="titulo-acao menor"><h3>Pausadas e encerradas</h3></div><ul class="paradas"><sc-for list="{{ paradas }}" as="p"><li><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ p.ic }}"></path></svg></span><button type="button" class="parada" onClick="{{ p.abrir }}"><b>{{ p.nome }}</b><small>{{ p.texto }}</small></button><button type="button" class="botao linha" onClick="{{ p.retomar }}">Retomar</button></li></sc-for></ul><sc-if value="{{ maisEncerradas }}"><button type="button" class="elo" onClick="{{ maisEncerradas }}">{{ maisEncerradasNome }}</button></sc-if></sc-if>
</section>
<section class="folha bloco m-parcelas"><h2>Parceladas</h2>
<sc-if value="{{ temCarne }}"><p class="nota">{{ carnesTexto }}</p><ul class="carnes">
<sc-for list="{{ carnes }}" as="k"><li>
<div class="entre"><b>{{ k.nome }}</b><span>{{ k.parcela }} por mês</span></div>
<div class="carne" role="img" aria-label="{{ k.alt }}"><sc-for list="{{ k.blocos }}" as="b"><i class="{{ b.classe }}">{{ b.n }}</i></sc-for></div>
<div class="entre pe-carne"><span class="suave">{{ k.texto }}</span><sc-if value="{{ k.antecipar }}"><button type="button" class="elo" onClick="{{ k.antecipar }}">Antecipar parcelas</button></sc-if></div>
</li></sc-for>
</ul></sc-if>
<sc-if value="{{ semCarne }}"><p class="vazio">Nenhuma compra parcelada em aberto.</p></sc-if>
</section>
</div>
</sc-if>
<sc-if value="{{ em.fixaAberta }}">
<ul class="escuro faixa"><sc-for list="{{ faixa }}" as="n"><li class="{{ n.classe }}"><span>{{ n.nome }}</span><b>{{ n.valor }}</b></li></sc-for></ul>
<div class="metades">
<section class="folha bloco"><div class="titulo-acao"><h2>Próximos lançamentos</h2><span class="botoes"><sc-for list="{{ acoesFixa }}" as="a"><button type="button" class="botao linha" onClick="{{ a.pick }}">{{ a.nome }}</button></sc-for></span></div>
<sc-if value="{{ semProximos }}"><p class="nota">{{ semProximos }}</p></sc-if>
<sc-if value="{{ temProximos }}"><ul class="vindouros"><sc-for list="{{ proximos }}" as="x"><li class="{{ x.classe }}"><sc-if value="{{ x.editar }}"><button type="button" class="vindouro" title="{{ x.editarAlt }}" onClick="{{ x.editar }}"><span><b>{{ x.nome }}</b><small>{{ x.texto }}</small></span><b class="num">{{ x.valor }}</b><svg class="ic lapis" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20v-4L15.500 4.500l4 4L8 20H4Z"></path></svg><span class="sr">{{ x.editarAlt }}</span></button></sc-if><sc-if value="{{ x.semEditar }}"><div class="vindouro"><span><b>{{ x.nome }}</b><small>{{ x.texto }}</small></span><b class="num">{{ x.valor }}</b></div></sc-if><sc-if value="{{ x.pagar }}"><button type="button" class="situacao-pg {{ x.situacao }}" aria-label="{{ x.pagarAlt }}" onClick="{{ x.pagar }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg>{{ x.acao }}</button></sc-if><sc-if value="{{ x.pular }}"><button type="button" class="elo" aria-label="{{ x.pularAlt }}" onClick="{{ x.pular }}">{{ x.pularNome }}</button></sc-if></li></sc-for></ul></sc-if>
<sc-if value="{{ acabaEm }}"><p class="nota">{{ acabaEm }}</p></sc-if>
<sc-if value="{{ maisProximos }}"><button type="button" class="elo" onClick="{{ maisProximos }}">Mostrar mais seis meses</button></sc-if></section>
<section class="folha bloco"><h2>{{ histTitulo }}</h2>
<ul class="fixas passadas"><sc-for list="{{ historicoFixa }}" as="x"><li><button type="button" aria-label="{{ x.alt }}" onClick="{{ x.abrir }}"><span><b>{{ x.nome }}</b><small>{{ x.texto }}</small></span><b class="num">{{ x.valor }}</b></button></li></sc-for></ul>
<sc-if value="{{ semHistorico }}"><p class="vazio">Nada ainda. Cada mês marcado aparece aqui com o valor e a data de verdade.</p></sc-if>
<sc-if value="{{ maisHistorico }}"><button type="button" class="elo" onClick="{{ maisHistorico }}">{{ maisHistoricoNome }}</button></sc-if></section>
</div>
</sc-if>
`;

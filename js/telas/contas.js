'use strict';
/* Contas: o que vence e o que falta receber, em lista, do mais urgente ao mais distante, ou em calendário. */
const LINHA_DE_CONTA = `<li><sc-if value="{{ c.arte }}"><span class="mini" aria-hidden="true" style="background: {{ c.arte }}"></span></sc-if><sc-if value="{{ c.ic }}"><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ c.ic }}"></path></svg></span></sc-if><span class="conta-nome"><b>{{ c.nome }}</b><small class="{{ c.classe }}">{{ c.quando }}</small></span><span class="num {{ c.valorClasse }}">{{ c.valor }}</span><sc-if value="{{ c.pagar }}"><button type="button" class="situacao-pg {{ c.classe }} {{ c.acaoClasse }}" aria-label="{{ c.alt }}" onClick="{{ c.pagar }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ c.acaoIc }}"></path></svg><span class="so-largo">{{ c.acao }}</span></button></sc-if></li>`;
Object.assign(App.prototype, {
  /* Uma linha de conta, usada aqui e no painel. */
  linhaDaConta(c, arte) {
    const renda = c.kind === 'renda', quando = !c.vence && !renda ? 'Cartão sem dia de vencimento' : ((d) => (d === hoje() ? (renda ? 'Entra hoje' : 'Vence hoje') : (renda ? (c.naHora ? 'Entra em ' : 'Era para ') : c.naHora ? 'Agendado para ' : c.vencida ? 'Venceu em ' : 'Vence em ') + diaMes(d)))(renda || c.naHora ? c.data : c.vence);
    return {
      nome: c.nome, valor: (renda ? '+ ' : '') + real(c.valor), arte: c.cartao ? arte(c.cartao) : '', ic: c.cartao ? '' : this.icone(c.i.cat, c.kind), classe: c.vencida || (renda && !c.naHora) ? 'vencida' : '', valorClasse: renda ? 'entra' : '', quando, acao: renda ? 'Recebi' : 'Pagar', acaoIc: VISTO, alt: 'Marcar ' + c.nome + ' como ' + (renda ? 'recebido' : 'pago'),
      pagar: c.cartao ? this.abrirFatura(c.cartao, c.mes) : this.abrirPagamento(this.calc.ocorr(c.mes).find((x) => x.i.id === c.i.id && x.chave === c.alvos[0].chave))
    };
  },
  linhaDoDeposito(c, m) { return { nome: 'Guardar em ' + c.nome, valor: real(this.calc.plano(c, m)), ic: ICONES.investimentos, quando: 'Planejado para ' + nomeMes(m), acao: 'Depositei', acaoIc: VISTO, alt: 'Marcar depósito de ' + nomeMes(m) + ' em ' + c.nome, classe: '', valorClasse: 'guarda', pagar: () => this.depositar(c, m) }; },
  telaContas(b) {
    const { arte } = b, s = this.state, ver = s.config.contas, visoes = [['lista', 'Lista'], ['calendario', 'Calendário']].map(([id, nome]) => ({ nome, on: ver === id, pick: () => this.configurar({ contas: id }) }));
    if (ver === 'calendario') return { visoes, ...this.calendario(b) };
    const h = hoje(), m0 = mk(h), ultimo = m0 + s.contasMeses, fim = iso(ultimo, 31), d = new Date();
    d.setDate(d.getDate() + 7);
    const semana = iso(d.getFullYear() * 12 + d.getMonth(), d.getDate()), dia = (c) => this.calc.diaDe(c);
    const abertas = this.calc.abertos(ultimo).filter((c) => dia(c) <= fim && c.valor > 0).map((c) => ({ ...this.linhaDaConta(c, arte), v: c.valor, d: dia(c), tipo: c.kind === 'renda' ? 'receber' : 'pagar', atrasada: dia(c) < h }));
    const guardar = this.caixasAtivas().flatMap((c) => Array.from({ length: ultimo - m0 + 1 }, (_, n) => m0 + n).filter((m) => m >= c.inicio && this.calc.plano(c, m) > 0 && !this.calc.deposito(c, m)).map((m) => ({ ...this.linhaDoDeposito(c, m), v: this.calc.plano(c, m), d: iso(m, 31), tipo: 'guardar' })));
    const todas = [...abertas, ...guardar].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)), total = (t) => cent(soma(todas.filter((c) => c.tipo === t), (c) => c.v)), vis = todas.filter((c) => s.contasTipo === 'tudo' || c.tipo === s.contasTipo), pagar = total('pagar'), receber = total('receber'), atrasado = cent(soma(todas.filter((c) => c.atrasada && c.tipo === 'pagar'), (c) => c.v));
    const grupos = [['Atrasadas', (c) => c.atrasada], ['Próximos 7 dias', (c) => !c.atrasada && c.d <= semana], ...Array.from({ length: ultimo - m0 + 1 }, (_, n) => [(n ? '' : 'Ainda em ') + (n ? maiusc(nomeMes(m0 + n)) : nomeMes(m0)), (c) => !c.atrasada && c.d > semana && mk(c.d) === m0 + n])];
    return {
      emLista: true, visoes, titulo: pagar ? real(pagar) + ' para pagar' : 'Nada para pagar', texto: 'Até ' + diaMes(fim) + ' de ' + fim.slice(0, 4) + '.',
      faixa: [{ nome: 'Atrasado', valor: real(atrasado), classe: atrasado ? 'alerta' : '' }, { nome: 'A pagar', valor: real(pagar) }, { nome: 'A receber', valor: real(receber) }, { nome: 'A guardar', valor: real(total('guardar')) }],
      tiposConta: [['tudo', 'Tudo'], ['pagar', 'A pagar'], ['receber', 'A receber'], ['guardar', 'A guardar']].map(([id, nome]) => ({ nome, on: s.contasTipo === id, pick: () => this.setState({ contasTipo: id }) })),
      gruposConta: grupos.map(([nome, f]) => ({ nome, contas: vis.filter(f) })).filter((g) => g.contas.length).map((g) => ({ ...g, soma: plural(g.contas.length, 'item', 'itens') })), semConta: !vis.length,
      maisUmMes: s.contasMeses < 12 ? () => this.setState({ contasMeses: s.contasMeses + 1 }) : null, maisUmMesNome: 'Mostrar ' + nomeMes(ultimo + 1) + ' também'
    };
  }
});

MODELOS.contas = `
<sc-if value="{{ em.telaContas }}">
<ul class="escuro faixa"><sc-for list="{{ faixa }}" as="n"><li class="{{ n.classe }}"><span>{{ n.nome }}</span><b>{{ n.valor }}</b></li></sc-for></ul>
<sc-if value="{{ emLista }}"><section class="folha bloco">
<div class="segmento largo" role="group" aria-label="O que mostrar"><sc-for list="{{ tiposConta }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div>
<sc-for list="{{ gruposConta }}" as="g"><div class="grupo-conta"><div class="titulo-acao"><h2>{{ g.nome }}</h2><span class="suave">{{ g.soma }}</span></div><ul class="contas"><sc-for list="{{ g.contas }}" as="c">${LINHA_DE_CONTA}</sc-for></ul></div></sc-for>
<sc-if value="{{ semConta }}"><p class="vazio">Nada em aberto até lá.</p></sc-if>
<sc-if value="{{ maisUmMes }}"><button type="button" class="botao linha" onClick="{{ maisUmMes }}">{{ maisUmMesNome }}</button></sc-if>
</section></sc-if>
[[calendario]]
</sc-if>
`;

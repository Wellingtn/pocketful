'use strict';
/* A segunda visão de Contas: o mês em calendário, e o dia escolhido ao lado. */
Object.assign(App.prototype, {
  calendario({ m, arte }) {
    const h = hoje(), l = this.calc.noMes(m), total = (lado, feito) => cent(soma(l.filter((e) => e.lado === lado && (e.estado === 'feito') === feito), (e) => e.valor)), pagar = total('sai', false), atraso = l.filter((e) => e.estado === 'atraso' && e.lado === 'sai'), nm = nomeMes(m);
    /* Sem escolha, abre no dia de hoje; em outro mês, no primeiro dia com algo em aberto. */
    const dia = mk(this.state.contasDia || '0-01') === m ? this.state.contasDia : m === mk(h) ? h : (l.find((e) => e.estado !== 'feito') || l[0] || { d: iso(m, 1) }).d;
    const linhas = l.map((e) => ({ ...e, linha: e.conta ? this.linhaDaConta(e.conta, arte) : e.caixa ? this.linhaDoDeposito(e.caixa, m) : this.linhaDoMovimento(e.mov, arte) }));
    const escolher = (d) => { this.setState({ contasDia: d }); const p = document.querySelector('.cal-dia'); if (p) p.scrollIntoView({ block: 'nearest' }); };
    const casa = (n) => {
      const d = iso(m, n), do_ = linhas.filter((e) => e.d === d), rende = cent(soma(do_, (e) => ({ entra: 1, volta: 1, nota: 0 }[e.lado] ?? -1) * e.valor)), estado = { feito: '', previsto: ', previsto', atraso: ', atrasado' };
      return {
        n, d, on: d === dia, foco: d === dia ? '0' : '-1', classe: d === h ? 'hoje' : '', total: do_.length && rende ? (rende > 0 ? '+' : '\u2212') + inteiro(Math.abs(rende)) : '', pick: () => escolher(d),
        itens: do_.slice(0, 3).map((e) => ({ classe: 'l-' + e.lado + ' e-' + e.estado, nome: (e.conta && e.conta.curto) || e.linha.nome })), mais: do_.length > 3 ? '+' + (do_.length - 3) : '',
        alt: n + ' de ' + nm + (d === h ? ', hoje' : '') + ': ' + (do_.length ? do_.slice(0, 3).map((e) => e.linha.nome + ' ' + e.linha.valor + estado[e.estado]).join('; ') + (do_.length > 3 ? ' e mais ' + (do_.length - 3) : '') : 'nada')
      };
    };
    const vazias = diaDaSemana(iso(m, 1)), casas = [...Array.from({ length: vazias }, () => ({})), ...Array.from({ length: diasNo(m) }, (_, n) => casa(n + 1)), ...Array.from({ length: (7 - (vazias + diasNo(m)) % 7) % 7 }, () => ({}))], longe = diasAte(dia), do_ = linhas.filter((e) => e.d === dia);
    return {
      emCalendario: true, titulo: pagar ? real(pagar) + ' para pagar em ' + nm : l.some((e) => e.lado === 'sai') ? 'Tudo pago em ' + nm : 'Nada para pagar em ' + nm,
      texto: atraso.length ? plural(atraso.length, 'conta atrasada', 'contas atrasadas') + ', somando ' + real(soma(atraso, (e) => e.valor)) + '.' : 'Cada valor aparece no dia em que o dinheiro se move. Compra no crédito aparece no dia da fatura.',
      faixa: [{ nome: 'A pagar', valor: real(pagar), classe: atraso.length ? 'alerta' : '' }, { nome: 'Já pago', valor: real(total('sai', true)) }, { nome: 'A receber', valor: real(total('entra', false)) }, { nome: 'Já recebido', valor: real(total('entra', true)) }],
      calNome: maiusc(nm) + ' de ' + ano(m), calCabeca: SEMANA.map((nome, n) => ({ nome, inteiro: SEMANA_INTEIRA[n] })), semanas: Array.from({ length: Math.ceil(casas.length / 7) }, (_, n) => ({ casas: casas.slice(n * 7, n * 7 + 7) })),
      diaNome: diaMes(dia), diaTexto: maiusc(SEMANA_INTEIRA[diaDaSemana(dia)]) + ', ' + (longe === 0 ? 'hoje' : longe === 1 ? 'amanhã' : longe === -1 ? 'ontem' : longe > 0 ? 'daqui a ' + longe + ' dias' : 'há ' + -longe + ' dias'), diaContas: do_.map((e) => e.linha), diaVazio: !do_.length,
      /* As setas andam pelos dias, como em qualquer calendário. */
      andar: (e) => {
        const passo = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], n = +dia.slice(8) + (passo || 0);
        if (!passo) return;
        e.preventDefault();
        if (n < 1 || n > diasNo(m)) return;
        this.setState({ contasDia: iso(m, n) });
        const b = document.querySelector('[data-dia="' + iso(m, n) + '"]');
        if (b) b.focus();
      }
    };
  },
  /* O que já aconteceu, na mesma linha das contas em aberto. O botão abre o detalhe, onde dá para mudar ou desfazer. */
  linhaDoMovimento(v, arte) {
    const s = this.state, caixa = v.caixa && s.caixas.find((c) => c.id === v.caixa), cartao = v.cartao && s.cartoes.find((c) => c.id === v.cartao), base = { arte: '', ic: ICONES.etiqueta, classe: '', acaoClasse: 'pago', acaoIc: VISTO, pagar: null }, verCaixa = caixa && !caixa.arquivada ? this.ir('caixinhas', caixa.id) : null, com = this.calc.nomeOrigem(v.origem, v.nota);
    if (v.tipo === 'deposito') return { ...base, ic: ICONES.investimentos, nome: 'Guardado em ' + (caixa ? caixa.nome : 'caixinha removida'), valor: real(v.valor), valorClasse: 'guarda', quando: v.extra ? 'Depósito a mais' : 'Depósito de ' + nomeMes(v.mes), acao: 'Depositado', alt: 'Ver depósito em ' + (caixa ? caixa.nome : ''), pagar: !verCaixa ? null : v.extra ? verCaixa : () => this.depositar(caixa, v.mes) };
    if (v.tipo === 'retirada') return { ...base, ic: ICONES.investimentos, nome: 'Retirado de ' + (caixa ? caixa.nome : 'caixinha removida'), valor: '+ ' + real(v.valor), valorClasse: 'guarda', quando: v.destino === 'conta' ? 'Voltou para a conta' : 'Foi para ' + (v.nota || 'outro lugar'), acao: 'Retirado', alt: 'Ver caixinha', pagar: verCaixa };
    if (v.tipo === 'fatura') return { ...base, ic: cartao ? '' : base.ic, arte: cartao ? arte(cartao) : '', nome: (v.parcial ? 'Parte da fatura ' : 'Fatura ') + (cartao ? cartao.nome : 'de cartão removido') + ' de ' + nomeMes(v.mes), valor: real(v.valor), valorClasse: '', quando: 'Pago com ' + com, acao: 'Pago', alt: 'Ver pagamento da fatura', pagar: !cartao ? null : !v.parcial ? this.abrirFatura(cartao, v.mes) : cartao.arquivado ? null : this.ir('cartoes', cartao.id, { mes: v.mes }) };
    const i = s.itens.find((x) => x.id === v.item), renda = v.tipo === 'receita';
    if (v.tipo === 'estorno') return { ...base, nome: 'Estorno de ' + (i ? i.nome : 'compra'), ic: i ? this.icone(i.cat, i.kind) : base.ic, valor: '+ ' + real(v.valor), valorClasse: 'entra', quando: { conta: 'Voltou para a conta', fatura: 'Entrou na fatura' }[v.destino] || 'Voltou de outra forma', acao: 'Estorno', alt: 'Ver a compra estornada', pagar: i && !i.arquivado ? () => this.editarItem(i) : null };
    const x = this.calc.cobrancaDe(v), parcela = x && x.g === 'parcela' ? this.calc.rotuloParcela(x) + ', ' : '', quando = parcela + (renda ? 'Recebido' : (parcela ? 'paga' : 'Pago') + ' com ' + com);
    return { ...base, nome: i ? i.nome : 'Lançamento removido', ic: i ? this.icone(i.cat, i.kind) : base.ic, valor: (renda ? '+ ' : '') + real(v.valor), valorClasse: renda ? 'entra' : '', quando, acao: renda ? 'Recebido' : 'Pago', alt: 'Ver ' + (renda ? 'recebimento' : 'pagamento') + ' de ' + (i ? i.nome : 'lançamento'), pagar: x ? this.abrirPagamento(x) : null };
  }
});

MODELOS.calendario = `
<sc-if value="{{ emCalendario }}"><div class="agenda">
<section class="folha bloco">
<table class="cal" aria-label="{{ calNome }}" onKeyDown="{{ andar }}">
<thead><tr><sc-for list="{{ calCabeca }}" as="s"><th scope="col" abbr="{{ s.inteiro }}">{{ s.nome }}</th></sc-for></tr></thead>
<tbody><sc-for list="{{ semanas }}" as="s"><tr><sc-for list="{{ s.casas }}" as="d"><td><sc-if value="{{ d.n }}"><button type="button" class="{{ d.classe }}" data-dia="{{ d.d }}" tabindex="{{ d.foco }}" aria-pressed="{{ d.on }}" aria-label="{{ d.alt }}" onClick="{{ d.pick }}"><span class="cal-topo"><b>{{ d.n }}</b><span class="cal-total">{{ d.total }}</span></span><span class="cal-itens"><sc-for list="{{ d.itens }}" as="i"><span class="cal-item {{ i.classe }}"><i></i><span>{{ i.nome }}</span></span></sc-for><sc-if value="{{ d.mais }}"><span class="cal-mais">{{ d.mais }}</span></sc-if></span></button></sc-if></td></sc-for></tr></sc-for></tbody>
</table>
<ul class="cal-legenda"><li class="cal-item l-sai e-feito"><i></i>Sai</li><li class="cal-item l-entra e-feito"><i></i>Entra</li><li class="cal-item l-guarda e-feito"><i></i>Caixinha</li><li class="cal-item l-sai e-previsto"><i></i>Ainda vai acontecer</li><li class="cal-item l-sai e-atraso"><i></i>Atrasado</li></ul>
</section>
<section class="folha bloco cal-dia" aria-live="polite"><h2>{{ diaNome }}</h2><p class="nota">{{ diaTexto }}</p>
<ul class="contas"><sc-for list="{{ diaContas }}" as="c">${LINHA_DE_CONTA}</sc-for></ul>
<sc-if value="{{ diaVazio }}"><p class="vazio">Nada neste dia.</p></sc-if>
</section>
</div></sc-if>
`;

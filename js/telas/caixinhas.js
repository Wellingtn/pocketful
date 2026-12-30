'use strict';
/* Caixinhas de investimento e o detalhe de cada uma. */
Object.assign(App.prototype, {
  telaCaixinhas({ m }) {
    const todas = this.caixasAtivas(), ativas = todas.filter((c) => c.inicio <= m), falta = ativas.filter((c) => !this.calc.deposito(c, m) && this.calc.plano(c, m));
    return {
      titulo: todas.length ? real(soma(todas, (x) => this.calc.totalCaixa(x, m))) + ' guardados' : 'Suas caixinhas e metas',
      texto: !todas.length ? 'Cada caixinha guarda um valor por mês. Se quiser, ela pode ter uma meta e um prazo.' : !ativas.length ? 'Nenhuma caixinha tinha começado em ' + nomeMes(m) + '.' : falta.length ? 'Em ' + nomeMes(m) + ' ainda ' + (falta.length > 1 ? 'faltam ' : 'falta ') + real(soma(falta, (x) => this.calc.plano(x, m))) + ' do planejado.' : 'Todos os depósitos de ' + nomeMes(m) + ' estão feitos.',
      novaCaixa: () => this.abrir({ k: 'caixa', nome: '', valor: '', meta: '', prazo: '' }),
      cofres: todas.map((c) => ({ nome: c.nome, total: real(this.calc.totalCaixa(c, m)), classe: this.calc.deposito(c, m) ? 'feito' : '', status: this.situacao(c, m), ...this.resumoDaMeta(c), barras: c.meta ? [] : this.acumulado(c, m, 12), abrir: this.ir('caixinhas', c.id) }))
    };
  },
  caixaAberta({ m }, c) {
    const ult = Math.max(m, c.inicio), passados = [];
    for (let x = ult; x >= c.inicio; x--) passados.push(x);
    const linha = (x) => {
      const v = this.calc.deposito(c, x), feito = !!v, atrasado = !feito && x < mk(hoje()), plano = this.calc.plano(c, x);
      return {
        nome: maiusc(nomeMes(x)) + ' ' + ano(x), classe: x === m ? 'atual' : '', valor: real(plano), feito, estado: atrasado ? 'falta' : '', difere: feito && v.valor !== plano ? 'Depositou ' + real(v.valor) : '', status: feito ? 'Depositado' : atrasado ? 'Não depositado' : 'Marcar depósito',
        icone: feito ? 'm5 12.500 4.500 4.500L19 7.500' : 'M6 6h12v12H6Z', marcar: () => this.depositar(c, x),
        mudarAlt: 'Mudar valor de ' + nomeMes(x) + ' de ' + ano(x), mudar: () => this.abrir({ k: 'valor', cx: c.id, m: x, valor: escreve(this.calc.plano(c, x)), escopo: 'um', n: '3' })
      };
    };
    return {
      voltar: this.ir('caixinhas'), voltarNome: 'Todas as caixinhas', titulo: c.nome, texto: (this.calc.plano(c, m) ? 'Plano atual de ' + real(this.calc.plano(c, m)) + ' por mês' : 'Sem valor fixo por mês') + ', desde ' + nomeMes(c.inicio) + ' de ' + ano(c.inicio) + '.',
      retirar: () => this.abrir({ k: 'retirar', cx: c.id, valor: '', data: hoje(), destino: 'conta', nota: '' }), podeRetirar: this.calc.totalCaixa(c, Infinity) > 0,
      acaoTopo: { nome: c.meta ? 'Editar caixinha' : 'Editar ou criar meta', pick: () => this.abrir({ k: 'caixa', id: c.id, nome: c.nome, valor: '', meta: c.meta ? escreve(c.meta.valor) : '', prazo: c.meta && c.meta.prazo !== null ? iso(c.meta.prazo, 31) : '' }) }, depositarExtra: () => this.depositarExtra(c),
      cx: {
        ...this.resumoDaMeta(c), total: real(this.calc.totalCaixa(c, m)), status: this.situacao(c, m), classe: this.calc.deposito(c, m) ? 'feito' : '', barras: this.acumulado(c, m, 8),
        saidas: this.calc.saidasDaCaixa(c).map((x) => ({ nome: x.nome, dia: diaMes(x.data) + ' de ' + x.data.slice(0, 4), valor: '\u2212 ' + real(x.valor), excluir: x.retirada ? () => this.excluirRetirada(x.retirada) : null })), temSaidas: this.calc.saidasDaCaixa(c).length > 0, extras: this.calc.extrasDaCaixa(c).map((v) => ({ dia: diaMes(v.data) + ' de ' + v.data.slice(0, 4), valor: '+ ' + real(v.valor), excluir: () => this.excluirRetirada(v.id) })), temExtras: this.calc.extrasDaCaixa(c).length > 0,
        tabelas: [{ nome: 'Até ' + nomeMes(ult), meses: passados.map(linha) }, { nome: 'Próximos meses', meses: [1, 2, 3].map((d) => linha(ult + d)) }]
      }
    };
  },
  situacao(c, m) { return c.inicio > m ? 'Começa em ' + nomeMes(c.inicio) : this.calc.deposito(c, m) ? 'Depósito de ' + nomeMes(m) + ' feito' : this.calc.plano(c, m) ? 'Falta depositar ' + real(this.calc.plano(c, m)) : 'Sem valor fixo por mês'; },
  /* A meta em poucas palavras: quanto já tem, e se o ritmo atual chega lá. */
  resumoDaMeta(c) {
    const t = this.calc.meta(c);
    if (!t) return { temMeta: false };
    const quando = (m) => nomeMes(m) + ' de ' + ano(m);
    return {
      temMeta: true, metaW: t.parte * 100 + '%', metaPct: Math.floor(t.parte * 100) + '%', metaDe: 'de ' + real(t.valor), metaFalta: real(t.falta), metaPrazo: t.prazo === null ? 'Sem prazo' : maiusc(quando(t.prazo)), metaClasse: t.falta && !t.noPrazo ? 'alerta' : '',
      metaTexto: !t.falta ? 'Meta alcançada' : t.vencida ? 'O prazo passou em ' + quando(t.prazo) : t.chega === null ? 'Sem depósitos planejados, não há como prever' : 'Chega em ' + quando(t.chega) + (t.prazo === null ? '' : t.noPrazo ? ', dentro do prazo' : ', depois do prazo'),
      metaDica: t.falta && !t.noPrazo && t.precisa ? 'Para chegar no prazo, guarde ' + real(t.precisa) + ' por mês.' : '', metaChega: !t.falta ? 'Já chegou' : t.chega === null ? 'Sem previsão' : maiusc(quando(t.chega))
    };
  },
  acumulado(c, m, quantos) {
    const ult = Math.max(m, c.inicio), r = [];
    for (let x = Math.max(c.inicio, ult - quantos + 1); x <= ult; x++) r.push({ x, v: this.calc.totalCaixa(c, x) });
    const maior = Math.max(1, ...r.map((b) => b.v));
    return r.map((b) => ({ mes: curto(b.x), v: inteiro(b.v), h: b.v / maior * 100 + '%' }));
  }
});

MODELOS.caixinhas = `
<sc-if value="{{ em.telaCaixinhas }}">
<div class="cofres">
<sc-for list="{{ cofres }}" as="c"><button type="button" class="cofre" onClick="{{ c.abrir }}"><span class="cofre-nome">{{ c.nome }}</span><b>{{ c.total }}</b><span class="cofre-situacao"><i class="{{ c.classe }}"></i>{{ c.status }}</span><sc-if value="{{ c.temMeta }}"><span class="cofre-meta"><span class="entre"><span>{{ c.metaDe }}</span><b>{{ c.metaPct }}</b></span><span class="trilho-ouro"><i style="width: {{ c.metaW }}"></i></span><small>{{ c.metaTexto }}</small></span></sc-if><span class="cofre-barras" aria-hidden="true"><sc-for list="{{ c.barras }}" as="b"><i style="height: {{ b.h }}"></i></sc-for></span></button></sc-for>
<button type="button" class="cofre novo" onClick="{{ novaCaixa }}"><span class="mais-roda"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></span>Criar caixinha</button>
</div>
</sc-if>

<sc-if value="{{ em.caixaAberta }}">
<section class="folha bloco">
<div class="entre" style="align-items: center"><span class="guardado">{{ cx.total }}</span><span class="situacao"><i class="{{ cx.classe }}"></i>{{ cx.status }}</span><span class="botoes"><button type="button" class="botao linha" onClick="{{ depositarExtra }}">Depósito a mais</button><sc-if value="{{ podeRetirar }}"><button type="button" class="botao linha" onClick="{{ retirar }}">Retirar dinheiro</button></sc-if></span></div>
<sc-if value="{{ cx.temMeta }}"><div class="meta-aberta"><div class="entre"><b>{{ cx.metaTexto }}</b><span>{{ cx.metaPct }} {{ cx.metaDe }}</span></div><span class="trilho-ouro"><i style="width: {{ cx.metaW }}"></i></span><dl><div><dt>Falta</dt><dd>{{ cx.metaFalta }}</dd></div><div><dt>Prazo</dt><dd>{{ cx.metaPrazo }}</dd></div><div><dt>No ritmo atual</dt><dd class="{{ cx.metaClasse }}">{{ cx.metaChega }}</dd></div></dl><sc-if value="{{ cx.metaDica }}"><p class="nota">{{ cx.metaDica }}</p></sc-if></div></sc-if>
<div class="degraus" role="img" aria-label="Total guardado mês a mês"><sc-for list="{{ cx.barras }}" as="b"><div><b>{{ b.v }}</b><span class="degrau"><i style="height: {{ b.h }}"></i></span><span>{{ b.mes }}</span></div></sc-for></div>
<sc-for list="{{ cx.tabelas }}" as="t">
<h3 class="subtitulo">{{ t.nome }}</h3>
<table class="meses">
<thead><tr><th scope="col" style="width: 32%">Mês</th><th scope="col" class="dir" style="width: 20%">Planejado</th><th scope="col" style="width: 28%">Depósito</th><th scope="col" style="width: 20%"><span class="sr">Mudar valor</span></th></tr></thead>
<tbody><sc-for list="{{ t.meses }}" as="l"><tr><th scope="row" class="{{ l.classe }}">{{ l.nome }}</th><td class="dir num">{{ l.valor }}<sc-if value="{{ l.difere }}"><small class="difere">{{ l.difere }}</small></sc-if></td><td><button type="button" class="deposito {{ l.estado }}" aria-pressed="{{ l.feito }}" onClick="{{ l.marcar }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ l.icone }}"></path></svg><span class="so-largo">{{ l.status }}</span></button></td><td class="dir"><button type="button" class="elo" aria-label="{{ l.mudarAlt }}" onClick="{{ l.mudar }}">Mudar<span class="so-largo">&nbsp;valor</span></button></td></tr></sc-for></tbody>
</table>
</sc-for>
<sc-if value="{{ cx.temExtras }}"><h3 class="subtitulo">Depósitos a mais</h3><ul class="saidas"><sc-for list="{{ cx.extras }}" as="x"><li><span><b>Fora do plano</b><small>{{ x.dia }}</small></span><span class="num guarda">{{ x.valor }}</span><button type="button" class="elo" onClick="{{ x.excluir }}">Excluir</button></li></sc-for></ul></sc-if>
<sc-if value="{{ cx.temSaidas }}"><h3 class="subtitulo">O que já saiu</h3><ul class="saidas"><sc-for list="{{ cx.saidas }}" as="x"><li><span><b>{{ x.nome }}</b><small>{{ x.dia }}</small></span><span class="num">{{ x.valor }}</span><sc-if value="{{ x.excluir }}"><button type="button" class="elo" onClick="{{ x.excluir }}">Excluir</button></sc-if></li></sc-for></ul></sc-if>
</section>
</sc-if>
`;

'use strict';
/* Análises: como foi o mês e o que está mudando com o tempo. */
Object.assign(App.prototype, {
  telaMes({ m, T, pagos }) {
    const A = this.calc.tot(m - 1), dif = cent(T.desp - A.desp), antes = nomeMes(m - 1), a = this.calc.porCat(T.d), b = this.calc.porCat(A.d), mudou = [...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => ({ k, d: cent((a[k] || 0) - (b[k] || 0)) })).sort((x, y) => y.d - x.d), subiu = A.desp ? mudou[0] : null, caiu = A.desp ? mudou[mudou.length - 1] : null;
    return {
      titulo: !T.desp && !T.renda ? 'Nada em ' + nomeMes(m) : !A.desp ? 'Você gastou ' + real(T.desp) + ' em ' + nomeMes(m) : Math.abs(dif) < 1 ? 'Você gastou o mesmo que em ' + antes : 'Você gastou ' + real(Math.abs(dif)) + (dif > 0 ? ' a mais' : ' a menos') + ' que em ' + antes, texto: T.renda || T.desp ? 'Entraram ' + real(T.renda) + ' e saíram ' + real(T.desp) + '.' : '',
      fatos: [
        { nome: 'Sobrou da renda', valor: T.renda ? Math.round(T.res / T.renda * 100) + '%' : 'Sem renda', classe: T.res < 0 ? 'negativo' : '', nota: T.renda ? (T.res >= 0 ? real(T.res) + ' de ' + real(T.renda) + '.' : 'Faltaram ' + real(-T.res) + '.') : 'Nenhuma receita no mês.' },
        { nome: 'O que mais subiu', valor: subiu && subiu.d > 0 ? subiu.k : 'Nada', classe: '', nota: subiu && subiu.d > 0 ? real(subiu.d) + ' a mais que em ' + antes + '.' : A.desp ? 'Nenhuma categoria passou de ' + antes + '.' : 'Sem despesas em ' + antes + ' para comparar.' },
        { nome: 'O que mais caiu', valor: caiu && caiu.d < 0 ? caiu.k : 'Nada', classe: '', nota: caiu && caiu.d < 0 ? real(-caiu.d) + ' a menos que em ' + antes + '.' : A.desp ? 'Nenhuma categoria ficou abaixo de ' + antes + '.' : 'Sem despesas em ' + antes + ' para comparar.' }
      ],
      ...this.ritmo(T, A, m), mesAntesCurto: maiusc(antes), temDespesa: T.d.length > 0, semDespesa: !T.d.length, formasMes: pagos.map((p) => ({ nome: p.nome, arte: p.arte, valor: real(p.v), w: p.v / pagos[0].v * 100 + '%' }))
    };
  },
  telaEvolucao({ m }) {
    const n = Math.max(6, +this.state.config.periodo), janela = this.meses(m, n), l = janela.map((x) => ({ x, r: this.calc.tot(x).res })).filter((t) => t.x <= mk(hoje())), melhor = l.reduce((a, t) => (!a || t.r > a.r ? t : a), null), media = l.length ? cent(soma(l, (t) => t.r) / l.length) : 0;
    return {
      titulo: l.length < 2 ? 'A evolução aparece com dois meses' : media >= 0 ? 'Sobram ' + real(media) + ' por mês, em média' : 'Faltam ' + real(-media) + ' por mês, em média', texto: l.length < 2 ? 'Continue lançando, e aqui aparece o que mudou de um mês para o outro.' : 'O melhor mês foi ' + nomeMes(melhor.x) + ' de ' + ano(melhor.x) + ', com ' + real(melhor.r) + '.',
      periodos: [['6', '6 meses'], ['12', '12 meses']].map(([v, nome]) => ({ nome, on: n === +v, pick: () => this.configurar({ periodo: v }) })), evolucaoClasse: 'n' + janela.length, ...this.saldos(janela, m), ...this.categoriasPorMes(janela, m)
    };
  },
  categoriasPorMes(janela, m) {
    const LIMITE = 9, s = this.state, T = this.calc.tot(m), A = this.calc.tot(m - 1), agora = this.calc.porCat(T.d), antes = this.calc.porCat(A.d), meses = janela.map((x) => ({ x, c: x === m ? agora : this.calc.porCat(this.calc.tot(x).d) })), soma6 = {};
    meses.forEach(({ c }) => Object.keys(c).forEach((k) => { soma6[k] = (soma6[k] || 0) + c[k]; }));
    const nomes = Object.keys(soma6).sort((a, b) => (agora[b] || 0) - (agora[a] || 0) || soma6[b] - soma6[a]);
    const maior = Math.max(1, ...Object.values(agora)), teto = Math.max(1, ...meses.map(({ c }) => Math.max(0, ...Object.values(c))));
    const categorias = nomes.slice(0, s.todas ? nomes.length : LIMITE).map((k) => {
      const v = agora[k] || 0, d = Math.round(v - (antes[k] || 0));
      return {
        nome: k, ic: this.icone(k, 'despesa'), valor: real(v), w: (v / maior * 100).toFixed(1) + '%', abrir: this.ir('lancamentos', '', { cat: k, filtro: 'tudo', busca: '' }),
        dif: !A.desp ? '' : d === 0 ? 'igual a ' + curto(m - 1) : dinheiro.simbolo + ' ' + inteiro(Math.abs(d)) + (d > 0 ? ' a mais' : ' a menos'),
        cels: meses.map(({ x, c }) => ({ mes: curto(x), v: c[k] ? inteiro(c[k]) : '', classe: c[k] ? 'k' + (1 + Math.min(4, Math.floor(Math.sqrt(c[k] / teto) * 5))) : 'k0' }))
      };
    });
    return {
      categorias, temCategoria: nomes.length > 0, semCategoria: !nomes.length, calorMeses: janela.map((x) => ({ nome: curto(x) })),
      maisCategorias: nomes.length <= LIMITE ? '' : s.todas ? 'Mostrar menos' : 'Ver todas as ' + nomes.length + ' categorias', alternarCategorias: () => this.setState({ todas: !s.todas })
    };
  },
  saldos(janela, m) {
    const r = janela.map((x) => ({ x, v: this.calc.tot(x).res })), alto = Math.max(0, ...r.map((o) => o.v)), baixo = Math.max(0, ...r.map((o) => -o.v)), esc = 190 / ((alto + baixo) || 1);
    return {
      topoH: alto * esc + 24 + 'px', baseH: baixo ? baixo * esc + 24 + 'px' : '0px',
      saldos: r.map(({ x, v }) => ({
        mes: curto(x), on: x === m, alt: maiusc(nomeMes(x)) + ': ' + real(v), abrir: () => { this.setState({ mes: x, dia: null }); this.ir('mes')(); },
        hPos: Math.max(0, v * esc) + 'px', hNeg: Math.max(0, -v * esc) + 'px', rotPos: v >= 0 ? inteiro(v) : '', rotNeg: v < 0 ? '\u2212' + inteiro(-v) : ''
      }))
    };
  },
  ritmo(T, A, m) {
    const s = this.state;
    const acumular = (d, x) => { const v = []; let t = 0; for (let dia = 1; dia <= diasNo(x); dia++) { t += soma(d.filter((o) => o.dia === dia), (o) => o.valor); v.push(t); } return v; };
    const antes = acumular(A.d, m - 1), agora = m === mk(hoje()) ? acumular(T.d, m).slice(0, +hoje().slice(8)) : acumular(T.d, m);
    const maior = Math.max(100, T.desp, A.desp), passo = redondo(maior / 5), teto = Math.ceil(maior / passo) * passo, px = (i) => (i / 30 * 600).toFixed(1), py = (v) => 198 - v / teto * 190;
    const linha = (v) => v.map((y, i) => (i ? 'L' : 'M') + px(i) + ' ' + py(y).toFixed(1)).join(' ');
    const dia = Math.min(s.dia === null ? agora.length : s.dia, agora.length), va = agora[dia - 1] || 0, d = va - (antes[Math.min(dia, antes.length) - 1] || 0);
    const comparar = !A.desp ? '.' : ', ' + (Math.abs(d) < 1 ? 'o mesmo que' : real(Math.abs(d)) + (d > 0 ? ' a mais que' : ' a menos que')) + ' no mesmo ponto de ' + nomeMes(m - 1) + '.';
    return {
      ritmoTexto: 'Até o dia ' + dia + ' você gastou ' + real(va) + comparar, ritmoAgora: linha(agora), ritmoAntes: linha(antes),
      ritmoGrade: [1, 0.5, 0].map((g) => ({ y: py(teto * g) / 2 + '%', v: g ? dinheiro.simbolo + ' ' + inteiro(teto * g) : '' })),
      ritmoOn: s.dia !== null, ritmoX: (dia - 1) / 30 * 100 + '%', pontoX: (dia - 1) / 30 * 100 + '%', pontoY: py(va) / 2 + '%',
      ritmoMove: (e) => { const q = e.currentTarget.getBoundingClientRect(), n = Math.max(1, Math.min(31, Math.round((e.clientX - q.left) / q.width * 30) + 1)); if (n !== s.dia) this.setState({ dia: n }); },
      ritmoSai: () => this.setState({ dia: null })
    };
  }
});

MODELOS.mes = `
<sc-if value="{{ em.telaMes }}">
<ul class="fatos"><sc-for list="{{ fatos }}" as="x"><li class="folha"><h2>{{ x.nome }}</h2><b class="{{ x.classe }}">{{ x.valor }}</b><p class="nota">{{ x.nota }}</p></li></sc-for></ul>
<sc-if value="{{ temDespesa }}"><div class="folha dupla larga">
<section class="bloco">
<h2>Ritmo do mês</h2>
<p class="nota">{{ ritmoTexto }}</p>
<div class="ritmo" onMouseMove="{{ ritmoMove }}" onMouseLeave="{{ ritmoSai }}">
<sc-for list="{{ ritmoGrade }}" as="g"><div class="grade" style="top: {{ g.y }}">{{ g.v }}</div></sc-for>
<svg role="img" aria-label="Gasto acumulado por dia, comparado ao mês anterior" viewBox="0 0 600 200" preserveAspectRatio="none"><path class="antes" d="{{ ritmoAntes }}"></path><path class="agora" d="{{ ritmoAgora }}"></path></svg>
<sc-if value="{{ ritmoOn }}"><div class="cursor" style="left: {{ ritmoX }}"></div></sc-if>
<div class="ponto" style="left: {{ pontoX }}; top: {{ pontoY }}"></div>
</div>
<div class="eixo" aria-hidden="true"><span>dia 1</span><span>dia 16</span><span>dia 31</span></div>
<div class="chaves"><span><i></i>{{ mesCurto }}</span><span><i class="antes"></i>{{ mesAntesCurto }}</span></div>
</section>
<section class="bloco">
<h2>Como você pagou</h2>
<ul class="formas">
<sc-for list="{{ formasMes }}" as="p"><li><span class="mini" aria-hidden="true" style="background: {{ p.arte }}"></span><div><div class="entre"><span>{{ p.nome }}</span><b class="num">{{ p.valor }}</b></div><span class="trilho"><i style="width: {{ p.w }}"></i></span></div></li></sc-for>
</ul>
</section>
</div></sc-if>
<sc-if value="{{ semDespesa }}"><section class="folha bloco"><p class="vazio">Nenhuma despesa em {{ mesMin }}.</p></section></sc-if>
</sc-if>
`;
MODELOS.evolucao = `
<sc-if value="{{ em.telaEvolucao }}">
<div class="segmento largo" role="group" aria-label="Período"><sc-for list="{{ periodos }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div>
<section class="folha bloco">
<h2>Quanto sobrou em cada mês</h2>
<p class="nota">Receitas menos despesas. Tocar em um mês abre a análise dele.</p>
<div class="colunas">
<sc-for list="{{ saldos }}" as="b">
<button type="button" class="coluna" aria-pressed="{{ b.on }}" aria-label="{{ b.alt }}" onClick="{{ b.abrir }}">
<span class="cima" style="height: {{ topoH }}"><b>{{ b.rotPos }}</b><i class="sobe" style="height: {{ b.hPos }}"></i></span>
<span class="baixo" style="height: {{ baseH }}"><i class="desce" style="height: {{ b.hNeg }}"></i><b>{{ b.rotNeg }}</b></span>
<span class="rot">{{ b.mes }}</span>
</button>
</sc-for>
</div>
</section>
<section class="folha bloco">
<h2>Categorias mês a mês</h2>
<sc-if value="{{ temCategoria }}">
<p class="nota">Quanto mais forte a cor, maior o gasto. Tocar em uma categoria abre os lançamentos dela.</p>
<div class="rola"><div class="gastos {{ evolucaoClasse }}">
<div class="gasto gastos-topo" aria-hidden="true"><span>Categoria</span><span></span><span>{{ mesCurto }}</span><span></span><span class="celas"><sc-for list="{{ calorMeses }}" as="h"><span>{{ h.nome }}</span></sc-for></span></div>
<sc-for list="{{ categorias }}" as="c">
<button type="button" class="gasto" onClick="{{ c.abrir }}"><span class="nome-ic"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ c.ic }}"></path></svg>{{ c.nome }}</span><span class="trilho"><i style="width: {{ c.w }}"></i></span><span class="num">{{ c.valor }}</span><span class="dif">{{ c.dif }}</span><span class="celas"><sc-for list="{{ c.cels }}" as="q"><span class="cela {{ q.classe }}"><span class="sr">{{ q.mes }}: </span>{{ q.v }}</span></sc-for></span></button>
</sc-for>
</div></div>
<sc-if value="{{ maisCategorias }}"><button type="button" class="elo" onClick="{{ alternarCategorias }}" style="margin-block: 6px -12px">{{ maisCategorias }}</button></sc-if>
</sc-if>
<sc-if value="{{ semCategoria }}"><p class="vazio">Nenhuma despesa no período.</p></sc-if>
</section>
</sc-if>
`;

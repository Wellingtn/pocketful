'use strict';
/* Análises: como foi o mês e o que está mudando com o tempo. */
Object.assign(App.prototype, {
  /* Com qual mês comparar. "ano" é o mesmo mês do ano anterior, e acompanha a troca de mês. */
  mesComparado(m) { const c = this.state.comparar; return c === 'ano' ? m - 12 : /^\d+$/.test(c) && +c !== m ? +c : m - 1; },
  escolhaDeMes(m) {
    const s = this.state, quando = (x) => nomeMes(x) + ' de ' + ano(x), de = Math.min(m, this.calc.primeiroMes() ?? m), ate = Math.max(m, mk(hoje())), livres = Array.from({ length: ate - de + 1 }, (_, k) => ate - k).filter((x) => x !== m && x !== m - 1 && x !== m - 12), ic = ICONES.relogio;
    return this.lista('comparar', { rotulo: 'Comparar com', valor: livres.includes(+s.comparar) || s.comparar === 'ano' ? s.comparar : 'anterior', escolher: (comparar) => this.setState({ comparar, dia: null }), opcoes: [{ id: 'anterior', nome: 'Mês anterior', detalhe: quando(m - 1), ic }, ...(m - 12 >= de || s.comparar === 'ano' ? [{ id: 'ano', nome: 'Mesmo mês do ano anterior', detalhe: quando(m - 12), ic }] : []), ...livres.map((x) => ({ id: String(x), nome: maiusc(quando(x)), ic }))] });
  },
  /* Categorias em dois períodos, uma barra para cada. Serve para meses e para anos. */
  ladoALado({ cats }, nomeA, nomeB) {
    const s = this.state, LIMITE = 8, vis = cats.filter((c) => c.a || c.b), teto = Math.max(1, ...vis.flatMap((c) => [c.a, c.b]));
    return {
      comparadas: vis.slice(0, s.todas ? vis.length : LIMITE).map((c) => ({ nome: c.cat, ic: this.icone(c.cat, 'despesa'), a: real(c.a), b: real(c.b), wa: c.a ? 'max(2px, ' + c.a / teto * 100 + '%)' : '0', wb: c.b ? 'max(2px, ' + c.b / teto * 100 + '%)' : '0', dif: !c.dif ? 'Igual' : !c.b ? 'Não havia em ' + nomeB : !c.a ? 'Não teve em ' + nomeA : real(Math.abs(c.dif)) + (c.dif > 0 ? ' a mais' : ' a menos'), alt: maiusc(nomeB) + ': ' })),
      temComparadas: vis.length > 0, nomeA: maiusc(nomeA), nomeB: maiusc(nomeB), maisComparadas: vis.length > LIMITE ? () => this.setState({ todas: !s.todas }) : null, maisComparadasNome: s.todas ? 'Mostrar menos' : 'Ver todas as ' + vis.length + ' categorias'
    };
  },
  telaMes({ m, T, pagos }) {
    const x = this.mesComparado(m), nome = (y, outro) => nomeMes(y) + (ano(y) === ano(outro) ? '' : ' de ' + ano(y)), antes = nome(x, m), A = this.calc.tot(x), dif = cent(T.desp - A.desp), C = this.calc.comparar([m], [x]), ordem = [...C.cats].sort((a, b) => b.dif - a.dif), subiu = A.desp ? ordem[0] : null, caiu = A.desp ? ordem[ordem.length - 1] : null, aberto = m === mk(hoje()) && +hoje().slice(8) < diasNo(m);
    return {
      titulo: !T.desp && !T.renda ? 'Nada em ' + nomeMes(m) : !A.desp ? 'Você gastou ' + real(T.desp) + ' em ' + nomeMes(m) : Math.abs(dif) < 1 ? 'Você gastou o mesmo que em ' + antes : 'Você gastou ' + real(Math.abs(dif)) + (dif > 0 ? ' a mais' : ' a menos') + ' que em ' + antes,
      texto: T.renda || T.desp ? 'Entraram ' + real(T.renda) + ' e saíram ' + real(T.desp) + '.' + (A.renda || A.desp ? ' Em ' + antes + ', ' + real(A.renda) + ' e ' + real(A.desp) + '.' : '') + (aberto ? ' O mês ainda não terminou.' : '') : '', listaComparar: this.escolhaDeMes(m), ...this.ladoALado(C, nome(m, x), nome(x, m)),
      fatos: [
        { nome: 'Sobrou da renda', valor: T.renda ? Math.round(T.res / T.renda * 100) + '%' : 'Sem renda', classe: T.res < 0 ? 'negativo' : '', nota: T.renda ? (T.res >= 0 ? real(T.res) + ' de ' + real(T.renda) + '.' : 'Faltaram ' + real(-T.res) + '.') : 'Nenhuma receita no mês.' },
        { nome: 'O que mais subiu', valor: subiu && subiu.dif > 0 ? subiu.cat : 'Nada', classe: '', nota: subiu && subiu.dif > 0 ? real(subiu.dif) + ' a mais que em ' + antes + '.' : A.desp ? 'Nenhuma categoria passou de ' + antes + '.' : 'Sem despesas em ' + antes + ' para comparar.' },
        { nome: 'O que mais caiu', valor: caiu && caiu.dif < 0 ? caiu.cat : 'Nada', classe: '', nota: caiu && caiu.dif < 0 ? real(-caiu.dif) + ' a menos que em ' + antes + '.' : A.desp ? 'Nenhuma categoria ficou abaixo de ' + antes + '.' : 'Sem despesas em ' + antes + ' para comparar.' }
      ],
      ...this.ritmo(T, A, m, x, antes), mesAntesCurto: maiusc(antes), temDespesa: T.d.length > 0, semDespesa: !T.d.length, formasMes: pagos.map((p) => ({ nome: p.nome, arte: p.arte, valor: real(p.v), w: p.v / pagos[0].v * 100 + '%' }))
    };
  },
  telaEvolucao({ m }) {
    const s = this.state, n = Math.max(6, +s.config.periodo), periodos = [...[['6', '6 meses'], ['12', '12 meses']].map(([v, nome]) => ({ nome, on: !s.emAnos && n === +v, pick: () => { this.setState({ emAnos: false }); this.configurar({ periodo: v }); } })), { nome: 'Ano contra ano', on: s.emAnos, pick: () => this.setState({ emAnos: true }) }];
    if (s.emAnos) return { periodos, ...this.anos() };
    const janela = this.meses(m, n), h = mk(hoje()), l = janela.map((x) => ({ x, ...this.calc.tot(x) })).filter((t) => t.x < h), media = (k) => cent(soma(l, (t) => t[k]) / l.length), res = l.length ? media('res') : 0, quando = (x) => nomeMes(x) + ' de ' + ano(x);
    return {
      periodos, emMeses: true, titulo: l.length < 2 ? 'A evolução aparece com dois meses terminados' : res >= 0 ? 'Sobram ' + real(res) + ' por mês, em média' : 'Faltam ' + real(-res) + ' por mês, em média',
      texto: l.length < 2 ? 'Continue lançando, e aqui aparece o que mudou de um mês para o outro.' : 'Entram ' + real(media('renda')) + ' e saem ' + real(media('desp')) + ' por mês, de ' + (ano(l[0].x) === ano(l[l.length - 1].x) ? nomeMes(l[0].x) : quando(l[0].x)) + ' a ' + quando(l[l.length - 1].x) + '.' + (janela.includes(h) ? ' ' + maiusc(nomeMes(h)) + ' entra na média quando terminar.' : ''),
      fatos: this.fatosDaEvolucao(l), evolucaoClasse: 'n' + janela.length, ...this.colunas(janela.map((x) => ({ x, v: this.calc.tot(x).res, on: x === m, abrir: () => { this.setState({ mes: x, dia: null }); this.ir('mes')(); } }))), ...this.categoriasPorMes(janela, m)
    };
  },
  /* O melhor mês, para onde vão os gastos e a categoria que mais cresceu. Cada número diz de quais meses veio. */
  fatosDaEvolucao(l) {
    const t = this.calc.tendencia(), melhor = l.reduce((a, x) => (!a || x.res > a.res ? x : a), null), falta = { valor: 'Ainda não dá', classe: '', nota: 'Aparece com dois meses terminados.' }, nomes = (a) => (a.length > 1 ? curto(a[0]) + ' a ' : '') + curto(a[a.length - 1]);
    const por = (v) => cent(v / t.k), dif = t ? por(t.a.desp - t.b.desp) : 0, igual = t && Math.abs(dif) < Math.max(1, por(t.b.desp) * 0.03), subiu = t && [...t.cats].sort((a, b) => b.dif - a.dif)[0], base = t ? nomes(t.depois) + ' contra ' + nomes(t.antes) + '.' : '';
    return [
      { nome: 'Mês de maior economia', ...(!melhor ? falta : melhor.res > 0 ? { valor: maiusc(nomeMes(melhor.x)), classe: '', nota: 'Sobraram ' + real(melhor.res) + (melhor.renda ? ', ' + Math.round(melhor.res / melhor.renda * 100) + '% da renda.' : '.') } : { valor: 'Nenhum', classe: 'negativo', nota: 'As despesas passaram das receitas em todos os meses.' }) },
      { nome: 'Os gastos estão', ...(!t ? falta : { valor: igual ? 'Estáveis' : dif > 0 ? 'Subindo' : 'Caindo', classe: '', nota: (igual ? 'Quase o mesmo por mês: ' : real(Math.abs(dif)) + (dif > 0 ? ' a mais' : ' a menos') + ' por mês: ') + base }) },
      { nome: 'O que mais cresceu', ...(!t ? falta : subiu && subiu.dif > 0 ? { valor: subiu.cat, classe: '', nota: real(por(subiu.dif)) + ' a mais por mês: ' + base } : { valor: 'Nada', classe: '', nota: 'Nenhuma categoria subiu: ' + base }) }
    ];
  },
  anos() {
    const s = this.state, anos = this.calc.anosComparaveis(), a = anos.includes(s.anoVisto) ? s.anoVisto : anos[0], de = this.calc.primeiroMes();
    if (!anos.length) return { semAnos: true, titulo: 'Ainda não dá para comparar anos', texto: de === null ? 'Aparece quando houver lançamentos no mesmo mês de dois anos.' : 'Seu primeiro lançamento é de ' + nomeMes(de) + ' de ' + ano(de) + '. A comparação começa quando ' + nomeMes(de) + ' de ' + (ano(de) + 1) + ' terminar.' };
    const c = this.calc.anoContraAno(a), dif = cent(c.a.desp - c.b.desp), lado = s.anoLado, pares = c.meses.map((x) => ({ x, a: this.calc.tot(x)[lado], b: this.calc.tot(x - 12)[lado] })), teto = Math.max(1, ...pares.flatMap((p) => [p.a, p.b])), oque = lado === 'desp' ? 'despesas' : 'receitas', um = c.de === c.ate;
    const numero = (nome, k) => ({ nome, valor: real(c.a[k]), nota: real(c.b[k]) + ' em ' + (a - 1), classe: k === 'res' && c.a[k] < 0 ? 'alerta' : '' });
    return {
      comAnos: true, titulo: Math.abs(dif) < 1 ? 'Em ' + a + ' você gastou o mesmo que em ' + (a - 1) : 'Em ' + a + ' você gastou ' + real(Math.abs(dif)) + (dif > 0 ? ' a mais' : ' a menos') + ' que em ' + (a - 1),
      texto: (um ? 'Só ' + nomeMes(c.de) + ' dos dois anos' : 'De ' + nomeMes(c.de) + ' a ' + nomeMes(c.ate) + ' dos dois anos') + '.' + (a === ano(mk(hoje())) ? ' ' + maiusc(nomeMes(mk(hoje()))) + ' entra quando terminar.' : c.de > a * 12 ? ' Antes disso, não há lançamentos em ' + (a - 1) + '.' : ''),
      faixaAnos: [numero('Receitas', 'renda'), numero('Despesas', 'desp'), numero('Sobrou', 'res'), numero('Guardado', 'guard')], anosLados: [['desp', 'Despesas'], ['renda', 'Receitas']].map(([id, nome]) => ({ nome, on: lado === id, pick: () => this.setState({ anoLado: id }) })), anosTitulo: maiusc(oque) + ' mês a mês',
      escolheAno: anos.length > 1, listaAno: this.lista('ano', { rotulo: 'Ano', valor: String(a), escolher: (id) => this.setState({ anoVisto: +id }), opcoes: anos.map((x) => ({ id: String(x), nome: x + ' contra ' + (x - 1), ic: ICONES.relogio })) }),
      anosBarras: pares.map((p) => ({ mes: curto(p.x), a: p.a / teto * 100 + '%', b: p.b / teto * 100 + '%', alt: maiusc(nomeMes(p.x)) + ', ' + oque + ': ' + real(p.a) + ' em ' + a + ' e ' + real(p.b) + ' em ' + (a - 1), res: inteiro(p.a) })), ...this.ladoALado(c, String(a), String(a - 1))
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
  /* Colunas que sobem ou descem a partir do zero, uma por mês. */
  colunas(l) {
    const vs = l.map((o) => o.v), marcos = [l.findIndex((o) => o.on), vs.indexOf(Math.max(...vs)), vs.indexOf(Math.min(...vs))].filter((k) => k >= 0).reduce((r, k) => (r.some((j) => Math.abs(j - k) < 2) ? r : [...r, k]), []), alto = Math.max(0, ...vs), baixo = Math.max(0, ...l.map((o) => -o.v)), esc = 190 / ((alto + baixo) || 1);
    return {
      topoH: alto * esc + 24 + 'px', baseH: baixo ? baixo * esc + 24 + 'px' : '0px',
      colunasClasse: l.length > 8 ? 'muitas' : '',
      /* Com muitos meses no celular, só o escolhido, o maior e o menor mostram o número, e nunca dois vizinhos. */
      saldos: l.map(({ x, v, on, estimado, abrir }, k) => ({ mes: curto(x), on, classe: (marcos.includes(k) ? 'marco' : '') + (estimado ? ' estimada' : ''), alt: maiusc(nomeMes(x)) + ' de ' + ano(x) + ': ' + real(v) + (estimado ? ', estimado' : ''), abrir, hPos: Math.max(0, v * esc) + 'px', hNeg: Math.max(0, -v * esc) + 'px', rotPos: v >= 0 ? inteiro(v) : '', rotNeg: v < 0 ? '\u2212' + inteiro(-v) : '' }))
    };
  },
  ritmo(T, A, m, x, nomeAntes) {
    const s = this.state;
    const acumular = (d, q) => { const v = []; let t = 0; for (let dia = 1; dia <= diasNo(q); dia++) { t += soma(d.filter((o) => o.dia === dia), (o) => o.valor); v.push(t); } return v; };
    const antes = acumular(A.d, x), agora = m === mk(hoje()) ? acumular(T.d, m).slice(0, +hoje().slice(8)) : acumular(T.d, m);
    const maior = Math.max(100, T.desp, A.desp), passo = redondo(maior / 5), teto = Math.ceil(maior / passo) * passo, px = (i) => (i / 30 * 600).toFixed(1), py = (v) => 198 - v / teto * 190;
    const linha = (v) => v.map((y, i) => (i ? 'L' : 'M') + px(i) + ' ' + py(y).toFixed(1)).join(' ');
    const dia = Math.min(s.dia === null ? agora.length : s.dia, agora.length), va = agora[dia - 1] || 0, d = va - (antes[Math.min(dia, antes.length) - 1] || 0);
    const comparar = !A.desp ? '.' : ', ' + (Math.abs(d) < 1 ? 'o mesmo que' : real(Math.abs(d)) + (d > 0 ? ' a mais que' : ' a menos que')) + ' no mesmo ponto de ' + nomeAntes + '.';
    return {
      ritmoTexto: 'Até o dia ' + dia + ' você gastou ' + real(va) + comparar, ritmoAgora: linha(agora), ritmoAntes: linha(antes),
      ritmoGrade: [1, 0.5, 0].map((g) => ({ y: py(teto * g) / 2 + '%', v: g ? dinheiro.simbolo + ' ' + inteiro(teto * g) : '' })),
      ritmoOn: s.dia !== null, ritmoX: (dia - 1) / 30 * 100 + '%', pontoX: (dia - 1) / 30 * 100 + '%', pontoY: py(va) / 2 + '%',
      ritmoMove: (e) => { const q = e.currentTarget.getBoundingClientRect(), n = Math.max(1, Math.min(31, Math.round((e.clientX - q.left) / q.width * 30) + 1)); if (n !== s.dia) this.setState({ dia: n }); },
      ritmoSai: () => this.setState({ dia: null })
    };
  }
});

const COMPARADAS = `<div class="chaves"><span><i class="cheio"></i>{{ nomeA }}</span><span><i class="cheio outro"></i>{{ nomeB }}</span></div>
<ul class="comparadas"><sc-for list="{{ comparadas }}" as="c"><li><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ c.ic }}"></path></svg><b>{{ c.nome }}</b><span class="barras-duas" aria-hidden="true"><i style="width: {{ c.wa }}"></i><i class="outro" style="width: {{ c.wb }}"></i></span><span class="comparada-num"><b class="num">{{ c.a }}</b><small><span class="sr">{{ c.alt }}</span>{{ c.b }}</small></span><span class="dif">{{ c.dif }}</span></li></sc-for></ul>
<sc-if value="{{ maisComparadas }}"><button type="button" class="elo" onClick="{{ maisComparadas }}">{{ maisComparadasNome }}</button></sc-if>`;

MODELOS.mes = `
<sc-if value="{{ em.telaMes }}">
<div class="comparar"><span>Comparar com</span><div class="lista flutua {{ listaComparar.classe }}" data-lista="{{ listaComparar.id }}" onKeyDown="{{ listaComparar.tecla }}"><sc-if value="{{ listaComparar.campo }}"><button type="button" class="campo lista-campo" aria-haspopup="listbox" aria-expanded="{{ listaComparar.aberta }}" aria-label="{{ listaComparar.alt }}" onClick="{{ listaComparar.alternar }}"><sc-if value="{{ listaComparar.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ listaComparar.ic }}"></path></svg></sc-if><sc-if value="{{ listaComparar.sinal }}"><span class="sinal">{{ listaComparar.sinal }}</span></sc-if><sc-if value="{{ listaComparar.arte }}"><span class="mini" aria-hidden="true" style="background: {{ listaComparar.arte }}"></span></sc-if><span class="lista-nome">{{ listaComparar.nome }}</span><svg class="ic lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9.500 5 5 5-5"></path></svg></button></sc-if><sc-if value="{{ listaComparar.aberta }}"><div class="lista-painel"><sc-if value="{{ listaComparar.temBusca }}"><label class="com-ic lista-busca"><span class="sr">Buscar na lista</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500"></path></svg><input class="campo" type="search" placeholder="Buscar" value="{{ listaComparar.q }}" onChange="{{ listaComparar.mudarQ }}"></label></sc-if><div class="lista-opcoes" role="listbox" aria-label="{{ listaComparar.rotulo }}"><sc-for list="{{ listaComparar.itens }}" as="op"><sc-if value="{{ op.titulo }}"><div class="lista-grupo" role="presentation">{{ op.titulo }}</div></sc-if><button type="button" class="opcao {{ op.classe }}" role="option" aria-selected="{{ op.on }}" onClick="{{ op.pick }}"><span class="selo"><sc-if value="{{ op.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ op.ic }}"></path></svg></sc-if><sc-if value="{{ op.sinal }}"><span class="sinal">{{ op.sinal }}</span></sc-if><sc-if value="{{ op.arte }}"><span class="mini" aria-hidden="true" style="background: {{ op.arte }}"></span></sc-if></span><span class="opcao-nome">{{ op.nome }}</span><sc-if value="{{ op.detalhe }}"><small>{{ op.detalhe }}</small></sc-if><sc-if value="{{ op.on }}"><svg class="ic certo" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg></sc-if></button></sc-for></div><sc-if value="{{ listaComparar.vazio }}"><p class="nota lista-vazia" role="status">Nada com esse nome.</p></sc-if></div></sc-if></div></div>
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
<sc-if value="{{ temComparadas }}"><section class="folha bloco"><h2>O que mudou em cada categoria</h2>${COMPARADAS}</section></sc-if>
<sc-if value="{{ semDespesa }}"><section class="folha bloco"><p class="vazio">Nenhuma despesa em {{ mesMin }}.</p></section></sc-if>
</sc-if>
`;
MODELOS.evolucao = `
<sc-if value="{{ em.telaEvolucao }}">
<div class="segmento largo" role="group" aria-label="Período"><sc-for list="{{ periodos }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div>
<sc-if value="{{ semAnos }}"><section class="folha bloco"><p class="vazio">Enquanto isso, a visão de 12 meses já mostra o que mudou de um mês para o outro.</p></section></sc-if>
<sc-if value="{{ comAnos }}">
<sc-if value="{{ escolheAno }}"><div class="comparar"><span>Anos</span><div class="lista flutua {{ listaAno.classe }}" data-lista="{{ listaAno.id }}" onKeyDown="{{ listaAno.tecla }}"><sc-if value="{{ listaAno.campo }}"><button type="button" class="campo lista-campo" aria-haspopup="listbox" aria-expanded="{{ listaAno.aberta }}" aria-label="{{ listaAno.alt }}" onClick="{{ listaAno.alternar }}"><sc-if value="{{ listaAno.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ listaAno.ic }}"></path></svg></sc-if><sc-if value="{{ listaAno.sinal }}"><span class="sinal">{{ listaAno.sinal }}</span></sc-if><sc-if value="{{ listaAno.arte }}"><span class="mini" aria-hidden="true" style="background: {{ listaAno.arte }}"></span></sc-if><span class="lista-nome">{{ listaAno.nome }}</span><svg class="ic lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9.500 5 5 5-5"></path></svg></button></sc-if><sc-if value="{{ listaAno.aberta }}"><div class="lista-painel"><sc-if value="{{ listaAno.temBusca }}"><label class="com-ic lista-busca"><span class="sr">Buscar na lista</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500"></path></svg><input class="campo" type="search" placeholder="Buscar" value="{{ listaAno.q }}" onChange="{{ listaAno.mudarQ }}"></label></sc-if><div class="lista-opcoes" role="listbox" aria-label="{{ listaAno.rotulo }}"><sc-for list="{{ listaAno.itens }}" as="op"><sc-if value="{{ op.titulo }}"><div class="lista-grupo" role="presentation">{{ op.titulo }}</div></sc-if><button type="button" class="opcao {{ op.classe }}" role="option" aria-selected="{{ op.on }}" onClick="{{ op.pick }}"><span class="selo"><sc-if value="{{ op.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ op.ic }}"></path></svg></sc-if><sc-if value="{{ op.sinal }}"><span class="sinal">{{ op.sinal }}</span></sc-if><sc-if value="{{ op.arte }}"><span class="mini" aria-hidden="true" style="background: {{ op.arte }}"></span></sc-if></span><span class="opcao-nome">{{ op.nome }}</span><sc-if value="{{ op.detalhe }}"><small>{{ op.detalhe }}</small></sc-if><sc-if value="{{ op.on }}"><svg class="ic certo" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg></sc-if></button></sc-for></div><sc-if value="{{ listaAno.vazio }}"><p class="nota lista-vazia" role="status">Nada com esse nome.</p></sc-if></div></sc-if></div></div></sc-if>
<ul class="escuro faixa"><sc-for list="{{ faixaAnos }}" as="n"><li class="{{ n.classe }}"><span>{{ n.nome }}</span><b>{{ n.valor }}</b><small>{{ n.nota }}</small></li></sc-for></ul>
<section class="folha bloco"><div class="titulo-acao"><h2>{{ anosTitulo }}</h2><div class="segmento" role="group" aria-label="O que comparar"><sc-for list="{{ anosLados }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></div>
<div class="chaves"><span><i class="cheio"></i>{{ nomeA }}</span><span><i class="cheio outro"></i>{{ nomeB }}</span></div>
<div class="pares anos"><sc-for list="{{ anosBarras }}" as="b"><div role="img" aria-label="{{ b.alt }}" title="{{ b.alt }}"><span class="par"><i class="outro" style="height: {{ b.b }}"></i><i style="height: {{ b.a }}"></i></span><span class="rot">{{ b.mes }}</span><b>{{ b.res }}</b></div></sc-for></div></section>
<sc-if value="{{ temComparadas }}"><section class="folha bloco"><h2>O que mudou em cada categoria</h2>${COMPARADAS}</section></sc-if>
</sc-if>
<sc-if value="{{ emMeses }}">
<ul class="fatos"><sc-for list="{{ fatos }}" as="x"><li class="folha"><h2>{{ x.nome }}</h2><b class="{{ x.classe }}">{{ x.valor }}</b><p class="nota">{{ x.nota }}</p></li></sc-for></ul>
<section class="folha bloco">
<h2>Quanto sobrou em cada mês</h2>
<p class="nota">Receitas menos despesas. Tocar em um mês abre a análise dele.</p>
<div class="colunas {{ colunasClasse }}">
<sc-for list="{{ saldos }}" as="b">
<button type="button" class="coluna {{ b.classe }}" aria-pressed="{{ b.on }}" aria-label="{{ b.alt }}" onClick="{{ b.abrir }}">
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
</sc-if>
`;

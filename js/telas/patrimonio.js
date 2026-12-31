'use strict';
/* Patrimônio: meu dinheiro está crescendo? */
Object.assign(App.prototype, {
  telaPatrimonio() {
    const s = this.state, informar = () => this.abrir({ k: 'saldo', valor: '' });
    if (!s.saldo) return { titulo: 'Quanto você tem hoje?', texto: 'O patrimônio soma a conta e as caixinhas e desconta o que falta pagar no cartão.', semSaldo: true, informarSaldo: informar };
    const n = Math.max(6, +s.config.periodo), l = this.calc.patrimonio(n), fim = l[l.length - 1], ini = l[0], antes = l[l.length - 2], h = hoje(), sinal = (v) => (v < 0 ? '\u2212 ' : v > 0 ? '+ ' : '') + real(Math.abs(v)), quando = (x) => nomeMes(x) + ' de ' + ano(x), mudou = antes ? cent(fim.total - antes.total) : 0;
    const caixas = this.caixasAtivas().map((c) => ({ c, v: this.calc.caixaEm(c, h), d: cent(this.calc.caixaEm(c, h) - this.calc.caixaEm(c, ini.d)) })).sort((a, b) => b.v - a.v), maior = Math.max(1, ...caixas.map((x) => x.v));
    return {
      comSaldo: true, titulo: fim.total < 0 ? 'Faltam ' + real(-fim.total) + ' para cobrir o cartão' : 'Você tem ' + real(fim.total),
      texto: !antes ? 'Contando a conta e as caixinhas, menos o que falta pagar no cartão.' : !mudou ? 'O mesmo que no fim de ' + nomeMes(antes.m) + '.' : real(Math.abs(mudou)) + (mudou > 0 ? ' a mais' : ' a menos') + ' que no fim de ' + nomeMes(antes.m) + '.',
      faixa: [{ nome: 'Na conta', valor: real(fim.conta), classe: fim.conta < 0 ? 'alerta' : '' }, { nome: 'Nas caixinhas', valor: real(fim.caixas) }, { nome: 'A pagar no cartão', valor: (fim.cartao ? '\u2212 ' : '') + real(fim.cartao) }, { nome: antes ? 'Desde o fim de ' + nomeMes(ini.m) + (ini.estimado ? ', estimado' : '') : 'Neste mês', valor: antes ? sinal(cent(fim.total - ini.total)) : 'Primeiro mês' }],
      periodosPat: [['6', '6 meses'], ['12', '12 meses']].map(([v, nome]) => ({ nome, on: n === +v, pick: () => { this.setState({ patMes: null }); this.configurar({ periodo: v }); } })),
      temLinha: l.length > 1, semLinha: l.length < 2, semLinhaTexto: 'O gráfico começa quando este mês terminar. ' + (this.calc.inicioDoPatrimonio(n) < fim.m ? 'Os lançamentos anteriores não explicam o saldo que você informou, então o app não inventa um passado. Daqui em diante, cada mês entra aqui.' : 'Com um mês só, ainda não há o que comparar.'), ...(l.length > 1 ? this.linhaDoPatrimonio(l, quando, l[0].m > this.calc.inicioDoPatrimonio(n)) : {}), ...(l.length > 1 ? this.colunas(l.slice(1).map((p, k) => ({ x: p.m, v: cent(p.total - l[k].total), on: p.m === s.patMes, estimado: l[k].estimado, abrir: () => this.setState({ patMes: p.m }) }))) : {}),
      temCaixas: caixas.length > 0, semCaixas: !caixas.length, verCaixinhas: this.ir('caixinhas'),
      porCaixa: caixas.map(({ c, v, d }) => ({ nome: c.nome, valor: real(v), w: Math.max(0, v) / maior * 100 + '%', nota: !antes ? '' : !d ? 'Igual ao fim de ' + nomeMes(ini.m) : real(Math.abs(d)) + (d > 0 ? ' a mais' : ' a menos') + ' que no fim de ' + nomeMes(ini.m), abrir: this.ir('caixinhas', c.id) }))
    };
  },
  /* A linha do fim de cada mês. O trecho antes do primeiro saldo informado é refeito pelos lançamentos, então aparece tracejado. */
  linhaDoPatrimonio(l, quando, cortou) {
    const s = this.state, alto = Math.max(1, ...l.map((p) => p.total)), baixo = Math.min(0, ...l.map((p) => p.total)), passo = redondo((alto - baixo) / 4), teto = Math.ceil(alto / passo) * passo, piso = Math.floor(baixo / passo) * passo;
    const px = (k) => (k + 0.5) / l.length * 100, py = (v) => (teto - v) / (teto - piso) * 100, ponto = (k) => (px(k) * 6).toFixed(1) + ' ' + (py(l[k].total) * 2).toFixed(1), trechos = (est) => l.slice(1).map((_, k) => (l[k].estimado === est ? 'M' + ponto(k) + 'L' + ponto(k + 1) : '')).join('');
    const k = Math.max(0, l.findIndex((p) => p.m === s.patMes)) || (l[0].m === s.patMes ? 0 : l.length - 1), p = l[k], grade = [...new Set([teto, (teto + (piso < 0 ? 0 : piso)) / 2, 0, piso])], temEstimado = l.some((x) => x.estimado), { data } = this.calc.saldosInformados()[0];
    return {
      patTexto: (p.d === hoje() ? 'Hoje' : 'No fim de ' + quando(p.m)) + ': ' + real(p.total) + (p.estimado ? ', estimado' : '') + '. Conta ' + real(p.conta) + ', caixinhas ' + real(p.caixas) + ' e ' + real(p.cartao) + ' a pagar no cartão.',
      patCerto: trechos(false), patEstimado: trechos(true), patGrade: grade.map((g) => ({ y: py(g) + '%', v: g ? (g < 0 ? '\u2212 ' : '') + dinheiro.simbolo + ' ' + inteiro(Math.abs(g)) : dinheiro.simbolo + ' 0', classe: g === 0 ? 'zero' : g === piso ? 'fundo' : '' })), patX: px(k) + '%', patY: py(p.total) + '%',
      patMeses: l.map((x, j) => ({ mes: curto(x.m), on: j === k, alt: (x.d === hoje() ? 'Hoje' : 'Fim de ' + quando(x.m)) + ': ' + real(x.total) + (x.estimado ? ', estimado' : ''), pick: () => this.setState({ patMes: x.m }) })), patClasse: 'n' + l.length,
      patNota: [temEstimado && 'O tracejado é uma estimativa: antes do primeiro saldo que você informou, em ' + diaMes(data) + ', o valor é refeito de trás para frente pelos lançamentos.', cortou && 'O gráfico começa em ' + nomeMes(l[0].m) + ' porque, antes disso, os lançamentos não explicam o saldo.'].filter(Boolean).join(' '),
      patMove: (e) => { const q = e.currentTarget.getBoundingClientRect(), j = Math.max(0, Math.min(l.length - 1, Math.floor((e.clientX - q.left) / q.width * l.length))); if (l[j].m !== s.patMes) this.setState({ patMes: l[j].m }); }
    };
  }
});

MODELOS.patrimonio = `
<sc-if value="{{ em.telaPatrimonio }}">
<sc-if value="{{ semSaldo }}"><section class="folha bloco comeco-orc"><h2>Comece pelo saldo da conta</h2><p class="nota">É o único número que o app não tem como saber. A partir dele, os lançamentos fazem o resto.</p><button type="button" class="botao cheio" onClick="{{ informarSaldo }}">Informar saldo</button></section></sc-if>
<sc-if value="{{ comSaldo }}">
<ul class="escuro faixa"><sc-for list="{{ faixa }}" as="n"><li class="{{ n.classe }}"><span>{{ n.nome }}</span><b>{{ n.valor }}</b></li></sc-for></ul>
<section class="folha bloco"><div class="titulo-acao"><h2>No fim de cada mês</h2><div class="segmento" role="group" aria-label="Período"><sc-for list="{{ periodosPat }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></div>
<sc-if value="{{ temLinha }}"><p class="nota" aria-live="polite">{{ patTexto }}</p>
<div class="ritmo patrimonio" onMouseMove="{{ patMove }}">
<sc-for list="{{ patGrade }}" as="g"><div class="grade {{ g.classe }}" style="top: {{ g.y }}">{{ g.v }}</div></sc-for>
<svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true"><path class="antes" d="{{ patEstimado }}"></path><path class="agora" d="{{ patCerto }}"></path></svg>
<div class="cursor" style="left: {{ patX }}"></div><div class="ponto" style="left: {{ patX }}; top: {{ patY }}"></div>
</div>
<div class="pat-meses {{ patClasse }}" role="group" aria-label="Escolher o mês"><sc-for list="{{ patMeses }}" as="b"><button type="button" aria-pressed="{{ b.on }}" aria-label="{{ b.alt }}" onClick="{{ b.pick }}">{{ b.mes }}</button></sc-for></div>
<sc-if value="{{ patNota }}"><p class="nota pat-nota">{{ patNota }}</p></sc-if></sc-if>
<sc-if value="{{ semLinha }}"><p class="vazio">{{ semLinhaTexto }}</p></sc-if>
</section>
<sc-if value="{{ temLinha }}"><section class="folha bloco"><h2>Quanto mudou em cada mês</h2><p class="nota">A diferença entre o fim de um mês e o do anterior. Guardar em caixinha não muda o total. Ao atualizar o saldo, o que não foi lançado aparece no mês da atualização.</p>
<div class="colunas {{ colunasClasse }}"><sc-for list="{{ saldos }}" as="b"><button type="button" class="coluna {{ b.classe }}" aria-pressed="{{ b.on }}" aria-label="{{ b.alt }}" onClick="{{ b.abrir }}"><span class="cima" style="height: {{ topoH }}"><b>{{ b.rotPos }}</b><i class="sobe" style="height: {{ b.hPos }}"></i></span><span class="baixo" style="height: {{ baseH }}"><i class="desce" style="height: {{ b.hNeg }}"></i><b>{{ b.rotNeg }}</b></span><span class="rot">{{ b.mes }}</span></button></sc-for></div></section></sc-if>
<section class="folha bloco"><div class="titulo-acao"><h2>Por caixinha</h2><button type="button" class="elo" onClick="{{ verCaixinhas }}">Ver caixinhas</button></div>
<sc-if value="{{ temCaixas }}"><ul class="cofrinhos por-caixa"><sc-for list="{{ porCaixa }}" as="c"><li><button type="button" onClick="{{ c.abrir }}"><span class="entre"><b>{{ c.nome }}</b><span class="num">{{ c.valor }}</span></span><span class="trilho-ouro"><i style="width: {{ c.w }}"></i></span><small>{{ c.nota }}</small></button></li></sc-for></ul></sc-if>
<sc-if value="{{ semCaixas }}"><p class="vazio">Você ainda não tem caixinhas. O que guardar nelas entra aqui, separado do dinheiro da conta.</p></sc-if></section>
</sc-if>
</sc-if>
`;

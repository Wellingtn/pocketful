'use strict';
/* Painel: o mês, o saldo e o que falta pagar. Sem lançamentos, mostra por onde começar. */
Object.assign(App.prototype, {
  telaInicio() {
    return {
      titulo: 'Comece pela sua renda',
      texto: 'O painel aparece assim que houver um lançamento. Tudo o que você cadastrar fica salvo só neste navegador.',
      passos: [
        { ic: ICONES['Salário'], nome: 'Renda', texto: 'Seu salário entra sozinho todo mês.', acao: 'Cadastrar renda', classe: 'botao cheio', pick: this.novoItem('renda') },
        { ic: ICONES.Assinaturas, nome: 'Despesas fixas', texto: 'Aluguel, internet, assinaturas e o que mais se repete.', acao: 'Cadastrar despesa', classe: 'botao linha', pick: this.novoItem('despesa', 'fixa') },
        { ic: ICONES.cartoes, nome: 'Cartões', texto: 'Para lembrar com qual deles você fez cada compra.', acao: 'Abrir a carteira', classe: 'botao linha', pick: this.ir('cartoes') },
        { ic: ICONES.restaurar, nome: 'Já usa em outro aparelho?', texto: 'Traga tudo pelo arquivo de backup.', acao: 'Restaurar backup', classe: 'botao linha', pick: this.ir('configuracoes', 'dados') }
      ]
    };
  },
  telaPainel({ m, T, N, forma, pagos, arte }) {
    const s = this.state, A = this.calc.tot(m - 1);
    const primeiro = Math.min(m, ...s.itens.map((i) => mk(i.data)));
    const janela = [5, 4, 3, 2, 1, 0].map((d) => m - d).filter((x) => x >= primeiro);
    return {
      titulo: T.res === 0 ? N + ' está no zero a zero' : N + ' está ' + (T.res > 0 ? 'positivo' : 'negativo') + ' em ' + real(Math.abs(T.res)),
      texto: 'Entraram ' + real(T.renda) + ' e saíram ' + real(T.desp) + '.' + (T.guard ? ' Você também guardou ' + real(T.guard) + ' nas caixinhas.' : ''),
      ...this.regua(T), ...this.gastosPorCategoria(T, A, janela, m), ...this.saldos(janela, m), ...this.ritmo(T, A, m), ...this.parcelas(T, m, forma), ...this.lembreteDeBackup(), ...this.saldoEstimado(), ...this.painelDeContas(arte), ...this.chamadaSimulacao(),
      mesAntesCurto: maiusc(nomeMes(m - 1)),
      temDespesa: T.d.length > 0,
      formasMes: pagos.map((p) => ({ nome: p.nome, arte: p.arte, valor: real(p.v), w: p.v / pagos[0].v * 100 + '%' }))
    };
  },
  /* A renda do mês é o comprimento da régua. Se os gastos passam dela, a régua cresce e uma marca mostra onde a renda acabou.
     Em colunas, cada grupo tem a própria altura e a última coluna mostra quanto sobrou ou faltou. */
  regua(T) {
    const c = this.state.config, ver = (filtro) => this.ir('lancamentos', '', { filtro, cat: '', busca: '' });
    const eixo = (v) => (dinheiro.oculto ? '' : v === 0 ? dinheiro.simbolo + ' 0' : v >= 1e6 ? NUM.format(v / 1e6) + ' mi' : v >= 1000 ? NUM.format(v / 1000) + ' mil' : NUM.format(v));
    const receitas = this.state.aba === 'receitas', fechar = (r) => ({ ...r, valor: real(r.v), zero: r.v ? '' : 'zero' });
    let partes, lados, base = Math.max(T.renda, T.desp + T.guard), estourou = false;
    if (receitas) {
      base = T.renda;
      partes = lados = this.fontesDeRenda(T).map((r) => fechar({ ...r, ir: ver('receitas') }));
    } else {
      const livre = cent(T.renda - T.desp - T.guard), grupos = [
        { nome: 'Despesas fixas', v: T.fixa, classe: 't-fixa', ir: ver('fixas') }, { nome: 'Parcelas', v: T.parcela, classe: 't-parcela', ir: ver('parceladas') },
        { nome: 'De momento', v: T.momento, classe: 't-momento', ir: ver('momento') }, { nome: 'Guardado', v: T.guard, classe: 't-guardado', ir: this.ir('investimentos') }
      ].map(fechar), resto = fechar({ nome: 'Livre', v: Math.max(0, livre), classe: 't-livre', ir: ver('tudo') });
      estourou = livre < 0;
      partes = [...grupos, resto];
      lados = [...grupos, estourou ? fechar({ nome: 'Faltou', v: -livre, classe: 't-faltou', ir: ver('tudo') }) : resto];
    }
    const pc = (v) => (v / (base || 1) * 100).toFixed(2) + '%', passo = redondo((base || 1) / 8), marcas = [], linhas = [];
    for (let v = 0, i = 0; base && v <= base * 0.97; v += passo, i++) marcas.push({ x: pc(v), classe: i % 2 ? 'impar' : '', v: eixo(v) });
    const maior = Math.max(1, ...lados.map((r) => r.v)), degrau = redondo(maior / 4), teto = Math.ceil(maior / degrau) * degrau;
    for (let v = 0; v <= teto + degrau / 2; v += degrau) linhas.push({ y: v / teto * 100 + '%', v: eixo(v) });
    return {
      emRegua: c.grafico === 'regua' && partes.length > 0, emColunas: c.grafico === 'colunas' && lados.length > 0, naRegua: c.grafico === 'regua', nasColunas: c.grafico === 'colunas', semRenda: !partes.length, quantos: Math.max(2, lados.length),
      abas: [['receitas', 'Receitas', 'M12 4.500v13M6.500 12l5.500 5.500 5.500-5.500'], ['despesas', 'Despesas', 'M12 19.500v-13M6.500 12 12 6.500l5.500 5.500']].map(([id, nome, ic]) => ({ nome, ic, on: this.state.aba === id, pick: () => this.setState({ aba: id }) })),
      verRegua: () => this.configurar({ grafico: 'regua' }), verColunas: () => this.configurar({ grafico: 'colunas' }),
      regua: partes, marcas, estourou, reguaClasse: estourou ? 'passou' : '', limiteClasse: T.renda / (base || 1) < 0.4 ? 'cedo' : '', marcaRenda: pc(T.renda), reguaAlt: partes.map((r) => r.nome + ' ' + r.valor).join(', '),
      lados: lados.map((r) => ({ ...r, h: r.v / teto * 100 + '%' })), linhas
    };
  },
  /* As quatro maiores fontes de renda do mês; o que passar disso vira Outras. */
  fontesDeRenda(T) {
    const nomes = {};
    T.o.filter((x) => x.i.kind === 'renda').forEach((x) => { nomes[x.i.nome] = (nomes[x.i.nome] || 0) + x.valor; });
    const l = Object.keys(nomes).sort((a, b) => nomes[b] - nomes[a]), maiores = l.slice(0, l.length > 5 ? 4 : 5).map((nome) => ({ nome, v: nomes[nome] })), resto = soma(l.slice(maiores.length), (n) => nomes[n]);
    return [...maiores, ...(resto ? [{ nome: 'Outras', v: resto }] : [])].map((r, i) => ({ ...r, classe: 't-r' + (i + 1) }));
  },
  saldoEstimado() {
    const s = this.state, abrir = () => this.abrir({ k: 'saldo', valor: '' });
    if (!s.saldo) return { semSaldo: true, abrirSaldo: abrir };
    const agora = this.calc.saldoHoje(), br = (d) => d.split('-').reverse().join('/');
    /* Se nada mais muda neste mês, a previsão que interessa é a do mês seguinte. */
    let fim = iso(mk(hoje()), 31), depois = this.calc.previsto(fim);
    if (depois.saldo === agora.saldo) { fim = iso(mk(hoje()) + 1, 31); depois = this.calc.previsto(fim); }
    const partes = [agora.entrou && 'entraram ' + real(agora.entrou), agora.voltou && real(agora.voltou) + ' voltaram das caixinhas', agora.saiu && 'saíram ' + real(agora.saiu), agora.guardou && real(agora.guardou) + ' foram para as caixinhas'].filter(Boolean);
    return {
      temSaldo: true, abrirSaldo: abrir, saldoHoje: real(agora.saldo), saldoClasse: agora.saldo < 0 ? 'negativo' : '', saldoFim: real(depois.saldo), saldoFimClasse: depois.saldo < 0 ? 'negativo' : '', saldoFimNome: 'Previsto para ' + +fim.slice(8) + ' de ' + nomeMes(mk(fim)),
      saldoTexto: 'Você informou ' + real(s.saldo.valor) + ' em ' + br(s.saldo.data) + '. ' + (partes.length ? 'Depois disso, ' + [partes.slice(0, -1).join(', '), partes[partes.length - 1]].filter(Boolean).join(' e ') + '.' : 'Nada entrou nem saiu depois disso.') + ' Conta em aberto só sai do saldo quando você marca como paga. A previsão conta o que falta receber, pagar e guardar até o dia.',
      saldoAviso: depois.semVencimento ? 'Há compras no crédito sem dia de vencimento, então o app não sabe quando a fatura vence.' : ''
    };
  },
  lembreteDeBackup() {
    const { itens, config: c } = this.state, desde = c.ultimoBackup || c.desde, dias = desde ? diasDesde(desde) : 0;
    if (c.lembrete === '0' || !itens.length || dias < +c.lembrete || (c.adiado && diasDesde(c.adiado) < 7)) return { lembrar: false };
    return { lembrar: true, lembreteTexto: c.ultimoBackup ? 'Seu último backup foi há ' + dias + ' dias.' : 'Você ainda não fez nenhum backup.', baixar: this.baixar, adiar: () => this.configurar({ adiado: hoje() }) };
  },
  chamadaSimulacao() {
    /* A mesma previsão do saldo, sem hipóteses nem média de gastos: essas ficam na tela da simulação. */
    const p = this.calc.projetar(false, { diaADia: false, guardar: true })[1];
    return { abrirSimulacao: this.ir('simulacao'), simTitulo: this.veredito(p), simTexto: 'Entram ' + real(p.entra) + ' e vencem ' + real(p.contas) + ' em contas' + (p.guarda ? ', mais ' + real(p.guarda) + ' para as caixinhas' : '') + '.' + (p.fim >= 0 ? ' Terminaria o mês com ' + real(p.fim) + '.' : '') };
  },
  painelDeContas(arte) {
    const LIMITE = 4, s = this.state, d = new Date();
    d.setDate(d.getDate() + 30);
    const l = this.calc.contasAPagar(iso(d.getFullYear() * 12 + d.getMonth(), d.getDate())), vencidas = l.filter((c) => c.vencida).length;
    return {
      temContas: l.length > 0, semContas: !l.length, contasTexto: l.length ? real(soma(l, (c) => c.valor)) + ' nos próximos 30 dias' + (vencidas ? ', com ' + plural(vencidas, 'conta vencida', 'contas vencidas') : '') + '.' : 'Nada em aberto nos próximos 30 dias.',
      contas: l.slice(0, s.todasContas ? l.length : LIMITE).map((c) => ({
        nome: c.nome, valor: real(c.valor), arte: c.cartao ? arte(c.cartao) : '', ic: c.cartao ? '' : this.icone(c.i.cat, 'despesa'), classe: c.vencida ? 'vencida' : '', pagar: c.cartao ? this.abrirFatura(c.cartao, c.mes) : this.abrirPagamento(this.calc.ocorr(c.mes).find((x) => x.i.id === c.i.id && x.chave === c.alvos[0].chave)), alt: 'Marcar ' + c.nome + ' como pago',
        quando: !c.vence ? 'Cartão sem dia de vencimento' : c.vence === hoje() ? 'Vence hoje' : (c.vencida ? 'Venceu em ' : 'Vence em ') + diaMes(c.vence)
      })),
      maisContas: l.length <= LIMITE ? '' : s.todasContas ? 'Mostrar menos' : 'Mostrar todas as ' + l.length + ' contas', alternarContas: () => this.setState({ todasContas: !s.todasContas })
    };
  },
  gastosPorCategoria(T, A, janela, m) {
    const LIMITE = 7, s = this.state, agora = this.calc.porCat(T.d), antes = this.calc.porCat(A.d), meses = janela.map((x) => ({ x, c: x === m ? agora : this.calc.porCat(this.calc.tot(x).d) })), soma6 = {};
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
        mes: curto(x), on: x === m, alt: maiusc(nomeMes(x)) + ': ' + real(v), abrir: () => this.setState({ mes: x, dia: null }),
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
  },
  parcelas(T, m, forma) {
    const { carnes, maisCarnes, abrirCarnes } = this.primeirosCarnes(m, forma);
    const fut = [1, 2, 3, 4, 5, 6].map((d) => ({ x: m + d, v: soma(this.calc.ocorr(m + d).filter((o) => o.g === 'parcela'), (o) => o.valor) })), maior = Math.max(...fut.map((p) => p.v)), total = soma(fut, (p) => p.v);
    return {
      carnes, maisCarnes, abrirCarnes, temCarne: carnes.length > 0, semCarne: !carnes.length, temFuturo: total > 0,
      futuroTexto: total ? 'Os próximos seis meses já têm ' + real(total) + ' comprometidos.' : 'Nada comprometido nos próximos seis meses.',
      futuros: fut.map((p) => ({ mes: curto(p.x), v: p.v ? inteiro(p.v) : '', h: p.v / (maior || 1) * 136 + 'px' }))
    };
  }
});

MODELOS.inicio = `
<sc-if value="{{ em.telaInicio }}">
<ul class="folha passos">
<sc-for list="{{ passos }}" as="p"><li><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ p.ic }}"></path></svg></span><div><h2>{{ p.nome }}</h2><p class="nota">{{ p.texto }}</p></div><button type="button" class="{{ p.classe }}" onClick="{{ p.pick }}">{{ p.acao }}</button></li></sc-for>
</ul>
</sc-if>
`;

MODELOS.painel = `
<sc-if value="{{ em.telaPainel }}">
<sc-if value="{{ lembrar }}"><div class="lembrete" role="note"><span>{{ lembreteTexto }} Seus lançamentos existem só neste navegador.</span><span class="lembrete-acoes"><button type="button" class="elo" onClick="{{ baixar }}">Baixar backup</button><button type="button" class="elo" onClick="{{ adiar }}">Agora não</button></span></div></sc-if>
<sc-if value="{{ temSaldo }}">
<section class="folha saldo">
<div><h2>Saldo estimado hoje</h2><b class="saldo-valor {{ saldoClasse }}">{{ saldoHoje }}</b></div>
<div class="saldo-fim"><h3>{{ saldoFimNome }}</h3><b class="{{ saldoFimClasse }}">{{ saldoFim }}</b></div>
<button type="button" class="botao linha" onClick="{{ abrirSaldo }}">Atualizar saldo</button>
<p class="nota">{{ saldoTexto }} <sc-if value="{{ saldoAviso }}"><span>{{ saldoAviso }}</span></sc-if></p>
</section>
</sc-if>
<sc-if value="{{ semSaldo }}">
<section class="folha saldo vazia"><div><h2>Saldo estimado</h2><p class="nota">Informe quanto tem na conta hoje. O app acompanha o que entra e sai e estima quanto você tem a cada dia.</p></div><button type="button" class="botao cheio" onClick="{{ abrirSaldo }}">Cadastrar saldo</button></section>
</sc-if>
<section class="folha chamada-sim"><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17.500l5-6 4 3 7-9M15 5.500h5v5"></path></svg></span><div><h2>{{ simTitulo }}</h2><p class="nota">{{ simTexto }}</p></div><button type="button" class="botao linha" onClick="{{ abrirSimulacao }}">Simular</button></section>
<section class="folha bloco contas-pagar">
<h2>Contas a pagar</h2>
<p class="nota">{{ contasTexto }}</p>
<sc-if value="{{ temContas }}"><ul class="contas"><sc-for list="{{ contas }}" as="c"><li><sc-if value="{{ c.arte }}"><span class="mini" aria-hidden="true" style="background: {{ c.arte }}"></span></sc-if><sc-if value="{{ c.ic }}"><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ c.ic }}"></path></svg></span></sc-if><span class="conta-nome"><b>{{ c.nome }}</b><small class="{{ c.classe }}">{{ c.quando }}</small></span><span class="num">{{ c.valor }}</span><button type="button" class="situacao-pg {{ c.classe }}" aria-label="{{ c.alt }}" onClick="{{ c.pagar }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg><span class="so-largo">Marcar pago</span></button></li></sc-for></ul></sc-if>
<sc-if value="{{ maisContas }}"><button type="button" class="elo" onClick="{{ alternarContas }}" style="margin-block: 6px -12px">{{ maisContas }}</button></sc-if>
</section>
<section class="folha bloco">
<h2>Onde você mais gasta</h2>
<sc-if value="{{ temCategoria }}">
<p class="nota">Clique em uma categoria para ver os lançamentos. Nos meses, quanto mais forte a cor, maior o gasto.</p>
<div class="gastos">
<div class="gasto gastos-topo" aria-hidden="true"><span>Categoria</span><span></span><span>{{ mesCurto }}</span><span></span><span class="celas"><sc-for list="{{ calorMeses }}" as="h"><span>{{ h.nome }}</span></sc-for></span></div>
<sc-for list="{{ categorias }}" as="c">
<button type="button" class="gasto" onClick="{{ c.abrir }}"><span class="nome-ic"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ c.ic }}"></path></svg>{{ c.nome }}</span><span class="trilho"><i style="width: {{ c.w }}"></i></span><span class="num">{{ c.valor }}</span><span class="dif">{{ c.dif }}</span><span class="celas"><sc-for list="{{ c.cels }}" as="q"><span class="cela {{ q.classe }}"><span class="sr">{{ q.mes }}: </span>{{ q.v }}</span></sc-for></span></button>
</sc-for>
</div>
<sc-if value="{{ maisCategorias }}"><button type="button" class="elo" onClick="{{ alternarCategorias }}" style="margin-block: 6px -12px">{{ maisCategorias }}</button></sc-if>
</sc-if>
<sc-if value="{{ semCategoria }}"><p class="vazio">Nenhuma despesa em {{ mesMin }}. Quando você adicionar uma, ela aparece aqui por categoria.</p></sc-if>
</section>

<div class="folha dupla">
<section class="bloco">
<h2>Positivo ou negativo</h2>
<p class="nota">Renda menos despesas. Clique em um mês para abrir.</p>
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
</div>

<div class="folha dupla larga">
<section class="bloco">
<h2>Carnês em aberto</h2>
<sc-if value="{{ temCarne }}">
<ul class="carnes">
<sc-for list="{{ carnes }}" as="k"><li>
<div class="entre"><b>{{ k.nome }}</b><span>{{ k.parcela }} por mês</span></div>
<div class="carne" role="img" aria-label="{{ k.alt }}"><sc-for list="{{ k.blocos }}" as="b"><i class="{{ b.classe }}">{{ b.n }}</i></sc-for></div>
<div class="entre pe-carne"><span class="suave">{{ k.texto }}</span><sc-if value="{{ k.antecipar }}"><button type="button" class="elo" onClick="{{ k.antecipar }}">Antecipar parcelas</button></sc-if></div>
</li></sc-for>
</ul>
<sc-if value="{{ maisCarnes }}"><button type="button" class="botao linha todos-carnes" onClick="{{ abrirCarnes }}">{{ maisCarnes }}</button></sc-if>
</sc-if>
<sc-if value="{{ semCarne }}"><p class="vazio">Nenhuma compra parcelada em {{ mesMin }}.</p></sc-if>
</section>
<section class="bloco">
<h2>Parcelas que ainda vêm</h2>
<p class="nota">{{ futuroTexto }}</p>
<sc-if value="{{ temFuturo }}">
<div class="colunas"><sc-for list="{{ futuros }}" as="p"><div class="coluna"><span class="cima" style="height: 164px"><b>{{ p.v }}</b><i class="sobe" style="height: {{ p.h }}"></i></span><span class="rot">{{ p.mes }}</span></div></sc-for></div>
</sc-if>
</section>
</div>

<sc-if value="{{ temDespesa }}">
<section class="folha bloco">
<h2>Como você pagou</h2>
<ul class="formas">
<sc-for list="{{ formasMes }}" as="p"><li><span class="mini" aria-hidden="true" style="background: {{ p.arte }}"></span><div><div class="entre"><span>{{ p.nome }}</span><b class="num">{{ p.valor }}</b></div><span class="trilho"><i style="width: {{ p.w }}"></i></span></div></li></sc-for>
</ul>
</section>
</sc-if>
</sc-if>
`;

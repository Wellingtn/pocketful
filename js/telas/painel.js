'use strict';
/* Painel: como estou agora. Cinco partes, cada uma com uma pergunta. Sem lançamentos, mostra por onde começar. */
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
  telaPainel({ m, T, N, arte }) {
    const s = this.state, aberto = (kind) => cent(soma(T.o.filter((x) => x.i.kind === kind && !x.feito), (x) => x.valor)), aReceber = aberto('renda'), aPagar = aberto('despesa'), ver = (filtro) => this.ir('lancamentos', '', { filtro, cat: '', busca: '' });
    return {
      painelNome: 'Painel de ' + nomeMes(m) + ' de ' + ano(m),
      numeros: [
        { nome: 'Receitas', valor: real(T.renda), nota: aReceber ? 'faltam ' + real(aReceber) : T.renda ? 'tudo recebido' : 'nenhuma no mês', ir: ver('receitas') },
        { nome: 'Despesas', valor: real(T.desp), nota: aPagar ? 'faltam pagar ' + real(aPagar) : T.desp ? 'tudo pago' : 'nenhuma no mês', ir: ver('despesas') },
        { nome: 'Resultado', valor: (T.res > 0 ? '+ ' : T.res < 0 ? '\u2212 ' : '') + real(Math.abs(T.res)), nota: T.guard ? real(T.guard) + ' guardados' : 'receitas menos despesas', ir: this.ir('mes') }
      ],
      ...this.regua(T), ...this.saldoEstimado(), ...this.avisoDoPainel(), ...this.evolucao(m), ...this.proximasContas(arte), ...this.maioresGastos(T, m), ...this.resumoDoPlano(m)
    };
  },
  /* Um aviso por vez: primeiro o da mudança de lugar das telas, depois o de backup. */
  avisoDoPainel() {
    const c = this.state.config;
    if (c.novidade !== '3.0' && this.state.itens.length) return { novidade: true, abrirCartoes: this.ir('cartoes'), abrirCaixinhas: this.ir('caixinhas'), entendi: () => this.configurar({ novidade: '3.0' }), lembrar: false };
    return this.lembreteDeBackup();
  },
  /* A renda do mês é o comprimento da régua. Se os gastos passam dela, a régua cresce e uma marca mostra onde a renda acabou.
     Em colunas, cada grupo tem a própria altura e a última coluna mostra quanto sobrou ou faltou. */
  regua(T) {
    const c = this.state.config, ver = (filtro) => this.ir('lancamentos', '', { filtro, cat: '', busca: '' });
    const eixo = (v) => (dinheiro.oculto ? '' : v === 0 ? dinheiro.simbolo + ' 0' : v >= 1e6 ? NUM.format(v / 1e6) + ' mi' : v >= 1000 ? NUM.format(v / 1000) + ' mil' : NUM.format(v));
    const receitas = this.state.aba === 'receitas', fechar = (r) => ({ falta: 0, ...r, valor: real(r.v), zero: r.v ? '' : 'zero' }), aberto = (n) => cent(soma(T.d.filter((x) => x.g === n && !x.feito), (x) => x.valor));
    let partes, lados, base = Math.max(T.renda, T.desp + T.guard), estourou = false;
    if (receitas) {
      base = T.renda;
      partes = lados = this.fontesDeRenda(T).map((r) => fechar({ ...r, ir: ver('receitas') }));
    } else {
      const livre = cent(T.renda - T.desp - T.guard), grupos = [
        { nome: 'Despesas fixas', v: T.fixa, falta: aberto('fixa'), classe: 't-fixa', ir: ver('fixas') }, { nome: 'Parcelas', v: T.parcela, falta: aberto('parcela'), classe: 't-parcela', ir: ver('parceladas') },
        { nome: 'De momento', v: T.momento, falta: aberto('momento'), classe: 't-momento', ir: ver('momento') }, { nome: 'Guardado', v: T.guard, classe: 't-guardado', ir: this.ir('caixinhas') }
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
      /* O que ainda não aconteceu aparece listrado, dentro da cor do próprio grupo. */
      regua: partes.flatMap((r) => [{ ...r, v: cent(r.v - r.falta) }, { ...r, v: r.falta, classe: r.classe + ' falta' }]).filter((r) => r.v > 0), legenda: partes, temFalta: partes.some((r) => r.falta > 0), faltaNome: receitas ? 'falta receber' : 'falta pagar', marcas, estourou, reguaClasse: estourou ? 'passou' : '', limiteClasse: T.renda / (base || 1) < 0.4 ? 'cedo' : '', marcaRenda: pc(T.renda), reguaAlt: partes.map((r) => r.nome + ' ' + r.valor).join(', '),
      lados: lados.map((r) => ({ ...r, h: r.v / teto * 100 + '%', falta: r.v ? r.falta / r.v * 100 + '%' : '0%' })), linhas
    };
  },
  /* As quatro maiores fontes de renda do mês; o que passar disso vira Outras. */
  fontesDeRenda(T) {
    const nomes = {}, faltam = {};
    T.o.filter((x) => x.i.kind === 'renda').forEach((x) => { nomes[x.i.nome] = (nomes[x.i.nome] || 0) + x.valor; if (!x.feito) faltam[x.i.nome] = (faltam[x.i.nome] || 0) + x.valor; });
    const l = Object.keys(nomes).sort((a, b) => nomes[b] - nomes[a]), maiores = l.slice(0, l.length > 5 ? 4 : 5).map((nome) => ({ nome, v: nomes[nome], falta: faltam[nome] || 0 })), resto = soma(l.slice(maiores.length), (n) => nomes[n]);
    return [...maiores, ...(resto ? [{ nome: 'Outras', v: resto, falta: soma(l.slice(maiores.length), (n) => faltam[n] || 0) }] : [])].map((r, i) => ({ ...r, classe: 't-r' + (i + 1) }));
  },
  saldoEstimado() {
    const s = this.state, abrir = () => this.abrir({ k: 'saldo', valor: '' });
    if (!s.saldo) return { semSaldo: true, abrirSaldo: abrir };
    const agora = this.calc.saldoHoje(), br = (d) => d.split('-').reverse().join('/');
    /* Na última semana do mês, ou quando nada mais muda nele, a previsão que interessa é a do mês seguinte. */
    let fim = iso(mk(hoje()), 31), depois = this.calc.previsto(fim);
    if (depois.saldo === agora.saldo || diasNo(mk(hoje())) - +hoje().slice(8) < 7) { fim = iso(mk(hoje()) + 1, 31); depois = this.calc.previsto(fim); }
    const partes = [agora.entrou && 'entraram ' + real(agora.entrou), agora.voltou && real(agora.voltou) + ' voltaram das caixinhas', agora.saiu && 'saíram ' + real(agora.saiu), agora.guardou && real(agora.guardou) + ' foram para as caixinhas'].filter(Boolean);
    return {
      temSaldo: true, abrirSaldo: abrir, explica: s.explica, explicar: () => this.setState({ explica: !s.explica }), abrirSimulacao: this.ir('simulacao'), saldoHoje: real(agora.saldo), saldoClasse: agora.saldo < 0 ? 'negativo' : '', saldoFim: real(depois.saldo), saldoFimClasse: depois.saldo < 0 ? 'negativo' : '', saldoFimNome: 'Previsto para ' + +fim.slice(8) + ' de ' + nomeMes(mk(fim)),
      saldoTexto: 'Você informou ' + real(s.saldo.valor) + ' em ' + br(s.saldo.data) + '. ' + (partes.length ? 'Depois disso, ' + [partes.slice(0, -1).join(', '), partes[partes.length - 1]].filter(Boolean).join(' e ') + '.' : 'Nada entrou nem saiu depois disso.') + ' Conta em aberto só sai do saldo quando você marca como paga. A previsão conta o que falta receber, pagar e guardar até o dia.',
      saldoAviso: depois.semVencimento ? 'Há compras no crédito sem dia de vencimento, então o app não sabe quando a fatura vence.' : ''
    };
  },
  lembreteDeBackup() {
    const { itens, config: c } = this.state, desde = c.ultimoBackup || c.desde, dias = desde ? diasDesde(desde) : 0;
    if (c.lembrete === '0' || !itens.length || dias < +c.lembrete || (c.adiado && diasDesde(c.adiado) < 7)) return { lembrar: false };
    return { lembrar: true, lembreteTexto: c.ultimoBackup ? 'Seu último backup foi há ' + dias + ' dias.' : 'Você ainda não fez nenhum backup.', baixar: this.baixar, adiar: () => this.configurar({ adiado: hoje() }) };
  },
  /* Receitas e despesas lado a lado. O período termina neste mês, a não ser que a pessoa esteja olhando um mês fora dele. */
  meses(m, n) { const h = mk(hoje()), fim = m > h || m <= h - n ? m : h, primeiro = Math.min(m, fim, ...this.state.itens.map((i) => mk(i.data))); return Array.from({ length: n }, (_, k) => fim - n + 1 + k).filter((x) => x >= primeiro); },
  evolucao(m) {
    const n = +this.state.config.periodo, l = this.meses(m, n).map((x) => ({ x, ...this.calc.tot(x) })), teto = Math.max(1, ...l.flatMap((t) => [t.renda, t.desp]));
    return {
      periodos: [['3', '3 meses'], ['6', '6 meses'], ['12', '12 meses']].map(([v, nome]) => ({ nome, on: this.state.config.periodo === v, pick: () => this.configurar({ periodo: v }) })), poucosMeses: l.length < 2, evolucaoClasse: 'n' + n,
      barras: l.map((t) => ({ mes: curto(t.x), on: t.x === m, renda: t.renda / teto * 100 + '%', desp: t.desp / teto * 100 + '%', res: (t.res > 0 ? '+' : t.res < 0 ? '\u2212' : '') + inteiro(Math.abs(t.res)), classe: t.res < 0 ? 'negativo' : '', alt: maiusc(nomeMes(t.x)) + ' de ' + ano(t.x) + ': receitas ' + real(t.renda) + ', despesas ' + real(t.desp) + ', resultado ' + real(t.res), abrir: () => this.setState({ mes: t.x, dia: null }) }))
    };
  },
  proximasContas(arte) {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    const l = this.calc.contasAPagar(iso(d.getFullYear() * 12 + d.getMonth(), d.getDate())), vencidas = l.filter((c) => c.vencida).length;
    return {
      temContas: l.length > 0, semContas: !l.length, verContas: this.ir('contas'), verContasNome: l.length > 4 ? 'Ver as ' + l.length : 'Ver todas',
      contasTexto: l.length ? real(soma(l, (c) => c.valor)) + ' em 30 dias' + (vencidas ? ', com ' + plural(vencidas, 'vencida', 'vencidas') : '') : '', /* Aqui cabe pouco: a fatura vai sem o mês, e a data, sozinha. */
      contas: l.slice(0, 4).map((c) => ({ ...this.linhaDaConta(c, arte), nome: c.curto || c.nome, ...(c.vence && !c.vencida ? { quando: c.vence === hoje() ? 'Hoje' : diaMes(c.vence) } : {}) })),
      semVencimento: l.some((c) => !c.vence) || this.cartoesAtivos().some((c) => !c.vence && this.state.itens.some((i) => i.forma === 'credito' && i.banco === c.id)), abrirCartoes: this.ir('cartoes')
    };
  },
  /* As cinco categorias que mais pesaram, com a diferença para o mês anterior. */
  maioresGastos(T, m) {
    const agora = this.calc.porCat(T.d), antes = this.calc.porCat(this.calc.tot(m - 1).d), nomes = Object.keys(agora).sort((a, b) => agora[b] - agora[a]), maior = Math.max(1, ...Object.values(agora));
    return {
      temGasto: nomes.length > 0, semGasto: !nomes.length, verEvolucao: this.ir('evolucao'),
      maiores: nomes.slice(0, 5).map((k) => { const d = Math.round(agora[k] - (antes[k] || 0)); const limite = this.calc.limiteDe(k, m), escala = Math.max(maior, ...nomes.slice(0, 5).map((x) => this.calc.limiteDe(x, m))); return { nome: k, ic: this.icone(k, 'despesa'), valor: real(agora[k]), w: agora[k] / escala * 100 + '%', limite: limite ? { x: limite / escala * 100 + '%', alt: 'limite de ' + real(limite) } : null, classe: limite && agora[k] > limite ? 'passou' : '', dif: !Object.keys(antes).length ? '' : !d ? 'igual a ' + nomeMes(m - 1) : dinheiro.simbolo + ' ' + inteiro(Math.abs(d)) + (d > 0 ? ' a mais' : ' a menos'), abrir: this.ir('lancamentos', '', { cat: k, filtro: 'tudo', busca: '' }) }; }),
      temTraco: nomes.slice(0, 5).some((k) => this.calc.limiteDe(k, m)), outros: nomes.length > 5 ? plural(nomes.length - 5, 'outra categoria soma ', 'outras categorias somam ') + real(soma(nomes.slice(5), (k) => agora[k])) : ''
    };
  },
  /* Orçamento e metas em poucas linhas: o total, o que pede atenção e as duas metas mais próximas. Sem orçamento ou sem caixinha, convida a criar. */
  resumoDoPlano(m) {
    const o = this.calc.orcamentoDoMes(m), alerta = o.com.filter((l) => l.estado !== 'ok').slice(0, 3), l = this.caixasAtivas(), parte = (c) => (c.meta ? this.calc.meta(c).parte : -1), total = soma(l, (c) => this.calc.totalCaixa(c, Infinity));
    const escolhidas = [...l].filter((c) => !c.meta || this.calc.meta(c).falta).concat(l.filter((c) => c.meta && !this.calc.meta(c).falta)).sort((a, b) => (!!b.meta - !!a.meta) || parte(b) - parte(a)).slice(0, o.com.length ? 2 : 3);
    return {
      planoNome: o.com.length || l.some((c) => c.meta) ? 'Orçamento e metas' : 'Orçamento e caixinhas', verOrcamento: this.ir('orcamento'), verCaixinhas: this.ir('caixinhas'),
      temLimites: o.com.length > 0, semLimites: !o.com.length, orcTotal: real(o.gasto) + ' de ' + real(o.limite), orcW: Math.min(100, o.parte * 100) + '%', orcClasse: o.resta < 0 ? 'passou' : '', orcTexto: o.resta >= 0 ? 'Restam ' + real(o.resta) : 'Passou ' + real(-o.resta),
      alertas: alerta.map((x) => { const d = this.linhaDoLimite(x); return { ...d, texto: d.resta + ' ' + d.restaNota }; }),
      temCofre: l.length > 0, semCofre: !l.length, guardadoTotal: real(total) + ' guardados',
      cofrinhos: escolhidas.map((c) => ({ nome: c.nome, total: real(this.calc.totalCaixa(c, Infinity)), ...this.resumoDaMeta(c), status: c.meta ? this.resumoDaMeta(c).metaTexto : this.situacao(c, m), abrir: this.ir('caixinhas', c.id) }))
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
<h1 class="sr">{{ painelNome }}</h1>
<sc-if value="{{ novidade }}"><div class="lembrete" role="note"><span>O Pocketful foi reorganizado. Seus cartões estão em Movimentos, e as caixinhas, em Planejar.</span><span class="lembrete-acoes"><button type="button" class="elo" onClick="{{ abrirCartoes }}">Ver cartões</button><button type="button" class="elo" onClick="{{ abrirCaixinhas }}">Ver caixinhas</button><button type="button" class="elo" onClick="{{ entendi }}">Entendi</button></span></div></sc-if>
<sc-if value="{{ lembrar }}"><div class="lembrete" role="note"><span>{{ lembreteTexto }} Seus lançamentos existem só neste navegador.</span><span class="lembrete-acoes"><button type="button" class="elo" onClick="{{ baixar }}">Baixar backup</button><button type="button" class="elo" onClick="{{ adiar }}">Agora não</button></span></div></sc-if>
<div class="painel">
<div class="p-resumo">
<section class="escuro">
<div class="linha-mes">
<div class="mes">
<button type="button" aria-label="Mês anterior" onClick="{{ mesAnterior }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m14.500 6-6 6 6 6"></path></svg></button>
<strong aria-live="polite">{{ mesNome }}</strong>
<button type="button" aria-label="Próximo mês" onClick="{{ mesSeguinte }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9.500 6 6 6-6 6"></path></svg></button>
</div>
<sc-if value="{{ foraDeHoje }}"><button type="button" class="discreto" onClick="{{ irHoje }}">Voltar ao mês atual</button></sc-if>
<div class="trocador" role="group" aria-label="Formato do gráfico"><button type="button" aria-label="Ver em régua" title="Régua" aria-pressed="{{ naRegua }}" onClick="{{ verRegua }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 9h17v6h-17ZM9 9v6M14.500 9v6"></path></svg></button><button type="button" aria-label="Ver em colunas" title="Colunas" aria-pressed="{{ nasColunas }}" onClick="{{ verColunas }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V10h3.500v10ZM10.300 20V4h3.500v16ZM15.500 20v-7H19v7Z"></path></svg></button></div>
</div>
<div class="resumo">
<sc-if value="{{ temSaldo }}"><div class="agora"><span>Saldo hoje</span><b class="{{ saldoClasse }}">{{ saldoHoje }}</b><button type="button" class="previsto" onClick="{{ abrirSimulacao }}">{{ saldoFimNome }}<strong class="{{ saldoFimClasse }}">{{ saldoFim }}</strong><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5.500 6.500 6.500L9 18.500"></path></svg></button></div></sc-if>
<sc-if value="{{ semSaldo }}"><div class="agora vazia"><span>Saldo da conta</span><p>Informe quanto tem na conta, e o app acompanha o que entra e sai.</p><button type="button" class="botao claro" onClick="{{ abrirSaldo }}">Informar saldo</button></div></sc-if>
<ul class="numeros"><sc-for list="{{ numeros }}" as="n"><li><button type="button" onClick="{{ n.ir }}"><span>{{ n.nome }}</span><b>{{ n.valor }}</b><small>{{ n.nota }}</small></button></li></sc-for></ul>
</div>
<sc-if value="{{ emRegua }}">
<div class="regua {{ reguaClasse }}" role="img" aria-label="{{ reguaAlt }}">
<div class="regua-barra"><sc-for list="{{ regua }}" as="r"><i class="{{ r.classe }} {{ r.zero }}" style="flex-grow: {{ r.v }}"></i></sc-for></div>
<sc-if value="{{ estourou }}"><div class="limite {{ limiteClasse }}" style="left: {{ marcaRenda }}"><span>A renda acabou aqui</span></div></sc-if>
<div class="marcas"><sc-for list="{{ marcas }}" as="k"><span class="{{ k.classe }}" style="left: {{ k.x }}">{{ k.v }}</span></sc-for></div>
</div>
<div class="legenda">
<sc-for list="{{ legenda }}" as="r">
<button type="button" onClick="{{ r.ir }}"><i class="{{ r.classe }}"></i><span>{{ r.nome }}</span><b>{{ r.valor }}</b><sc-if value="{{ r.nota }}"><small>{{ r.nota }}</small></sc-if></button>
</sc-for>
</div>
</sc-if>
<sc-if value="{{ emColunas }}">
<div class="lados">
<div class="lados-grade" aria-hidden="true"><sc-for list="{{ linhas }}" as="k"><span style="bottom: {{ k.y }}">{{ k.v }}</span></sc-for></div>
<div class="lados-barras" style="--quantos: {{ quantos }}"><sc-for list="{{ lados }}" as="r"><button type="button" onClick="{{ r.ir }}"><span class="lado-area"><i class="{{ r.classe }} {{ r.zero }}" style="height: {{ r.h }}"><u style="height: {{ r.falta }}"></u></i></span><span class="lado-nome">{{ r.nome }}</span><b>{{ r.valor }}</b></button></sc-for></div>
</div>
</sc-if>
<sc-if value="{{ semRenda }}"><p class="sem-renda">Nenhuma renda em {{ mesMin }}.</p></sc-if>

<sc-if value="{{ semRenda }}"><p class="sem-renda">Nenhuma renda em {{ mesMin }}.</p></sc-if>
<div class="origem"><sc-if value="{{ temSaldo }}"><button type="button" aria-expanded="{{ explica }}" onClick="{{ explicar }}">Como o saldo é calculado</button><button type="button" onClick="{{ abrirSaldo }}">Atualizar saldo</button></sc-if><sc-if value="{{ temFalta }}"><span class="falta-nome"><i></i>Listrado: {{ faltaNome }}</span></sc-if><sc-if value="{{ temSaldo }}"><sc-if value="{{ explica }}"><p>{{ saldoTexto }}</p></sc-if></sc-if></div>
</section>
<div class="abas-mes" role="group" aria-label="O que o gráfico mostra"><sc-for list="{{ abas }}" as="a"><button type="button" aria-pressed="{{ a.on }}" onClick="{{ a.pick }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ a.ic }}"></path></svg>{{ a.nome }}</button></sc-for></div>
</div>
<section class="folha bloco p-evolucao">
<div class="titulo-acao"><h2>Receitas e despesas</h2><div class="segmento" role="group" aria-label="Período"><sc-for list="{{ periodos }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></div>
<div class="nomes"><span><i class="c-renda"></i>Receitas</span><span><i class="c-desp"></i>Despesas</span><span class="suave">Embaixo, o resultado do mês</span></div>
<div class="pares {{ evolucaoClasse }}"><sc-for list="{{ barras }}" as="b"><button type="button" aria-pressed="{{ b.on }}" aria-label="{{ b.alt }}" onClick="{{ b.abrir }}"><span class="par"><i class="c-renda" style="height: {{ b.renda }}"></i><i class="c-desp" style="height: {{ b.desp }}"></i></span><span class="rot">{{ b.mes }}</span><b class="{{ b.classe }}">{{ b.res }}</b></button></sc-for></div>
<sc-if value="{{ poucosMeses }}"><p class="nota">Com mais um mês de lançamentos, dá para comparar.</p></sc-if>
</section>
<section class="folha bloco p-contas">
<div class="titulo-acao"><h2>Próximas contas</h2><button type="button" class="elo" onClick="{{ verContas }}">{{ verContasNome }}</button></div>
<sc-if value="{{ temContas }}"><p class="nota">{{ contasTexto }}</p><ul class="contas"><sc-for list="{{ contas }}" as="c"><li><sc-if value="{{ c.arte }}"><span class="mini" aria-hidden="true" style="background: {{ c.arte }}"></span></sc-if><sc-if value="{{ c.ic }}"><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ c.ic }}"></path></svg></span></sc-if><span class="conta-nome"><b>{{ c.nome }}</b><small class="{{ c.classe }}">{{ c.quando }}</small></span><span class="num">{{ c.valor }}</span><button type="button" class="situacao-pg {{ c.classe }}" aria-label="{{ c.alt }}" onClick="{{ c.pagar }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg><span class="so-largo">{{ c.acao }}</span></button></li></sc-for></ul></sc-if>
<sc-if value="{{ semContas }}"><p class="vazio">Nada para pagar nos próximos 30 dias.</p></sc-if>
<sc-if value="{{ semVencimento }}"><p class="nota">Há cartão sem dia de vencimento. <button type="button" class="elo" onClick="{{ abrirCartoes }}">Informar</button></p></sc-if>
</section>
<section class="folha bloco p-gastos">
<div class="titulo-acao"><h2>Para onde foi o dinheiro</h2><button type="button" class="elo" onClick="{{ verEvolucao }}">Ver análise</button></div>
<sc-if value="{{ temGasto }}"><ul class="maiores"><sc-for list="{{ maiores }}" as="c"><li><button type="button" onClick="{{ c.abrir }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ c.ic }}"></path></svg><span class="maior-nome">{{ c.nome }}</span><span class="trilho {{ c.classe }}"><i style="width: {{ c.w }}"></i><sc-if value="{{ c.limite }}"><u style="left: {{ c.limite.x }}"><span class="sr">{{ c.limite.alt }}</span></u></sc-if></span><b class="num">{{ c.valor }}</b><small>{{ c.dif }}</small></button></li></sc-for></ul><p class="nota"><sc-if value="{{ outros }}"><span>{{ outros }}</span></sc-if><sc-if value="{{ temTraco }}"><span class="traco">O traço é o limite do orçamento</span></sc-if></p></sc-if>
<sc-if value="{{ semGasto }}"><p class="vazio">Nenhuma despesa em {{ mesMin }}.</p></sc-if>
</section>
<section class="folha bloco p-caixinhas">
<div class="titulo-acao"><h2>{{ planoNome }}</h2><button type="button" class="elo" onClick="{{ verOrcamento }}">Planejar</button></div>
<sc-if value="{{ temLimites }}"><button type="button" class="plano-total {{ orcClasse }}" onClick="{{ verOrcamento }}"><span class="entre"><b>{{ orcTexto }}</b><span>{{ orcTotal }}</span></span><span class="trilho"><i style="width: {{ orcW }}"></i></span></button><ul class="alertas"><sc-for list="{{ alertas }}" as="l"><li class="{{ l.classe }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ l.ic }}"></path></svg><span>{{ l.nome }}</span><span>{{ l.texto }}</span></li></sc-for></ul></sc-if>
<sc-if value="{{ semLimites }}"><p class="nota convite">Defina quanto quer gastar em cada categoria. <button type="button" class="elo" onClick="{{ verOrcamento }}">Criar orçamento</button></p></sc-if>
<sc-if value="{{ temCofre }}"><div class="titulo-acao menor"><h3>{{ guardadoTotal }}</h3><button type="button" class="elo" onClick="{{ verCaixinhas }}">Ver caixinhas</button></div><ul class="cofrinhos"><sc-for list="{{ cofrinhos }}" as="c"><li><button type="button" onClick="{{ c.abrir }}"><span class="entre"><b>{{ c.nome }}</b><span class="num">{{ c.total }}</span></span><sc-if value="{{ c.temMeta }}"><span class="trilho-ouro"><i style="width: {{ c.metaW }}"></i></span></sc-if><small>{{ c.status }}</small></button></li></sc-for></ul></sc-if>
<sc-if value="{{ semCofre }}"><p class="nota convite">Guarde um valor por mês para uma meta. <button type="button" class="elo" onClick="{{ verCaixinhas }}">Criar caixinha</button></p></sc-if>
</section>
</div>
</sc-if>
`;

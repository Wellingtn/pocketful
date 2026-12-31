'use strict';
/* Estado, navegação e o que é comum a todas as telas. */
/* Cada área responde a uma pergunta. A tela é o que muda na área; o nome dela vai no endereço. */
const AREAS = [
  { id: 'painel', nome: 'Painel', telas: [['painel', 'Painel']] },
  { id: 'movimentos', nome: 'Movimentos', telas: [['lancamentos', 'Lançamentos'], ['contas', 'Contas'], ['cartoes', 'Cartões'], ['fixas', 'Fixas e parcelas']] },
  { id: 'planejar', nome: 'Planejar', telas: [['orcamento', 'Orçamento'], ['caixinhas', 'Caixinhas e metas'], ['simulacao', 'Simulação']] },
  { id: 'analises', nome: 'Análises', telas: [['mes', 'Mês'], ['evolucao', 'Evolução'], ['patrimonio', 'Patrimônio']] }
];
const TELAS = [...AREAS.flatMap((a) => a.telas.map(([id]) => id)), 'configuracoes'];
const areaDe = (tela) => AREAS.find((a) => a.telas.some(([id]) => id === tela));
/* Endereços que mudaram de nome continuam abrindo. */
const NOMES_ANTIGOS = { investimentos: 'caixinhas' };
const SECOES = ['geral', 'aparencia', 'categorias', 'dados', 'sobre'];
/* O endereço diz onde a pessoa está: #investimentos/abc abre a caixinha abc. */
const lerRota = (inicio) => { const [pedida, sub] = location.hash.slice(1).split('/'), tela = NOMES_ANTIGOS[pedida] || pedida; return TELAS.includes(tela) ? { tela, sub: decodeURIComponent(sub || '') } : { tela: inicio, sub: '' }; };
const escreverRota = ({ tela, sub }) => '#' + tela + (sub ? '/' + encodeURIComponent(sub) : '');
const marcaDe = (cartao) => 'cartao-' + cartao.id.replace(/[^\w-]/g, '');
const temaDoSistema = matchMedia('(prefers-color-scheme: dark)');

/* [[nome]] é trocado pelo modelo daquele nome, que também pode ter os dele. */
const juntarModelos = (nome) => MODELOS[nome].replace(/\[\[(\w+)\]\]/g, (_, outro) => juntarModelos(outro));

class App {
  constructor() {
    ['foco', 'fechar', 'salvar', 'baixar', 'restaurar', 'exportar', 'copiarSuporte', 'novoCartao'].forEach((nome) => { this[nome] = this[nome].bind(this); });
    this.modelo = lerModelo(juntarModelos('casca'));
    const config = carregarConfig(), dados = carregar();
    /* Quem começa agora não precisa saber onde as telas ficavam antes. */
    if (!dados.itens.length) config.novidade = '3.0';
    this.state = { ...dados, config, ...lerRota(config.inicio), mes: mk(hoje()), f: null, menu: false, filtro: 'tudo', cat: '', busca: '', dia: null, imp: null, aviso: avisoInicial, erro: '', volta: null, todas: false, aba: 'despesas', lista: '', listaQ: '', todasContas: false, simMes: 0, explica: false, contasMeses: 1, contasTipo: 'tudo', contasDia: '', comparar: 'anterior', emAnos: false, anoVisto: null, anoLado: 'desp', patMes: null, fixasAba: 'fixas', fixaMeses: 6, fixaTudo: false, achados: 60, ultimas: {} };
    this.registrarDia();
  }
  /* As contas sobre os dados de agora. */
  get calc() {
    const s = this.state, base = [...Object.values(soDados(s)), hoje()];
    if (!this.contas || base.some((v, i) => v !== this.base0[i])) { this.contas = new Calculo(s); this.base0 = base; }
    return this.contas;
  }
  /* Registra o que aconteceu sozinho desde a última vez, como o salário que caiu ontem. Roda ao abrir e quando a pessoa volta para a página. */
  registrarDia() {
    const novos = this.calc.completar();
    if (!novos.length) return false;
    this.state = { ...this.state, movimentos: [...this.state.movimentos, ...novos] };
    this.guardar();
    return true;
  }
  cartoesAtivos() { return this.state.cartoes.filter((c) => !c.arquivado); }
  caixasAtivas() { return this.state.caixas.filter((c) => !c.arquivada); }
  setState(x) {
    const antes = this.state, s = { ...antes, ...x };
    this.state = s;
    if (Object.keys(soDados(s)).some((k) => s[k] !== antes[k])) {
      usarMoeda(s.moeda, s.config.ocultar);
      /* Desfazer vale para a última ação. Se outra mudança veio depois, a anterior não pode mais ser desfeita por cima dela. */
      if (antes.volta && !('volta' in x)) Object.assign(s, { volta: null, aviso: '' });
      const novos = new Calculo(s).completar();
      if (novos.length) s.movimentos = [...s.movimentos, ...novos];
      this.guardar();
      if (!s.config.desde && s.itens.length) s.config = { ...s.config, desde: hoje() };
    }
    if (s.config !== antes.config) gravar(CHAVE_CONFIG, s.config);
    if (location.hash !== escreverRota(s)) history.replaceState(null, '', escreverRota(s));
    if (antes.f && !s.f && this.voltarFoco) { const el = this.voltarFoco; this.voltarFoco = null; depois.push(() => { if (el.isConnected) el.focus(); }); }
    this.desenhar();
  }
  guardar() {
    if (!gravar(CHAVE, compactar(this.state))) { this.state.aviso = 'Não consegui salvar neste navegador. Baixe um backup agora.'; clearTimeout(this.t); }
  }
  desenhar() {
    const { config: c, moeda, f, tela } = this.state, escuro = c.tema === 'escuro' || (c.tema === 'auto' && temaDoSistema.matches);
    usarMoeda(moeda, c.ocultar);
    Object.assign(document.documentElement.dataset, { tema: escuro ? 'escuro' : 'claro', nav: c.nav, texto: c.texto, animar: c.animar ? 'sim' : 'nao', tela });
    document.querySelector('meta[name=theme-color]').content = escuro ? '#1D1829' : '#FFFFFF';
    document.documentElement.style.overflow = f ? 'hidden' : '';
    encaixar(document.getElementById('app'), expandir(this.modelo.c, this.valores(), '', []), false);
    depois.splice(0).forEach((g) => g());
  }
  ir(tela, sub = '', extra) {
    return () => {
      const destino = escreverRota({ tela, sub });
      if (location.hash !== destino) location.hash = destino;
      const area = areaDe(tela);
      this.setState({ tela, sub, menu: false, f: null, dia: null, lista: '', fixaMeses: 6, fixaTudo: false, ...(area ? { ultimas: { ...this.state.ultimas, [area.id]: tela } } : {}), ...extra });
      scrollTo(0, 0);
      /* No celular, as abas rolam para o lado: a atual precisa ficar à vista. */
      document.querySelectorAll('.indice nav [aria-current], .abas-area [aria-current]').forEach((aba) => { aba.parentElement.scrollLeft = aba.offsetLeft - aba.parentElement.offsetLeft - 60; });
    };
  }
  /* Tocar na área volta para a última tela vista nela; se já está nela, vai para a primeira. */
  irArea(a) { return () => this.ir(areaDe(this.state.tela) === a ? a.telas[0][0] : this.state.ultimas[a.id] || a.telas[0][0])(); }
  configurar(x) { this.setState({ config: { ...this.state.config, ...x } }); }
  foco(el) { if (el && this.querFoco) { this.querFoco = false; el.focus(); } }
  abrir(f) {
    /* No celular, focar a busca abriria o teclado por cima da lista. */
    this.querFoco = f.k !== 'carnes' || matchMedia('(hover: hover)').matches;
    if (!this.state.f) this.voltarFoco = document.activeElement;
    this.setState({ f, menu: false, erro: '', lista: '' });
  }
  /* Quem abriu Antecipar a partir da lista de carnês volta para ela ao fechar ou salvar. */
  fechar() { this.setState({ f: (this.state.f && this.state.f.volta) || null, menu: false, erro: '', lista: '' }); }
  muda(x) { this.setState({ f: { ...this.state.f, ...x }, erro: '' }); }
  avisa(aviso, extra, reversivel) {
    const antes = soDados(this.state);
    clearTimeout(this.t);
    this.t = setTimeout(() => this.setState({ aviso: '', volta: null }), reversivel ? 8000 : 3000);
    this.setState({ f: null, erro: '', lista: '', aviso, volta: reversivel ? antes : null, ...extra });
  }
  categorias(kind) { return this.state.cats.filter((c) => c.kind === kind).map((c) => c.nome); }
  icone(nome, kind) { const c = this.state.cats.find((x) => x.nome === nome && x.kind === kind); return ICONES[c ? c.ic : 'etiqueta']; }
  /* Cada função devolve os nomes usados entre {{ }} no modelo. */
  valores() {
    const s = this.state, { tela, sub, config: c } = s, b = this.base();
    const caixa = tela === 'caixinhas' && this.caixasAtivas().find((x) => x.id === sub), cartao = tela === 'cartoes' && this.cartoesAtivos().find((x) => x.id === sub), fixa = tela === 'fixas' && sub && this.calc.recorrentes().find((l) => l.some((i) => i.id === sub));
    const qual = tela === 'painel' && !s.itens.length && !this.caixasAtivas().length ? 'telaInicio' : caixa ? 'caixaAberta' : cartao ? 'cartaoAberto' : fixa ? 'fixaAberta' : tela === 'lancamentos' && sub === 'importar' ? 'telaImportar'
      : { painel: 'telaPainel', lancamentos: 'telaLancamentos', contas: 'telaContas', cartoes: 'telaCarteira', fixas: 'telaFixas', orcamento: 'telaOrcamento', caixinhas: 'telaCaixinhas', simulacao: 'telaSimulacao', mes: 'telaMes', evolucao: 'telaEvolucao', patrimonio: 'telaPatrimonio', configuracoes: 'telaConfiguracoes' }[tela];
    const area = areaDe(tela), item = (a) => ({ nome: a.nome, ic: ICONES[a.id], placa: 'p-' + a.id, atual: area === a ? 'page' : undefined, ir: this.irArea(a), telas: a.telas.length > 1 ? a.telas.map(([id, nome]) => ({ nome, atual: tela === id ? 'page' : undefined, ir: this.ir(id) })) : [] });
    return {
      em: { [qual]: true }, temCabeca: qual !== 'telaPainel' && qual !== 'telaConfiguracoes', temMes: ['telaPainel', 'telaLancamentos', 'cartaoAberto', 'telaOrcamento', 'telaCaixinhas', 'caixaAberta', 'telaMes'].includes(qual) || (qual === 'telaContas' && c.contas === 'calendario'),
      abasArea: area && area.telas.length > 1 && !caixa && !cartao && !fixa && qual !== 'telaImportar' ? { nome: 'Telas de ' + area.nome, telas: item(area).telas } : null,
      mesNome: b.N + ' ' + ano(b.m), mesCurto: b.N, mesMin: nomeMes(b.m), foraDeHoje: b.m !== mk(hoje()),
      mesAnterior: () => this.setState({ mes: b.m - 1, dia: null }), mesSeguinte: () => this.setState({ mes: b.m + 1, dia: null }), irHoje: () => this.setState({ mes: mk(hoje()), dia: null }),
      dockA: AREAS.slice(0, 2).map(item), dockB: AREAS.slice(2).map(item),
      abrirConfiguracoes: this.ir('configuracoes'), configAtual: tela === 'configuracoes' ? 'page' : undefined,
      olhoIc: c.ocultar ? ICONES.olhoFechado : ICONES.olho, olhoNome: c.ocultar ? 'Mostrar valores' : 'Ocultar valores', alternarOlho: () => this.configurar({ ocultar: !c.ocultar }),
      menuAberto: s.menu, navClasse: s.menu ? 'aberta' : '', alternarMenu: () => this.setState({ menu: !s.menu }), fecharMenu: () => this.setState({ menu: false }),
      novaRenda: this.novoItem('renda'), novaDespesa: this.novoItem('despesa'),
      aviso: s.aviso, podeDesfazer: !!s.volta, desfazer: () => this.avisa('Desfeito', s.volta),
      inerte: !!s.f, dialogo: !!s.f, f: {}, set: {},
      ...this[qual](b, caixa || cartao || fixa),
      ...(s.f ? this.formulario(b) : {})
    };
  }
  /* Contas usadas por mais de uma tela. */
  base() {
    const s = this.state, m = s.mes, T = this.calc.tot(m);
    const arte = (c) => (c.img ? 'center / cover url("' + c.img + '")' : c.cor);
    /* Como o pagamento de um lançamento aparece nas telas: "Crédito Nubank", "Pix Inter", "Dinheiro". */
    const forma = (i) => {
      const meio = FORMAS.find((x) => x.id === i.forma) || FORMAS[0], b = i.banco && (s.cartoes.find((c) => c.id === i.banco) || { nome: '(banco removido)', cor: '#8D87A0' });
      return { nome: meio.nome + (b ? ' ' + b.nome : ''), frase: meio.frase + (b ? ' ' + b.nome : ''), arte: b ? arte(b) : meio.arte };
    };
    const pagos = {};
    T.d.forEach((x) => { const k = x.i.forma + '|' + (x.i.banco || ''); (pagos[k] = pagos[k] || { ...forma(x.i), v: 0 }).v += x.valor; });
    return { m, T, N: maiusc(nomeMes(m)), arte, forma, pagos: Object.values(pagos).sort((a, b) => b.v - a.v) };
  }
  novoItem(kind, tipo) {
    const m = this.state.mes, cats = this.categorias(kind), querida = kind === 'renda' ? 'Salário' : tipo === 'fixa' ? 'Moradia' : 'Mercado';
    return () => this.abrir({
      k: kind, nome: '', valor: '', cat: cats.includes(querida) ? querida : cats[0] || '__nova', novaCat: '', tipo: tipo || (kind === 'renda' ? 'fixa' : 'momento'),
      data: m === mk(hoje()) ? hoje() : iso(m, 1), modo: 'vista', parc: '2', forma: 'pix', origem: 'conta', nota: '', banco: this.cartoesAtivos().length === 1 ? this.cartoesAtivos()[0].id : ''
    });
  }
  novoCartao() { this.abrir({ k: 'cartao', nome: '', cor: CORES[3][1], img: '', vence: '', fecha: '' }); }
}

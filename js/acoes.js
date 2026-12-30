'use strict';
/* Ações que mudam os dados. Cada janela tem a sua, chamada por salvar(). */
Object.assign(App.prototype, {
  salvar() {
    const f = this.state.f, erro = (t) => this.setState({ erro: t });
    const acao = { renda: 'salvarItem', despesa: 'salvarItem', cartao: 'salvarCartao', caixa: 'salvarCaixa', valor: 'salvarValor', categoria: 'salvarCategoria', antecipar: 'salvarAntecipacao', pagar: 'salvarPagamento', retirar: 'salvarRetirada', simular: 'salvarSimulacao', moeda: 'trocarMoeda', saldo: 'salvarSaldo', apagar: 'apagarTudo' }[f.k];
    if (!acao) return;
    if ('nome' in f && !f.nome.trim()) return erro('Escreva um nome para salvar.');
    this[acao](f, lerValor(f.valor || ''), erro);
  },
  salvarItem(f, valor, erro) {
    const s = this.state;
    if (!valor) return erro('Informe um valor maior que zero.');
    if (!DATA.test(f.data)) return erro('Escolha uma data entre 2000 e 2099.');
    const cat = f.cat === '__nova' ? f.novaCat.trim() : f.cat, parcelado = f.k === 'despesa' && f.tipo === 'momento' && f.modo === 'parc', parcelas = parcelado ? parseInt(f.parc, 10) : 1;
    if (!cat) return erro('Dê um nome para a nova categoria.');
    if (parcelado && !(parcelas >= 2)) return erro('Informe em quantos meses foi parcelado, a partir de 2.');
    if (parcelado && !podeParcelar(f.forma)) return erro('Compra parcelada só pode ser no Pix ou no crédito.');
    if (f.k === 'despesa' && temBanco(f.forma) && s.cartoes.length && !s.cartoes.some((c) => c.id === f.banco)) return erro('Escolha o banco.');
    if (parcelas > 120) return erro('O limite é de 120 parcelas.');
    const novo = { id: f.id || novoId('i'), kind: f.k, tipo: f.tipo, nome: f.nome.trim(), valor, cat, data: f.data, ...conferirPagamento({ kind: f.k, forma: f.forma, banco: f.banco }), parcelas, fim: null };
    const velho = f.id && s.itens.find((x) => x.id === f.id);
    novo.criado = velho ? velho.criado || 0 : Date.now();
    novo.pagas = velho ? conferirPagas({ ...novo, pagas: velho.pagas }) : {};
    /* As marcas de pago acompanham a compra se o mês dela mudar. */
    const anda = velho && velho.tipo === 'momento' ? mk(f.data) - mk(velho.data) : 0;
    novo.pagos = velho ? conferirPagos({ ...novo, pagos: Object.fromEntries(Object.entries(velho.pagos || {}).map(([k, p]) => [k[0] === 'a' ? k : String(+k + anda), p])) }) : {};
    if (!velho && f.k === 'despesa') {
      const pago = f.pago === undefined ? this.pagoPadrao(f) : f.pago, sozinho = this.pagoPadrao(f), chave = String(mk(f.data)), falta = pago ? this.calc.faltaNaCaixa(f.origem, f.tipo === 'fixa' ? valor : this.calc.valorDaParcela(novo, 0)) : '';
      if (falta) return erro(falta);
      if (!pago && sozinho) novo.pagos = { [chave]: { aberta: true } };
      else if (pago && !(sozinho && f.origem === 'conta')) novo.pagos = { [chave]: { data: f.data > hoje() ? hoje() : f.data, origem: f.origem, nota: f.origem === 'outros' ? f.nota.trim() : '', em: Date.now() } };
    }
    const cats = this.categorias(f.k).includes(cat) ? s.cats : [...s.cats, { kind: f.k, nome: cat, ic: 'etiqueta' }];
    let itens;
    /* Mudar algo fixo não reescreve o passado: o antigo termina e o novo começa na data escolhida. */
    const ini = velho && velho.tipo === 'fixa' ? Math.max(mk(f.data), mk(velho.data)) : 0;
    if (velho && ini > mk(velho.data) && s.mes > mk(velho.data)) itens = [...s.itens.map((x) => (x === velho ? { ...x, fim: ini - 1, pagos: conferirPagos({ ...x, fim: ini - 1 }) } : x)), { ...novo, id: novoId('i'), fim: f.tipo === 'fixa' && velho.fim !== null && velho.fim >= ini ? velho.fim : null }];
    else if (velho) itens = s.itens.map((x) => (x === velho ? { ...novo, fim: velho.tipo === f.tipo ? velho.fim : null } : x));
    else itens = [...s.itens, novo];
    this.avisa((f.k === 'renda' ? 'Renda' : 'Despesa') + (velho ? ' atualizada' : ' adicionada'), { itens, cats, mes: velho ? s.mes : mk(f.data) });
  },
  salvarAntecipacao(f, valor, erro) {
    const s = this.state, i = s.itens.find((x) => x.id === f.item), novas = this.calc.marcaveis(i, f.data).filter((k) => f.marcadas.includes(k)), pagas = { ...i.pagas }, em = Date.now();
    if (!novas.length && !f.tiradas.length) return erro(f.sim ? 'Toque nas parcelas que você anteciparia.' : 'Toque nas parcelas que você já pagou.');
    f.tiradas.forEach((k) => delete pagas[k]);
    if (novas.length) {
      if (!DATA.test(f.data) || (!f.sim && f.data > hoje())) return erro('A data do pagamento não pode ser no futuro.');
      if (f.sim && f.data < hoje()) return erro('Escolha uma data de hoje em diante.');
      if (f.data < i.data) return erro('A data do pagamento não pode ser antes da compra.');
      if (!valor) return erro('Informe quanto você pagou por elas.');
      if (f.sim) return this.mudarSim({ lista: [...s.sim.lista, { id: novoId('s'), tipo: 'antecipar', item: i.id, ks: novas, valor, data: f.data, on: true, em }] }, 'Entrou na simulação');
      Object.assign(pagas, this.calc.dividirValor(i, novas, valor, { data: f.data, naFatura: f.saida === 'fatura', em }));
    }
    this.avisa(novas.length ? plural(novas.length, 'parcela antecipada', 'parcelas antecipadas') : 'Antecipação desfeita', { itens: s.itens.map((x) => (x === i ? { ...i, pagas } : x)), f: f.volta || null }, true);
  },
  salvarCartao(f, _, erro) {
    const s = this.state, vence = parseInt(f.vence, 10) || 0, c = { id: f.id || novoId('c'), nome: f.nome.trim(), cor: f.cor, img: f.img, vence };
    if (f.vence.trim() && !(vence >= 1 && vence <= 31)) return erro('O dia do vencimento vai de 1 a 31.');
    this.avisa(f.id ? 'Cartão atualizado' : 'Cartão adicionado', { cartoes: f.id ? s.cartoes.map((x) => (x.id === f.id ? c : x)) : [...s.cartoes, c], f: f.volta ? { ...f.volta, banco: c.id } : null });
  },
  salvarSaldo(f, valor, erro) {
    const t = f.valor.trim();
    if (!/\d/.test(t)) return erro('Digite quanto tem na conta. Pode ser zero.');
    this.avisa(this.state.saldo ? 'Saldo atualizado' : 'Saldo cadastrado', { saldo: { valor: /^[-\u2212]/.test(t) ? -valor : valor, data: hoje(), em: Date.now() } });
  },
  salvarCaixa(f, valor, erro) {
    const s = this.state, nome = f.nome.trim();
    if (f.id) return this.avisa('Caixinha atualizada', { caixas: s.caixas.map((c) => (c.id === f.id ? { ...c, nome } : c)) });
    if (!valor) return erro('Informe um valor maior que zero.');
    this.avisa('Caixinha criada', { caixas: [...s.caixas, { id: novoId('b'), nome, valor, inicio: s.mes, ajustes: [], feitos: {}, retiradas: [] }] });
  },
  salvarValor(f, valor, erro) {
    const n = parseInt(f.n, 10);
    if (!valor) return erro('Informe um valor maior que zero.');
    if (f.escopo === 'alguns' && !(n >= 2)) return erro('Informe pelo menos 2 meses.');
    const a = { de: f.m, ate: f.escopo === 'um' ? f.m : f.escopo === 'alguns' ? f.m + n - 1 : null, valor };
    this.avisa('Valor atualizado', { caixas: this.state.caixas.map((c) => (c.id === f.cx ? { ...c, ajustes: [...c.ajustes, a] } : c)) });
  },
  salvarCategoria(f, _, erro) {
    const s = this.state, nome = f.nome.trim(), igual = (c) => c.kind === f.kind && c.nome === f.antes;
    if (nome !== f.antes && this.categorias(f.kind).some((n) => n.toLowerCase() === nome.toLowerCase() && n !== f.antes)) return erro('Já existe uma categoria com esse nome.');
    if (!f.antes) return this.avisa('Categoria criada', { cats: [...s.cats, { kind: f.kind, nome, ic: f.ic }] });
    this.avisa('Categoria atualizada', { cats: s.cats.map((c) => (igual(c) ? { ...c, nome, ic: f.ic } : c)), itens: nome === f.antes ? s.itens : s.itens.map((i) => (i.kind === f.kind && i.cat === f.antes ? { ...i, cat: nome } : i)), cat: s.cat === f.antes ? nome : s.cat });
  },
  salvarPagamento(f, valor, erro) {
    if (!DATA.test(f.data) || f.data > hoje()) return erro('A data do pagamento não pode ser no futuro.');
    if (f.parcelada && f.escopo !== 'esta') return this.salvarParcelas(f, this.calc.parcelasDoPagamento(f), valor, erro);
    const falta = this.calc.faltaNaCaixa(f.origem, f.total, f.alvos);
    if (falta) return erro(falta);
    this.avisa('Marcado como pago', { itens: this.calc.marcar(f.alvos, { data: f.data, origem: f.origem, nota: f.origem === 'outros' ? f.nota.trim() : '', em: Date.now() }) }, true);
  },
  salvarParcelas(f, p, valor, erro) {
    const { i } = p, em = Date.now(), pago = p.adiante.length ? valor : p.valor(p.ks), adiantado = cent(pago - p.valor(p.noMes)), marca = { data: f.data, origem: f.origem, nota: f.origem === 'outros' ? f.nota.trim() : '', em };
    if (!p.ks.length) return erro('Toque nas parcelas que foram pagas.');
    if (f.data < i.data) return erro('A data do pagamento não pode ser antes da compra.');
    if (!pago) return erro('Informe quanto você pagou por elas.');
    if (p.adiante.length && adiantado <= 0) return erro('O total precisa passar de ' + dinheiro.formato.format(p.valor(p.noMes)) + ', que é o valor das parcelas já cobradas.');
    const falta = this.calc.faltaNaCaixa(f.origem, pago);
    if (falta) return erro(falta);
    const pagos = { ...i.pagos, ...Object.fromEntries(p.noMes.map((k) => [String(p.ini + k), marca])), ...(p.adiante.length ? { ['a' + em]: marca } : {}) }, pagas = { ...i.pagas, ...this.calc.dividirValor(i, p.adiante, adiantado, { data: f.data, naFatura: false, em }) };
    this.avisa(p.ks.length === p.abertas.length ? 'Compra quitada' : plural(p.ks.length, 'parcela marcada como paga', 'parcelas marcadas como pagas'), { itens: this.state.itens.map((x) => (x === i ? { ...i, pagos, pagas } : x)) }, true);
  },
  /* "Ainda não paguei" em parcelas adiantadas devolve cada uma ao mês dela. As que só vão sair na fatura continuam antecipadas, em aberto. */
  desmarcar(alvos) {
    const { id, chave } = alvos[0], i = this.state.itens.find((x) => x.id === id), devolve = alvos.length === 1 && chave[0] === 'a' && Object.values(i.pagas || {}).some((p) => 'a' + p.em === chave && !p.naFatura);
    if (!devolve) return this.avisa('Voltou para contas a pagar', { itens: this.calc.marcar(alvos, { aberta: true }) }, true);
    const { [chave]: _, ...pagos } = i.pagos || {};
    this.avisa('Parcelas de volta aos meses delas', { itens: this.state.itens.map((x) => (x === i ? { ...i, pagos, pagas: Object.fromEntries(Object.entries(i.pagas).filter(([, p]) => 'a' + p.em !== chave)) } : x)) }, true);
  },
  excluirRetirada(caixa, id) {
    this.avisa('Retirada excluída', { caixas: this.state.caixas.map((c) => (c.id === caixa ? { ...c, retiradas: c.retiradas.filter((x) => x.id !== id) } : c)) }, true);
  },
  salvarRetirada(f, valor, erro) {
    const s = this.state, c = s.caixas.find((x) => x.id === f.cx), tem = cent(this.calc.totalCaixa(c, Infinity));
    if (!valor) return erro('Informe quanto vai retirar.');
    if (valor > tem) return erro('A caixinha tem só ' + dinheiro.formato.format(tem) + '.');
    if (!DATA.test(f.data) || f.data > hoje()) return erro('A data da retirada não pode ser no futuro.');
    const nova = { id: novoId('r'), data: f.data, valor, destino: f.destino, nota: f.destino === 'outros' ? f.nota.trim() : '', em: Date.now() };
    this.avisa(f.destino === 'conta' ? 'Voltou para o saldo em conta' : 'Retirada registrada', { caixas: s.caixas.map((x) => (x === c ? { ...c, retiradas: [...(c.retiradas || []), nova] } : x)) }, true);
  },
  mudarSim(x, aviso, volta) { const sim = { ...this.state.sim, ...x }; if (aviso) this.avisa(aviso, { sim }, volta); else this.setState({ sim }); },
  salvarSimulacao(f, valor, erro) {
    const s = this.state, parcelas = f.repete === 'parc' ? parseInt(f.parc, 10) : 1;
    if (!valor) return erro('Informe um valor maior que zero.');
    if (!DATA.test(f.data) || (f.data < hoje() && f.repete === 'uma')) return erro('Escolha uma data de hoje em diante.');
    if (f.repete === 'parc' && !(parcelas >= 2 && parcelas <= 120)) return erro('Informe em quantas vezes, de 2 a 120.');
    const h = { id: f.id || novoId('s'), tipo: 'lanc', kind: f.kind, nome: f.nome.trim(), valor, data: f.data, repete: f.repete, parcelas, on: true };
    this.mudarSim({ lista: f.id ? s.sim.lista.map((x) => (x.id === f.id ? h : x)) : [...s.sim.lista, h] }, f.id ? 'Simulação atualizada' : 'Entrou na simulação');
  },
  escolherMoeda(para) {
    const de = this.state.moeda;
    if (para === de) return;
    if (!this.state.config.converter) return this.avisa('Moeda trocada para ' + nomeMoeda(para).toLowerCase(), { moeda: para }, true);
    this.abrir({ k: 'moeda', para, cotacao: '', inversa: true, estado: 'buscando' });
    buscarCotacao(de, para).then(({ taxa, data }) => ({ cotacao: NUM6.format(taxa < 1 ? 1 / taxa : taxa), inversa: taxa < 1, estado: 'ok', data }), () => ({ estado: 'erro' }))
      .then((r) => { const f = this.state.f; if (f && f.k === 'moeda' && f.para === para && f.estado === 'buscando') this.muda(r); });
  },
  taxa(f) { const c = lerCotacao(f.cotacao); return c && f.inversa ? 1 / c : c; },
  trocarMoeda(f, _, erro) {
    const s = this.state, taxa = this.taxa(f);
    if (!taxa) return erro(f.estado === 'buscando' ? 'Aguarde a cotação ou digite um valor.' : 'Digite a cotação para converter.');
    const antes = soDados(s);
    usarMoeda(f.para, s.config.ocultar);
    const novo = (v) => Math.max(cent(v * taxa), 1 / dinheiro.unidade);
    this.avisa('Valores convertidos para ' + nomeMoeda(f.para).toLowerCase(), {
      moeda: f.para, volta: antes, sim: { ...s.sim, lista: s.sim.lista.map((h) => ({ ...h, valor: novo(h.valor) })) }, saldo: s.saldo && { ...s.saldo, valor: cent(s.saldo.valor * taxa) }, itens: s.itens.map((i) => ({ ...i, valor: novo(i.valor), pagas: Object.fromEntries(Object.entries(i.pagas || {}).map(([k, p]) => [k, { ...p, valor: cent(p.valor * taxa) }])) })),
      caixas: s.caixas.map((c) => ({ ...c, valor: novo(c.valor), ajustes: c.ajustes.map((a) => ({ ...a, valor: novo(a.valor) })), retiradas: (c.retiradas || []).map((x) => ({ ...x, valor: novo(x.valor) })) }))
    }, true);
  },
  baixar() {
    baixarArquivo('pocketful-backup-' + hoje() + '.json', 'application/json', escreverBackup(this.state));
    this.avisa('Backup baixado', { config: { ...this.state.config, ultimoBackup: hoje(), adiado: '' } });
  },
  async restaurar(e) {
    const campo = e.target, arq = campo.files && campo.files[0];
    if (!arq) return;
    try {
      const { dados, config } = lerBackup(await arq.text()), c = this.state.config;
      this.avisa('Backup restaurado', { ...dados, config: config ? { ...config, ultimoBackup: c.ultimoBackup, desde: c.desde || hoje(), adiado: '' } : c }, true);
    } catch (x) { this.avisa('Este arquivo não é um backup válido. Nada foi alterado.'); }
    campo.value = '';
  },
  exportar() {
    const linhas = linhasDaPlanilha(this.calc);
    baixarArquivo('pocketful-' + hoje() + '.csv', 'text/csv', escreverCsv(linhas));
    this.avisa('Planilha baixada com ' + plural(linhas.length - 1, 'lançamento', 'lançamentos'));
  },
  apagarTudo() { this.avisa('Tudo foi apagado', { ...vazio(), moeda: this.state.moeda, config: { ...this.state.config, ultimoBackup: '', desde: '', adiado: '' } }, true); },
  async copiarSuporte() {
    const s = this.state, t = ['Pocketful ' + VERSAO, 'Navegador: ' + navigator.userAgent, 'Tela: ' + innerWidth + ' x ' + innerHeight, 'Tema ' + s.config.tema + ', navegação ' + s.config.nav + ', moeda ' + s.moeda, 'Registros: ' + s.itens.length + ' lançamentos, ' + s.cartoes.length + ' cartões, ' + s.caixas.length + ' caixinhas'].join('\n');
    try { await navigator.clipboard.writeText(t); this.avisa('Informações copiadas'); } catch (e) { this.avisa('O navegador não deixou copiar.'); }
  }
});

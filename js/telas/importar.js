'use strict';
/* Importar extrato, em três passos: arquivo, colunas e revisão. Nada é gravado antes do último botão.
   O que foi lido fica só na memória, em state.imp, e some ao recarregar a página. */
Object.assign(App.prototype, {
  async escolherExtrato(e) {
    const campo = e.target, arq = campo.files && campo.files[0];
    if (!arq) return;
    try {
      if (arq.size > 8e6) throw new ErroDeExtrato('O arquivo passa de 8 MB. Exporte um período menor.');
      const x = analisarExtrato(await lerTextoDoArquivo(arq)), positivos = parteDePositivos(x, x.mapa), bancos = this.cartoesAtivos(), tipo = positivos > 0.8 ? 'cartao' : 'conta';
      this.setState({ imp: { etapa: 'colunas', arquivo: arq.name, x, mapa: x.mapa, mesPrimeiro: x.mesPrimeiro, positivos, tipo, positivoSai: tipo === 'cartao', banco: bancos.length === 1 ? bancos[0].id : '' } });
      scrollTo(0, 0);
    } catch (erro) {
      if (!(erro instanceof ErroDeExtrato)) { this.setState({ imp: { erro: 'O app falhou ao ler este arquivo. Se puder, avise em Configurações, Sobre, sem enviar o extrato.' } }); throw erro; }
      this.setState({ imp: { erro: erro.message } });
    }
    campo.value = '';
  },
  mudaImp(x) { this.setState({ imp: { ...this.state.imp, erro: '', ...x } }); },
  telaImportar() {
    const imp = this.state.imp || {}, volta = { voltar: this.ir('lancamentos'), voltarNome: 'Lançamentos', erroImp: imp.etapa === 'colunas' ? '' : imp.erro || '', erroColunas: imp.etapa === 'colunas' ? imp.erro || '' : '', escolherExtrato: (e) => this.escolherExtrato(e) }, passo = (n) => ({ passos: [['Arquivo', 1], ['Colunas', 2], ['Revisão', 3]].map(([nome, k]) => ({ nome, n: k, classe: k < n ? 'feito' : '', atual: k === n ? 'step' : undefined })) });
    if (imp.etapa === 'colunas') return { ...volta, ...passo(2), ...this.colunasDoExtrato(imp) };
    if (imp.etapa === 'revisao') return { ...volta, ...passo(3), ...this.revisaoDoExtrato(imp) };
    return { ...volta, ...passo(1), noArquivo: true, titulo: 'Importar extrato', texto: 'Traga os gastos e as receitas do banco, sem digitar um por um.' };
  },

  /* ---------- Colunas ---------- */
  colunasDoExtrato(imp) {
    const { x, mapa } = imp, dois = mapa.valor === null, bancos = this.cartoesAtivos(), noCartao = imp.tipo === 'cartao', { linhas, ruins } = linhasDoExtrato(x, imp);
    const coluna = (id, rotulo, extra = []) => this.lista('imp-' + id, { rotulo, valor: mapa[id] === null ? '' : String(mapa[id]), aviso: 'Escolha a coluna', escolher: (k) => this.mudaImp({ mapa: { ...mapa, [id]: k === '' ? null : +k } }), opcoes: [...extra, ...x.cols.filter((c) => !c.vazia || c.k === mapa[id]).map((c) => ({ id: String(c.k), nome: c.nome, detalhe: c.exemplo.slice(0, 28) || 'vazia' }))] });
    const lado = (valor) => { const primeiro = x.cols.find((c) => c.valor > 0.5 && c.k !== mapa.data); this.mudaImp({ mapa: { ...mapa, ...(valor === 'uma' ? { valor: mapa.entrada ?? (primeiro && primeiro.k) ?? mapa.saida, entrada: null, saida: null } : { valor: null, entrada: mapa.valor, saida: mapa.valor }) } }); };
    return {
      nasColunas: true, titulo: 'Confira como o arquivo foi lido', texto: imp.arquivo + ', com ' + plural(x.dados.length, 'linha', 'linhas') + '.',
      deOnde: [['conta', 'Conta'], ['cartao', 'Cartão de crédito']].map(([id, nome]) => ({ nome, on: imp.tipo === id, pick: () => this.mudaImp({ tipo: id, positivoSai: id === 'cartao' && imp.positivos >= 0.5 }) })),
      temBancos: bancos.length > 0, rotBanco: noCartao ? 'Qual cartão' : 'Qual banco', listaImpBanco: this.lista('imp-banco', { rotulo: noCartao ? 'Qual cartão' : 'Qual banco', valor: imp.banco, aviso: 'Escolha', escolher: (banco) => this.mudaImp({ banco }), opcoes: bancos.map((c) => ({ id: c.id, nome: c.nome, arte: c.img ? 'center / cover url("' + c.img + '")' : c.cor })) }),
      listaImpData: coluna('data', 'Coluna da data'), listaImpDesc: coluna('desc', 'Coluna da descrição'), listaImpValor: dois ? {} : coluna('valor', 'Coluna do valor'), listaImpEntrada: dois ? coluna('entrada', 'Coluna do que entrou', [{ id: '', nome: 'Nenhuma' }]) : {}, listaImpSaida: dois ? coluna('saida', 'Coluna do que saiu', [{ id: '', nome: 'Nenhuma' }]) : {}, umaColuna: !dois, duasColunas: dois,
      ladosImp: [['uma', 'Uma coluna'], ['duas', 'Entrada e saída']].map(([id, nome]) => ({ nome, on: (id === 'duas') === dois, pick: () => ((id === 'duas') === dois ? null : lado(id)) })),
      pedeSinal: !dois && mapa.tipo === null, sinais: [[false, 'Entrou'], [true, 'Saiu']].map(([v, nome]) => ({ nome, on: imp.positivoSai === v, pick: () => this.mudaImp({ positivoSai: v }) })),
      pedeOrdem: x.duvida, ordens: [[false, 'Dia primeiro'], [true, 'Mês primeiro']].map(([v, nome]) => ({ nome, on: imp.mesPrimeiro === v, pick: () => this.mudaImp({ mesPrimeiro: v }) })),
      amostra: linhas.slice(0, 6).map((l) => ({ dia: diaMes(l.data) + ' de ' + l.data.slice(0, 4), nome: nomeDoExtrato(l.bruto), valor: (l.valor > 0 ? '+ ' : '\u2212 ') + real(Math.abs(l.valor)), classe: l.valor > 0 ? 'entra' : '' })), temAmostra: linhas.length > 0, semAmostra: !linhas.length,
      amostraTexto: linhas.length ? 'Entram ' + real(soma(linhas.filter((l) => l.valor > 0), (l) => l.valor)) + ' e saem ' + real(-soma(linhas.filter((l) => l.valor < 0), (l) => l.valor)) + '.' + (ruins.length ? ' ' + plural(ruins.length, 'linha não foi lida', 'linhas não foram lidas') + ' e ' + (ruins.length > 1 ? 'aparecem' : 'aparece') + ' na revisão.' : '') : '',
      continuarImp: () => this.revisarExtrato()
    };
  },
  revisarExtrato() {
    const { imp } = this.state, { linhas, ruins, saldos } = linhasDoExtrato(imp.x, imp);
    if (imp.mapa.desc === null) return this.mudaImp({ erro: 'Escolha a coluna da descrição.' });
    if (this.cartoesAtivos().length && !imp.banco) return this.mudaImp({ erro: imp.tipo === 'cartao' ? 'Escolha de qual cartão é a fatura.' : 'Escolha de qual banco é o extrato.' });
    if (imp.tipo === 'cartao' && !imp.banco) return this.mudaImp({ erro: 'Cadastre o cartão em Movimentos, Cartões, antes de importar a fatura.' });
    if (!linhas.length) return this.mudaImp({ erro: 'Com essas colunas, nenhuma linha pôde ser lida.' });
    const prontas = this.calc.casarExtrato(linhas.sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : a.n - b.n)), imp).map((l) => { const nome = nomeDoExtrato(l.bruto); return { ...l, nome, ...this.calc.categoriaDoExtrato({ ...l, nome }) }; });
    this.mudaImp({ etapa: 'revisao', linhas: prontas, ruins, saldos, vistas: {} });
    scrollTo(0, 0);
  },

  /* ---------- Revisão ---------- */
  revisaoDoExtrato(imp) {
    const { linhas, ruins } = imp, vao = linhas.filter((l) => l.acao !== 'fora'), novas = vao.filter((l) => l.acao === 'novo'), quitas = vao.filter((l) => l.acao === 'quita'), noCartao = imp.tipo === 'cartao', datas = linhas.map((l) => l.data), PASSO = 40, sai = soma(novas.filter((l) => l.valor < 0), (l) => -l.valor), entra = soma(novas.filter((l) => l.valor > 0), (l) => l.valor);
    const muda = (quais, f) => this.mudaImp({ linhas: linhas.map((l) => (quais(l) ? { ...l, ...f(l) } : l)) }), pode = (l) => !(noCartao && l.kind === 'renda'), liga = (l) => ({ acao: l.acao !== 'fora' ? 'fora' : l.alvo ? 'quita' : 'novo' });
    const linha = (l) => ({
      nome: l.nome, on: l.acao !== 'fora', pode: pode(l), trava: !pode(l), alternar: () => muda((x) => x === l, liga), altMarcar: 'Importar ' + l.nome + ', ' + real(Math.abs(l.valor)), abrir: () => this.abrir({ k: 'linhaImp', n: l.n, nome: l.nome, cat: l.cat, novaCat: '', acao: l.acao }), classe: l.acao === 'fora' ? 'fora' : '',
      texto: diaMes(l.data) + (l.motivo ? '. ' + l.motivo + (l.previsto ? ', que estava em ' + real(l.previsto) : '') : ''), valor: (l.valor > 0 ? '+ ' : '\u2212 ') + real(Math.abs(l.valor)), valorClasse: l.valor > 0 ? 'entra' : '', temCat: l.acao === 'novo', cat: l.cat, catIc: this.icone(l.cat, l.kind), duvida: l.acao === 'novo' && !l.certa
    });
    const grupo = (id, nome, nota) => {
      const l = linhas.filter((x) => x.grupo === id), mostra = l.slice(0, (imp.vistas[id] || 1) * PASSO), livres = l.filter(pode), todas = livres.length > 0 && livres.every((x) => x.acao !== 'fora');
      return { nome, nota, conta: plural(l.length, 'linha', 'linhas'), linhas: mostra.map(linha), vazio: !l.length, todas: livres.length > 1 ? () => muda((x) => x.grupo === id && pode(x) && (x.acao !== 'fora') === todas, liga) : null, todasNome: todas ? 'Desmarcar todas' : 'Marcar todas', mais: l.length > mostra.length ? () => this.mudaImp({ vistas: { ...imp.vistas, [id]: (imp.vistas[id] || 1) + 1 } }) : null, maisNome: 'Mostrar mais ' + Math.min(PASSO, l.length - mostra.length) };
    };
    const semCerteza = novas.filter((l) => !l.certa).length, periodo = datas.length ? diaMes(datas[datas.length - 1]) + ' a ' + diaMes(datas[0]) + ' de ' + datas[0].slice(0, 4) : '';
    return {
      naRevisao: true, titulo: vao.length ? plural(vao.length, 'linha para importar', 'linhas para importar') : 'Nada marcado para importar', texto: 'De ' + periodo + '. Nada foi salvo ainda.',
      faixa: [{ nome: 'Novos', valor: String(novas.length) }, { nome: 'Já esperados', valor: String(quitas.length) }, { nome: 'Saem', valor: real(sai) }, { nome: noCartao ? 'De fora' : 'Entram', valor: noCartao ? String(linhas.length - vao.length) : real(entra) }],
      importarNome: vao.length ? 'Importar ' + plural(vao.length, 'linha', 'linhas') : 'Nada para importar', semNada: !vao.length, confirmarImp: () => this.confirmarImportacao(), voltarColunas: () => this.mudaImp({ etapa: 'colunas' }),
      gruposImp: [
        grupo('espera', 'Contas que o app já esperava', 'Elas são marcadas como pagas ou recebidas, com o valor e o dia do extrato. Nada é criado de novo.'),
        grupo('novo', 'Novos', semCerteza ? plural(semCerteza, 'linha não deu pista', 'linhas não deram pista') + ' da categoria. Procure por "conferir" e toque para escolher.' : 'Toque em uma linha para mudar o nome ou a categoria.'),
        grupo('repetido', 'Talvez já estejam no app', 'Têm o mesmo valor e um dia parecido com algo que você já lançou. Marque só o que for outro gasto.'),
        grupo('ignorado', 'Não parecem gasto nem renda', 'Ficam de fora para não contar o mesmo dinheiro duas vezes.')
      ].filter((g) => !g.vazio),
      temRuins: ruins.length > 0, ruinsImp: ruins.slice(0, 30).map((r) => ({ texto: 'Linha ' + r.n + ': ' + r.motivo, conteudo: r.texto.slice(0, 160) })), ruinsNome: plural(ruins.length, 'linha não foi lida', 'linhas não foram lidas'), saldosNota: imp.saldos ? plural(imp.saldos, 'linha de saldo foi pulada', 'linhas de saldo foram puladas') + ', porque não é movimento.' : ''
    };
  },
  formLinhaDoExtrato(f) {
    if (f.k !== 'linhaImp') return {};
    const { imp } = this.state, l = imp.linhas.find((x) => x.n === f.n), iguais = imp.linhas.filter((x) => x !== l && x.kind === l.kind && semAcento(x.nome) === semAcento(l.nome)).length, noCartao = imp.tipo === 'cartao' && l.kind === 'renda';
    const op = [...(l.alvo ? [['quita', l.motivo, 'Usa ' + real(Math.abs(l.valor)) + ' e o dia ' + diaMes(l.data)]] : []), ...(noCartao ? [] : [['novo', l.kind === 'renda' ? 'Adicionar como renda' : 'Adicionar como despesa', 'Entra em ' + diaMes(l.data)]]), ['fora', 'Não importar', l.acao === 'fora' && l.motivo ? l.motivo : 'Esta linha é deixada de lado']];
    return { eLinhaImp: true, linhaBruta: l.bruto, linhaValor: (l.valor > 0 ? '+ ' : '\u2212 ') + real(Math.abs(l.valor)), opLinha: op.map(([id, nome, dica]) => ({ nome, dica, on: f.acao === id, pick: () => this.muda({ acao: id }) })), linhaNova: f.acao === 'novo', catNova: f.acao === 'novo' && f.cat === '__nova', listaCat: this.listaDeCategorias({ ...f, k: l.kind }), linhaIguais: f.acao === 'novo' && iguais ? 'A categoria vale também para ' + (iguais > 1 ? 'as outras ' + iguais + ' linhas' : 'a outra linha') + ' com este nome.' : '' };
  },
  salvarLinhaDoExtrato(f, _, erro) {
    const { imp } = this.state, l = imp.linhas.find((x) => x.n === f.n), cat = f.cat === '__nova' ? f.novaCat.trim() : f.cat, nome = f.nome.trim(), chave = semAcento(l.nome);
    if (f.acao === 'novo' && !cat) return erro('Dê um nome para a nova categoria.');
    const cats = f.acao !== 'novo' || this.categorias(l.kind).includes(cat) ? this.state.cats : [...this.state.cats, { kind: l.kind, nome: cat, ic: 'etiqueta' }];
    this.setState({ f: null, erro: '', cats, imp: { ...imp, linhas: imp.linhas.map((x) => (x === l ? { ...x, acao: f.acao, nome, ...(f.acao === 'novo' ? { cat, certa: true } : {}) } : f.acao === 'novo' && x.kind === l.kind && semAcento(x.nome) === chave ? { ...x, cat, certa: true } : x)) } });
  },
  confirmarImportacao() {
    const { imp } = this.state, vao = imp.linhas.filter((l) => l.acao !== 'fora'), lote = Date.now();
    if (!vao.length) return;
    this.avisa(plural(vao.length, 'linha importada', 'linhas importadas'), { ...this.calc.montarImportacao(vao, imp, lote), imp: null, sub: '', mes: mk(vao[0].data), filtro: 'tudo', cat: '', busca: '' }, true);
    scrollTo(0, 0);
  },
  desfazerImportacao({ lote, n }) { this.avisa(plural(n, 'lançamento importado saiu', 'lançamentos importados saíram'), this.calc.semLote(lote), true); }
});

MODELOS.importar = `
<sc-if value="{{ em.telaImportar }}">
<ol class="passos-imp"><sc-for list="{{ passos }}" as="p"><li class="{{ p.classe }}" aria-current="{{ p.atual }}"><i>{{ p.n }}</i>{{ p.nome }}</li></sc-for></ol>
<sc-if value="{{ erroImp }}"><p class="erro-imp" role="alert">{{ erroImp }}</p></sc-if>
<sc-if value="{{ noArquivo }}"><section class="folha bloco imp-arquivo">
<label class="solta"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.500 8.500 12 4l4.500 4.500M5 14.500v5h14v-5"></path></svg><b>Escolher arquivo CSV</b><span>Extrato da conta ou fatura do cartão</span><input type="file" accept=".csv,.txt,text/csv,text/plain" aria-label="Arquivo do extrato" onChange="{{ escolherExtrato }}"></label>
<div><h2>Como conseguir o arquivo</h2><p class="nota">No site ou no app do banco, abra o extrato ou a fatura e procure por Exportar ou Compartilhar. Escolha CSV.</p><h2>O que acontece com ele</h2><p class="nota">O arquivo é lido aqui no navegador e não é enviado para lugar nenhum. Você revisa cada linha antes de salvar, e dá para desfazer a importação inteira depois.</p></div>
</section></sc-if>
<sc-if value="{{ nasColunas }}"><div class="imp-dois">
<section class="folha bloco imp-colunas imp-origem">
<div><span class="rotulo">Este arquivo é de</span><div class="segmento" role="group" aria-label="Este arquivo é de"><sc-for list="{{ deOnde }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></div>
<sc-if value="{{ temBancos }}"><div class="campo-lista"><span class="rotulo">{{ rotBanco }}</span>${modeloDaLista('listaImpBanco', 'flutua')}</div></sc-if>
</section>
<section class="folha bloco imp-colunas imp-ajuste"><div><h2>De onde vem cada coisa</h2><p class="nota">Só mude se o resultado estiver errado.</p></div>
<div class="campo-lista"><span class="rotulo">Data</span>${modeloDaLista('listaImpData', 'flutua')}</div>
<sc-if value="{{ pedeOrdem }}"><div><span class="rotulo">Na data, vem</span><div class="segmento" role="group" aria-label="Na data, vem"><sc-for list="{{ ordens }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></div></sc-if>
<div class="campo-lista"><span class="rotulo">Descrição</span>${modeloDaLista('listaImpDesc', 'flutua')}</div>
<div><span class="rotulo">O valor está em</span><div class="segmento" role="group" aria-label="O valor está em"><sc-for list="{{ ladosImp }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></div>
<sc-if value="{{ umaColuna }}"><div class="campo-lista"><span class="rotulo">Valor</span>${modeloDaLista('listaImpValor', 'flutua')}</div></sc-if>
<sc-if value="{{ duasColunas }}"><div class="campo-lista"><span class="rotulo">Entrou</span>${modeloDaLista('listaImpEntrada', 'flutua')}</div><div class="campo-lista"><span class="rotulo">Saiu</span>${modeloDaLista('listaImpSaida', 'flutua')}</div></sc-if>
<sc-if value="{{ pedeSinal }}"><div><span class="rotulo">Valor positivo é dinheiro que</span><div class="segmento" role="group" aria-label="Valor positivo é dinheiro que"><sc-for list="{{ sinais }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></div></sc-if>
</section>
<section class="folha bloco imp-amostra"><h2>Vai ficar assim</h2>
<sc-if value="{{ temAmostra }}"><ul class="do-mes amostra"><sc-for list="{{ amostra }}" as="l"><li><span><b>{{ l.nome }}</b><small>{{ l.dia }}</small></span><span class="num {{ l.classe }}">{{ l.valor }}</span></li></sc-for></ul><p class="nota">{{ amostraTexto }}</p></sc-if>
<sc-if value="{{ semAmostra }}"><p class="vazio">Com essas colunas, nenhuma linha pôde ser lida.</p></sc-if>
<sc-if value="{{ erroColunas }}"><p class="erro-imp" role="alert">{{ erroColunas }}</p></sc-if>
<div class="botoes"><button type="button" class="botao cheio" onClick="{{ continuarImp }}">Continuar para a revisão</button><label class="botao linha arquivo-botao">Trocar arquivo<input type="file" accept=".csv,.txt,text/csv,text/plain" aria-label="Outro arquivo" onChange="{{ escolherExtrato }}"></label></div></section>
</div></sc-if>
<sc-if value="{{ naRevisao }}">
<section class="escuro imp-resumo"><ul class="faixa"><sc-for list="{{ faixa }}" as="n"><li><span>{{ n.nome }}</span><b>{{ n.valor }}</b></li></sc-for></ul><div class="botoes"><button type="button" class="botao claro" disabled="{{ semNada }}" onClick="{{ confirmarImp }}">{{ importarNome }}</button><button type="button" class="botao sobre-escuro" onClick="{{ voltarColunas }}">Voltar às colunas</button></div></section>
<sc-for list="{{ gruposImp }}" as="g"><section class="folha bloco"><div class="titulo-acao"><h2>{{ g.nome }}</h2><span class="suave">{{ g.conta }}</span></div><p class="nota">{{ g.nota }}</p>
<ul class="linhas-imp"><sc-for list="{{ g.linhas }}" as="l"><li class="{{ l.classe }}"><sc-if value="{{ l.pode }}"><button type="button" class="marca-imp" role="checkbox" aria-checked="{{ l.on }}" aria-label="{{ l.altMarcar }}" onClick="{{ l.alternar }}"><i><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg></i></button></sc-if><sc-if value="{{ l.trava }}"><span></span></sc-if><button type="button" class="linha-imp" onClick="{{ l.abrir }}"><span class="linha-nome"><b>{{ l.nome }}</b><small>{{ l.texto }}</small></span><span class="linha-cat"><sc-if value="{{ l.temCat }}"><span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ l.catIc }}"></path></svg>{{ l.cat }}</span></sc-if><sc-if value="{{ l.duvida }}"><em>conferir</em></sc-if></span><span class="num {{ l.valorClasse }}">{{ l.valor }}</span></button></li></sc-for></ul>
<div class="botoes"><sc-if value="{{ g.mais }}"><button type="button" class="botao linha" onClick="{{ g.mais }}">{{ g.maisNome }}</button></sc-if><sc-if value="{{ g.todas }}"><button type="button" class="elo" onClick="{{ g.todas }}">{{ g.todasNome }}</button></sc-if></div></section></sc-for>
<sc-if value="{{ temRuins }}"><section class="folha bloco"><h2>{{ ruinsNome }}</h2><ul class="ruins-imp"><sc-for list="{{ ruinsImp }}" as="r"><li><b>{{ r.texto }}</b><small>{{ r.conteudo }}</small></li></sc-for></ul></section></sc-if>
<sc-if value="{{ saldosNota }}"><p class="nota">{{ saldosNota }}</p></sc-if>
<div class="botoes fim-imp"><button type="button" class="botao cheio" disabled="{{ semNada }}" onClick="{{ confirmarImp }}">{{ importarNome }}</button></div>
</sc-if>
</sc-if>
`;

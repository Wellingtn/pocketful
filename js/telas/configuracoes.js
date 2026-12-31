'use strict';
/* Configurações. */
Object.assign(App.prototype, {
  telaConfiguracoes() {
    const s = this.state, c = s.config, secao = SECOES.includes(s.sub) ? s.sub : 'geral';
    const nomes = { geral: 'Geral', aparencia: 'Aparência', categorias: 'Categorias', dados: 'Dados e backup', sobre: 'Sobre' };
    const escolher = (k, itens) => itens.map(([v, nome]) => ({ nome, v, ['e_' + v]: true, on: c[k] === v, pick: () => this.configurar({ [k]: v }) }));
    const chave = (k) => ({ on: c[k], pick: () => this.configurar({ [k]: !c[k] }) });
    const usos = {};
    s.itens.forEach((i) => { const k = i.kind + i.cat; usos[k] = (usos[k] || 0) + 1; });
    const grupo = (kind, nome) => ({
      nome, nova: () => this.abrir({ k: 'categoria', kind, antes: '', nome: '', ic: 'etiqueta' }),
      lista: s.cats.filter((x) => x.kind === kind).map((x) => ({ nome: x.nome, ic: ICONES[x.ic], uso: usos[kind + x.nome] ? plural(usos[kind + x.nome], 'lançamento', 'lançamentos') : 'Sem uso', editar: () => this.abrir({ k: 'categoria', kind, antes: x.nome, nome: x.nome, ic: x.ic }) }))
    });
    const tamanho = Math.max(1, Math.round((JSON.stringify(compactar(s)).length * 2) / 1024));
    return {
      sair: this.ir('painel'), indice: SECOES.map((id) => ({ nome: nomes[id], ic: ICONES[id === 'categorias' ? 'etiqueta' : id], atual: id === secao ? 'page' : undefined, ir: this.ir('configuracoes', id) })), secaoNome: nomes[secao], na: { [secao]: true },
      listaMoeda: this.lista('moeda', { rotulo: 'Moeda', valor: s.moeda, escolher: (id) => this.escolherMoeda(id), opcoes: MOEDAS.map(([id, nome]) => ({ id, nome, detalhe: id, sinal: simboloCurto(id) })) }),
      moedaExemplo: 'Os valores aparecem como ' + dinheiro.formato.format(1234.5) + '.',
      converter: chave('converter'), ocultar: chave('ocultar'), animar: chave('animar'),
      converterTexto: c.converter ? 'Ao trocar de moeda, os valores são convertidos pela cotação do dia.' : 'Ao trocar de moeda, só o símbolo muda. Os números ficam iguais.',
      listaInicio: this.lista('inicio', { rotulo: 'Tela inicial', valor: c.inicio, escolher: (inicio) => this.configurar({ inicio }), opcoes: [['painel', 'Painel'], ['lancamentos', 'Lançamentos'], ['contas', 'Contas'], ['cartoes', 'Cartões'], ['orcamento', 'Orçamento'], ['caixinhas', 'Caixinhas e metas']].map(([id, nome]) => ({ id, nome, ic: ICONES[id] || ICONES[{ orcamento: 'planejar' }[id]] || ICONES.relogio })) }),
      temas: escolher('tema', [['claro', 'Claro'], ['escuro', 'Escuro'], ['auto', 'Igual ao aparelho']]), navs: escolher('nav', [['dock', 'Dock embaixo'], ['lateral', 'Barra lateral']]), graficos: escolher('grafico', [['regua', 'Régua'], ['colunas', 'Colunas']]),
      textos: escolher('texto', [['normal', 'Normal'], ['grande', 'Grande']]), lembretes: escolher('lembrete', [['0', 'Nunca'], ['15', '15 dias'], ['30', '30 dias']]),
      gruposCat: [grupo('despesa', 'Despesas'), grupo('renda', 'Rendas')],
      backupTexto: c.ultimoBackup ? 'Último backup em ' + c.ultimoBackup.split('-').reverse().join('/') + '.' : 'Nenhum backup feito neste navegador.',
      baixar: this.baixar, restaurar: this.restaurar, exportar: this.exportar, copiarSuporte: this.copiarSuporte, apagar: () => this.abrir({ k: 'apagar' }),
      temAntigos: secao === 'dados' && !!ler(CHAVE_ANTIGA), baixarAntigos: () => this.baixarAntigos(), temIlegivel: secao === 'dados' && !!(ler(CHAVE + PROBLEMA) || ler(CHAVE_ANTIGA + PROBLEMA)), baixarIlegivel: () => this.baixarIlegivel(),
      temSeparados: s.separados.length > 0, separadosTexto: s.separados.length ? 'O app não conseguiu ler ' + plural(s.separados.length, 'registro', 'registros') + ' e deixou de lado, sem apagar: ' + s.separados.slice(0, 3).map((x) => ((x.registro && x.registro.nome) || x.tipo) + ' (' + x.motivo + ')').join(', ') + (s.separados.length > 3 ? ' e outros' : '') + '.' : '', baixarSeparados: () => this.baixarSeparados(), descartarSeparados: () => this.descartarSeparados(),
      usoTexto: plural(s.itens.length, 'lançamento', 'lançamentos') + ', ' + plural(this.cartoesAtivos().length, 'cartão', 'cartões') + ' e ' + plural(this.caixasAtivas().length, 'caixinha', 'caixinhas') + ', ocupando ' + NUM.format(tamanho) + ' KB.',
      versao: 'Versão ' + VERSAO, versaoData: DATA_VERSAO, linkProblema: REPOSITORIO + '/issues/new', linkCodigo: REPOSITORIO,
      novidades: ['Patrimônio: a conta e as caixinhas, menos o cartão, mês a mês', 'Comparar um mês com qualquer outro, e um ano com o anterior', 'Calendário em Contas, com o que já aconteceu e o que ainda vai acontecer', 'Uma tela para cada conta fixa, com os próximos lançamentos e o histórico', 'Orçamento por categoria, com aviso ao chegar perto do limite', 'Metas nas caixinhas, com o mês em que você chega lá', 'Telas em quatro áreas: Painel, Movimentos, Planejar e Análises', 'Painel novo, com o que já foi pago separado do que falta', 'Tela de contas a pagar e a receber', 'Fixas e parcelas em um só lugar', 'Análise do mês e da evolução', 'Busca em todos os meses']
    };
  }
});

MODELOS.configuracoes = `
<sc-if value="{{ em.telaConfiguracoes }}">
<div class="oficina">
<aside class="indice">
<button type="button" class="voltar" onClick="{{ sair }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 6 8.500 12l6 6"></path></svg>Voltar ao painel</button>
<h1>Configurações</h1>
<nav aria-label="Seções"><sc-for list="{{ indice }}" as="a"><button type="button" aria-current="{{ a.atual }}" onClick="{{ a.ir }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ a.ic }}"></path></svg>{{ a.nome }}</button></sc-for></nav>
</aside>
<div class="bancada">
<h2 class="bancada-titulo">{{ secaoNome }}</h2>

<sc-if value="{{ na.geral }}">
<section class="folha">
<div class="ajuste "><div><h3>Moeda</h3><p class="nota">{{ moedaExemplo }}</p></div><div class="lista flutua direita {{ listaMoeda.classe }}" data-lista="{{ listaMoeda.id }}" onKeyDown="{{ listaMoeda.tecla }}"><sc-if value="{{ listaMoeda.campo }}"><button type="button" class="campo lista-campo" aria-haspopup="listbox" aria-expanded="{{ listaMoeda.aberta }}" aria-label="{{ listaMoeda.alt }}" onClick="{{ listaMoeda.alternar }}"><sc-if value="{{ listaMoeda.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ listaMoeda.ic }}"></path></svg></sc-if><sc-if value="{{ listaMoeda.sinal }}"><span class="sinal">{{ listaMoeda.sinal }}</span></sc-if><sc-if value="{{ listaMoeda.arte }}"><span class="mini" aria-hidden="true" style="background: {{ listaMoeda.arte }}"></span></sc-if><span class="lista-nome">{{ listaMoeda.nome }}</span><svg class="ic lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9.500 5 5 5-5"></path></svg></button></sc-if><sc-if value="{{ listaMoeda.aberta }}"><div class="lista-painel"><sc-if value="{{ listaMoeda.temBusca }}"><label class="com-ic lista-busca"><span class="sr">Buscar na lista</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500"></path></svg><input class="campo" type="search" placeholder="Buscar" value="{{ listaMoeda.q }}" onChange="{{ listaMoeda.mudarQ }}"></label></sc-if><div class="lista-opcoes" role="listbox" aria-label="{{ listaMoeda.rotulo }}"><sc-for list="{{ listaMoeda.itens }}" as="op"><sc-if value="{{ op.titulo }}"><div class="lista-grupo" role="presentation">{{ op.titulo }}</div></sc-if><button type="button" class="opcao {{ op.classe }}" role="option" aria-selected="{{ op.on }}" onClick="{{ op.pick }}"><span class="selo"><sc-if value="{{ op.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ op.ic }}"></path></svg></sc-if><sc-if value="{{ op.sinal }}"><span class="sinal">{{ op.sinal }}</span></sc-if><sc-if value="{{ op.arte }}"><span class="mini" aria-hidden="true" style="background: {{ op.arte }}"></span></sc-if></span><span class="opcao-nome">{{ op.nome }}</span><sc-if value="{{ op.detalhe }}"><small>{{ op.detalhe }}</small></sc-if><sc-if value="{{ op.on }}"><svg class="ic certo" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg></sc-if></button></sc-for></div><sc-if value="{{ listaMoeda.vazio }}"><p class="nota lista-vazia" role="status">Nada com esse nome.</p></sc-if></div></sc-if></div></div>
<div class="ajuste "><div><h3>Converter automaticamente</h3><p class="nota">{{ converterTexto }}</p></div><button type="button" class="chave" role="switch" aria-checked="{{ converter.on }}" aria-label="Converter automaticamente" onClick="{{ converter.pick }}"><i></i></button></div>
</section>
<section class="folha">
<div class="ajuste "><div><h3>Tela inicial</h3><p class="nota">A primeira tela que aparece ao abrir o app.</p></div><div class="lista flutua direita {{ listaInicio.classe }}" data-lista="{{ listaInicio.id }}" onKeyDown="{{ listaInicio.tecla }}"><sc-if value="{{ listaInicio.campo }}"><button type="button" class="campo lista-campo" aria-haspopup="listbox" aria-expanded="{{ listaInicio.aberta }}" aria-label="{{ listaInicio.alt }}" onClick="{{ listaInicio.alternar }}"><sc-if value="{{ listaInicio.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ listaInicio.ic }}"></path></svg></sc-if><sc-if value="{{ listaInicio.sinal }}"><span class="sinal">{{ listaInicio.sinal }}</span></sc-if><sc-if value="{{ listaInicio.arte }}"><span class="mini" aria-hidden="true" style="background: {{ listaInicio.arte }}"></span></sc-if><span class="lista-nome">{{ listaInicio.nome }}</span><svg class="ic lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9.500 5 5 5-5"></path></svg></button></sc-if><sc-if value="{{ listaInicio.aberta }}"><div class="lista-painel"><sc-if value="{{ listaInicio.temBusca }}"><label class="com-ic lista-busca"><span class="sr">Buscar na lista</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500"></path></svg><input class="campo" type="search" placeholder="Buscar" value="{{ listaInicio.q }}" onChange="{{ listaInicio.mudarQ }}"></label></sc-if><div class="lista-opcoes" role="listbox" aria-label="{{ listaInicio.rotulo }}"><sc-for list="{{ listaInicio.itens }}" as="op"><sc-if value="{{ op.titulo }}"><div class="lista-grupo" role="presentation">{{ op.titulo }}</div></sc-if><button type="button" class="opcao {{ op.classe }}" role="option" aria-selected="{{ op.on }}" onClick="{{ op.pick }}"><span class="selo"><sc-if value="{{ op.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ op.ic }}"></path></svg></sc-if><sc-if value="{{ op.sinal }}"><span class="sinal">{{ op.sinal }}</span></sc-if><sc-if value="{{ op.arte }}"><span class="mini" aria-hidden="true" style="background: {{ op.arte }}"></span></sc-if></span><span class="opcao-nome">{{ op.nome }}</span><sc-if value="{{ op.detalhe }}"><small>{{ op.detalhe }}</small></sc-if><sc-if value="{{ op.on }}"><svg class="ic certo" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg></sc-if></button></sc-for></div><sc-if value="{{ listaInicio.vazio }}"><p class="nota lista-vazia" role="status">Nada com esse nome.</p></sc-if></div></sc-if></div></div>
<div class="ajuste "><div><h3>Ocultar valores</h3><p class="nota">Troca os números por pontos, para abrir o app perto de outras pessoas. O olho no menu faz o mesmo.</p></div><button type="button" class="chave" role="switch" aria-checked="{{ ocultar.on }}" aria-label="Ocultar valores" onClick="{{ ocultar.pick }}"><i></i></button></div>
</section>
</sc-if>

<sc-if value="{{ na.aparencia }}">
<section class="folha">
<div class="ajuste alto"><div><h3>Tema</h3><p class="nota">O modo escuro cansa menos a vista à noite.</p></div><div class="quadros" role="group" aria-label="Tema"><sc-for list="{{ temas }}" as="o"><button type="button" class="quadro" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}"><sc-if value="{{ o.e_claro }}"><svg viewBox="0 0 120 76" aria-hidden="true"><rect width="120" height="76" fill="#E4E2EB"></rect><rect x="10" y="9" width="100" height="28" rx="5" fill="#2B1553"></rect><rect x="16" y="24" width="52" height="6" rx="2" fill="#8F63E0"></rect><rect x="70" y="24" width="20" height="6" rx="2" fill="#D0A02E"></rect><rect x="10" y="42" width="48" height="26" rx="5" fill="#FFFFFF"></rect><rect x="62" y="42" width="48" height="26" rx="5" fill="#FFFFFF"></rect></svg></sc-if><sc-if value="{{ o.e_escuro }}"><svg viewBox="0 0 120 76" aria-hidden="true"><rect width="120" height="76" fill="#15111F"></rect><rect x="10" y="9" width="100" height="28" rx="5" fill="#3D2370"></rect><rect x="16" y="24" width="52" height="6" rx="2" fill="#A583EA"></rect><rect x="70" y="24" width="20" height="6" rx="2" fill="#D0A02E"></rect><rect x="10" y="42" width="48" height="26" rx="5" fill="#2B2539"></rect><rect x="62" y="42" width="48" height="26" rx="5" fill="#2B2539"></rect></svg></sc-if><sc-if value="{{ o.e_auto }}"><svg viewBox="0 0 120 76" aria-hidden="true"><rect width="120" height="76" fill="#E4E2EB"></rect><rect x="60" y="0" width="60" height="76" rx="0" fill="#15111F"></rect><rect x="10" y="9" width="100" height="28" rx="5" fill="#2B1553"></rect><rect x="16" y="24" width="52" height="6" rx="2" fill="#8F63E0"></rect><rect x="70" y="24" width="20" height="6" rx="2" fill="#D0A02E"></rect><rect x="10" y="42" width="46" height="26" rx="5" fill="#FFFFFF"></rect><rect x="64" y="42" width="46" height="26" rx="5" fill="#2B2539"></rect></svg></sc-if><span>{{ o.nome }}</span></button></sc-for></div></div>
<div class="ajuste alto"><div><h3>Menu</h3><p class="nota">No celular, o dock continua embaixo.</p></div><div class="quadros" role="group" aria-label="Menu"><sc-for list="{{ navs }}" as="o"><button type="button" class="quadro" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}"><sc-if value="{{ o.e_dock }}"><svg viewBox="0 0 120 76" aria-hidden="true"><rect width="120" height="76" fill="#E4E2EB"></rect><rect x="10" y="9" width="100" height="40" rx="5" fill="#FFFFFF"></rect><rect x="30" y="56" width="60" height="13" rx="6" fill="#2B1553"></rect><rect x="36.0" y="59" width="7" height="7" rx="2" fill="#8F63E0"></rect><rect x="46.4" y="59" width="7" height="7" rx="2" fill="#C4A9F5"></rect><rect x="56.8" y="59" width="7" height="7" rx="2" fill="#E0B44A"></rect><rect x="67.2" y="59" width="7" height="7" rx="2" fill="#EAE7F1"></rect><rect x="77.6" y="59" width="7" height="7" rx="2" fill="#8D87A0"></rect></svg></sc-if><sc-if value="{{ o.e_lateral }}"><svg viewBox="0 0 120 76" aria-hidden="true"><rect width="120" height="76" fill="#E4E2EB"></rect><rect x="0" y="0" width="34" height="76" rx="0" fill="#2B1553"></rect><rect x="7" y="12" width="20" height="7" rx="2" fill="#E0B44A"></rect><rect x="7" y="24" width="20" height="7" rx="2" fill="#8F63E0"></rect><rect x="7" y="36" width="20" height="7" rx="2" fill="#4B2F86"></rect><rect x="7" y="48" width="20" height="7" rx="2" fill="#4B2F86"></rect><rect x="42" y="9" width="68" height="58" rx="5" fill="#FFFFFF"></rect></svg></sc-if><span>{{ o.nome }}</span></button></sc-for></div></div>
<div class="ajuste alto"><div><h3>Gráfico do mês</h3><p class="nota">Também dá para trocar no próprio painel.</p></div><div class="quadros" role="group" aria-label="Gráfico do mês"><sc-for list="{{ graficos }}" as="o"><button type="button" class="quadro" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}"><sc-if value="{{ o.e_regua }}"><svg viewBox="0 0 120 76" aria-hidden="true"><rect width="120" height="76" fill="#2B1553"></rect><rect x="12" y="30" width="38" height="14" rx="2" fill="#8F63E0"></rect><rect x="51" y="30" width="16" height="14" rx="2" fill="#C4A9F5"></rect><rect x="68" y="30" width="28" height="14" rx="2" fill="#77728E"></rect><rect x="97" y="30" width="11" height="14" rx="2" fill="#D0A02E"></rect></svg></sc-if><sc-if value="{{ o.e_colunas }}"><svg viewBox="0 0 120 76" aria-hidden="true"><rect width="120" height="76" fill="#2B1553"></rect><rect x="18" y="28" width="12" height="34" rx="2" fill="#8F63E0"></rect><rect x="37" y="46" width="12" height="16" rx="2" fill="#C4A9F5"></rect><rect x="56" y="18" width="12" height="44" rx="2" fill="#77728E"></rect><rect x="75" y="50" width="12" height="12" rx="2" fill="#D0A02E"></rect><rect x="94" y="56" width="12" height="6" rx="2" fill="#8D7FB0"></rect></svg></sc-if><span>{{ o.nome }}</span></button></sc-for></div></div>
</section>
<section class="folha">
<div class="ajuste "><div><h3>Tamanho do texto</h3><p class="nota">Aumenta tudo na tela, não só as letras.</p></div><div class="segmento" role="group" aria-label="Tamanho do texto"><sc-for list="{{ textos }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></div>
<div class="ajuste "><div><h3>Animações</h3><p class="nota">Movimento das barras, janelas e botões, e a vinheta de abertura.</p></div><button type="button" class="chave" role="switch" aria-checked="{{ animar.on }}" aria-label="Animações" onClick="{{ animar.pick }}"><i></i></button></div>
</section>
</sc-if>

<sc-if value="{{ na.categorias }}">
<sc-for list="{{ gruposCat }}" as="g">
<section class="folha bloco">
<div class="entre" style="align-items: center"><h3 class="grupo-titulo">{{ g.nome }}</h3><button type="button" class="elo" onClick="{{ g.nova }}">Criar categoria</button></div>
<ul class="cats"><sc-for list="{{ g.lista }}" as="x"><li><button type="button" onClick="{{ x.editar }}"><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ x.ic }}"></path></svg></span><span><b>{{ x.nome }}</b><small>{{ x.uso }}</small></span></button></li></sc-for></ul>
</section>
</sc-for>
</sc-if>

<sc-if value="{{ na.dados }}">
<section class="folha">
<div class="ajuste "><div><h3>Baixar backup</h3><p class="nota">{{ backupTexto }} O arquivo guarda lançamentos, cartões, caixinhas e preferências.</p></div><button type="button" class="botao cheio" onClick="{{ baixar }}">Baixar backup</button></div>
<div class="ajuste "><div><h3>Restaurar backup</h3><p class="nota">Troca tudo o que está aqui pelo conteúdo do arquivo. Dá para desfazer logo depois.</p></div><label class="botao linha arquivo-botao">Escolher arquivo<input type="file" accept=".json,application/json" aria-label="Arquivo de backup" onChange="{{ restaurar }}"></label></div>
<div class="ajuste "><div><h3>Lembrar de fazer backup</h3><p class="nota">Mostra um aviso no painel quando passar do prazo.</p></div><div class="segmento" role="group" aria-label="Lembrar de fazer backup"><sc-for list="{{ lembretes }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></div>
</section>
<section class="folha">
<div class="ajuste "><div><h3>Exportar para planilha</h3><p class="nota">Um arquivo CSV com todas as cobranças até este mês. Abre no Excel e no Google Planilhas.</p></div><button type="button" class="botao linha" onClick="{{ exportar }}">Baixar planilha</button></div>
</section>
<sc-if value="{{ temSeparados }}"><section class="folha"><div class="ajuste "><div><h3>Registros com problema</h3><p class="nota">{{ separadosTexto }}</p></div><div class="ajuste-botoes"><button type="button" class="botao linha" onClick="{{ baixarSeparados }}">Baixar</button><button type="button" class="botao perigo contorno" onClick="{{ descartarSeparados }}">Descartar</button></div></div></section></sc-if>
<sc-if value="{{ temIlegivel }}"><section class="folha"><div class="ajuste "><div><h3>Dados que não abriram</h3><p class="nota">Uma cópia do que o app não conseguiu ler, como estava no navegador.</p></div><button type="button" class="botao linha" onClick="{{ baixarIlegivel }}">Baixar cópia</button></div></section></sc-if>
<sc-if value="{{ temAntigos }}"><section class="folha"><div class="ajuste "><div><h3>Dados da versão anterior</h3><p class="nota">Ficaram guardados quando o app passou para o formato novo. O que você fez depois não está neles.</p></div><button type="button" class="botao linha" onClick="{{ baixarAntigos }}">Baixar cópia</button></div></section></sc-if>
<section class="folha">
<div class="ajuste "><div><h3>Apagar tudo</h3><p class="nota">{{ usoTexto }}</p></div><button type="button" class="botao perigo contorno" onClick="{{ apagar }}">Apagar tudo</button></div>
</section>
</sc-if>

<sc-if value="{{ na.sobre }}">
<section class="folha ficha">
<span class="placa-logo"><span class="porquinho" aria-hidden="true"></span></span>
<div><h3>Pocketful</h3><p>{{ versao }}, de {{ versaoData }}</p><p class="nota">Um app pessoal para saber para onde vai o dinheiro do mês, sem conta e sem servidor.</p></div>
</section>
<section class="folha">
<div class="ajuste "><div><h3>Relatar um problema</h3><p class="nota">Abre um formulário no GitHub. É público, então não inclua seus valores.</p></div><a class="botao linha" href="{{ linkProblema }}" target="_blank" rel="noopener">Abrir suporte</a></div>
<div class="ajuste "><div><h3>Informações para o suporte</h3><p class="nota">Versão, navegador e quantidade de registros, sem nenhum valor.</p></div><button type="button" class="botao linha" onClick="{{ copiarSuporte }}">Copiar</button></div>
<div class="ajuste "><div><h3>Código do app</h3><p class="nota">Todo o código é aberto para consulta.</p></div><a class="botao linha" href="{{ linkCodigo }}" target="_blank" rel="noopener">Ver no GitHub</a></div>
</section>
<section class="folha bloco textos">
<h3>O que mudou nesta versão</h3>
<ul class="novidades"><sc-for list="{{ novidades }}" as="n"><li>{{ n }}</li></sc-for></ul>
<h3>Privacidade</h3>
<p>Seus lançamentos ficam só neste navegador. O app busca a fonte das letras no Google e, quando você troca de moeda com conversão, a cotação do dia. Nesse pedido vai apenas o código da moeda.</p>
<h3>Créditos</h3>
<p>Cotações por <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">ExchangeRate-API</a>. Letras na fonte Archivo, da Omnibus-Type.</p>
</section>
</sc-if>
</div>
</div>
</sc-if>
`;

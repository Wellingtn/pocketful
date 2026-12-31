'use strict';
/* O que está em volta das telas: topo, navegação e aviso. [[nome]] é trocado pelo modelo da tela. */
const MODELOS = {};
MODELOS.casca = `
<header class="barra" inert="{{ inerte }}">
<div class="topo largura">
<div class="marca"><span class="porquinho" aria-hidden="true"></span>Pocketful</div>
<div class="topo-acoes">
<button type="button" class="discreto" aria-label="{{ olhoNome }}" title="{{ olhoNome }}" onClick="{{ alternarOlho }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ olhoIc }}"></path></svg></button>
<button type="button" class="discreto" aria-label="Configurações" title="Configurações" onClick="{{ abrirConfiguracoes }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.200a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400ZM19.200 13.500l1.700 1.300-2 3.400-2-.800a7.400 7.400 0 0 1-2.500 1.500L14 21h-4l-.400-2.100a7.400 7.400 0 0 1-2.500-1.500l-2 .800-2-3.400 1.700-1.300a7.600 7.600 0 0 1 0-3L3.100 9.200l2-3.400 2 .800a7.400 7.400 0 0 1 2.500-1.500L10 3h4l.400 2.100a7.400 7.400 0 0 1 2.500 1.500l2-.800 2 3.400-1.700 1.300a7.600 7.600 0 0 1 0 3Z"></path></svg></button>
</div>
</div>
</header>
<main class="largura" inert="{{ inerte }}">
[[cabeca]]
[[inicio]]
[[painel]]
[[lancamentos]]
[[contas]]
[[fixas]]
[[orcamento]]
[[caixinhas]]
[[mes]]
[[evolucao]]
[[patrimonio]]
[[cartoes]]
[[simulacao]]
[[configuracoes]]
</main>
<sc-if value="{{ menuAberto }}"><button type="button" class="fundo-menu" aria-label="Fechar menu" tabindex="-1" onClick="{{ fecharMenu }}"></button></sc-if>
<div class="nav-area {{ navClasse }}" inert="{{ inerte }}">
<nav class="nav" aria-label="Telas">
<div class="nav-marca"><span class="porquinho" aria-hidden="true"></span>Pocketful</div>
<sc-for list="{{ dockA }}" as="a"><button type="button" class="item" aria-current="{{ a.atual }}" onClick="{{ a.ir }}"><span class="placa {{ a.placa }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ a.ic }}"></path></svg></span>{{ a.nome }}</button><sc-if value="{{ a.telas }}"><div class="subtelas"><sc-for list="{{ a.telas }}" as="t"><button type="button" aria-current="{{ t.atual }}" onClick="{{ t.ir }}">{{ t.nome }}</button></sc-for></div></sc-if></sc-for>
<div class="mais">
<button type="button" class="item" aria-label="Adicionar renda ou despesa" aria-expanded="{{ menuAberto }}" onClick="{{ alternarMenu }}"><span class="placa p-mais"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></span>Adicionar</button>
<sc-if value="{{ menuAberto }}">
<div class="rodas">
<button type="button" class="roda renda" onClick="{{ novaRenda }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.500v13M6.500 12l5.500 5.500 5.500-5.500"></path></svg>Nova renda</button>
<button type="button" class="roda despesa" onClick="{{ novaDespesa }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.500v-13M6.500 12 12 6.500l5.500 5.500"></path></svg>Nova despesa</button>
</div>
</sc-if>
</div>
<sc-for list="{{ dockB }}" as="a"><button type="button" class="item" aria-current="{{ a.atual }}" onClick="{{ a.ir }}"><span class="placa {{ a.placa }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ a.ic }}"></path></svg></span>{{ a.nome }}</button><sc-if value="{{ a.telas }}"><div class="subtelas"><sc-for list="{{ a.telas }}" as="t"><button type="button" aria-current="{{ t.atual }}" onClick="{{ t.ir }}">{{ t.nome }}</button></sc-for></div></sc-if></sc-for>
<div class="nav-pe">
<button type="button" aria-label="{{ olhoNome }}" title="{{ olhoNome }}" onClick="{{ alternarOlho }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ olhoIc }}"></path></svg></button>
<button type="button" aria-label="Configurações" title="Configurações" aria-current="{{ configAtual }}" onClick="{{ abrirConfiguracoes }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.200a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400ZM19.200 13.500l1.700 1.300-2 3.400-2-.800a7.400 7.400 0 0 1-2.500 1.500L14 21h-4l-.400-2.100a7.400 7.400 0 0 1-2.500-1.500l-2 .800-2-3.400 1.700-1.300a7.600 7.600 0 0 1 0-3L3.100 9.200l2-3.400 2 .800a7.400 7.400 0 0 1 2.500-1.500L10 3h4l.400 2.100a7.400 7.400 0 0 1 2.500 1.500l2-.800 2 3.400-1.700 1.300a7.600 7.600 0 0 1 0 3Z"></path></svg></button>
</div>
</nav>
</div>
[[janela]]
<div class="aviso" role="status"><sc-if value="{{ aviso }}"><div><span>{{ aviso }}</span><sc-if value="{{ podeDesfazer }}"><button type="button" onClick="{{ desfazer }}">Desfazer</button></sc-if></div></sc-if></div>
`;
MODELOS.cabeca = `
<sc-if value="{{ temCabeca }}">
<section class="cabeca">
<div class="linha-topo">
<sc-if value="{{ voltar }}"><button type="button" class="voltar" onClick="{{ voltar }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 6 8.500 12l6 6"></path></svg>{{ voltarNome }}</button></sc-if>
<sc-if value="{{ abasArea }}"><nav class="abas-area" aria-label="{{ abasArea.nome }}"><sc-for list="{{ abasArea.telas }}" as="t"><button type="button" aria-current="{{ t.atual }}" onClick="{{ t.ir }}">{{ t.nome }}</button></sc-for></nav></sc-if>
<sc-if value="{{ temMes }}"><div class="linha-mes"><sc-if value="{{ foraDeHoje }}"><button type="button" class="discreto" onClick="{{ irHoje }}">Voltar ao mês atual</button></sc-if>
<div class="mes">
<button type="button" aria-label="Mês anterior" onClick="{{ mesAnterior }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m14.500 6-6 6 6 6"></path></svg></button>
<strong aria-live="polite">{{ mesNome }}</strong>
<button type="button" aria-label="Próximo mês" onClick="{{ mesSeguinte }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9.500 6 6 6-6 6"></path></svg></button>
</div></div></sc-if>
</div>
<div class="abertura">
<div><h1>{{ titulo }}</h1><sc-if value="{{ texto }}"><p>{{ texto }}</p></sc-if></div>
<sc-if value="{{ visoes }}"><div class="segmento visoes" role="group" aria-label="Como ver"><sc-for list="{{ visoes }}" as="v"><button type="button" aria-pressed="{{ v.on }}" onClick="{{ v.pick }}">{{ v.nome }}</button></sc-for></div></sc-if>
<sc-if value="{{ acaoTopo }}"><button type="button" class="botao linha sobre" onClick="{{ acaoTopo.pick }}">{{ acaoTopo.nome }}</button></sc-if>
</div>
</section>
</sc-if>
`;

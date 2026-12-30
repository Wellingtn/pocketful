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
[[investimentos]]
[[cartoes]]
[[simulacao]]
[[configuracoes]]
</main>
<sc-if value="{{ menuAberto }}"><button type="button" class="fundo-menu" aria-label="Fechar menu" tabindex="-1" onClick="{{ fecharMenu }}"></button></sc-if>
<div class="nav-area {{ navClasse }}" inert="{{ inerte }}">
<nav class="nav" aria-label="Telas">
<div class="nav-marca"><span class="porquinho" aria-hidden="true"></span>Pocketful</div>
<sc-for list="{{ dockA }}" as="a"><button type="button" class="item" aria-current="{{ a.atual }}" onClick="{{ a.ir }}"><span class="placa {{ a.placa }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ a.ic }}"></path></svg></span>{{ a.nome }}</button></sc-for>
<div class="mais">
<button type="button" class="item" aria-label="Adicionar renda ou despesa" aria-expanded="{{ menuAberto }}" onClick="{{ alternarMenu }}"><span class="placa p-mais"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></span>Adicionar</button>
<sc-if value="{{ menuAberto }}">
<div class="rodas">
<button type="button" class="roda renda" onClick="{{ novaRenda }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.500v13M6.500 12l5.500 5.500 5.500-5.500"></path></svg>Nova renda</button>
<button type="button" class="roda despesa" onClick="{{ novaDespesa }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.500v-13M6.500 12 12 6.500l5.500 5.500"></path></svg>Nova despesa</button>
</div>
</sc-if>
</div>
<sc-for list="{{ dockB }}" as="a"><button type="button" class="item" aria-current="{{ a.atual }}" onClick="{{ a.ir }}"><span class="placa {{ a.placa }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ a.ic }}"></path></svg></span>{{ a.nome }}</button></sc-for>
<button type="button" class="item so-lateral" aria-current="{{ simAtual }}" onClick="{{ irSimulacao }}"><span class="placa p-simulacao"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17.500l5-6 4 3 7-9M15 5.500h5v5"></path></svg></span>Simulação</button>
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
<section class="cabeca {{ cabecaClasse }}">
<sc-if value="{{ voltar }}"><button type="button" class="voltar" onClick="{{ voltar }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 6 8.500 12l6 6"></path></svg>{{ voltarNome }}</button></sc-if>
<sc-if value="{{ temMes }}">
<div class="linha-mes">
<div class="mes">
<button type="button" aria-label="Mês anterior" onClick="{{ mesAnterior }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m14.500 6-6 6 6 6"></path></svg></button>
<strong aria-live="polite">{{ mesNome }}</strong>
<button type="button" aria-label="Próximo mês" onClick="{{ mesSeguinte }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9.500 6 6 6-6 6"></path></svg></button>
</div>
<sc-if value="{{ foraDeHoje }}"><button type="button" class="discreto" onClick="{{ irHoje }}">Voltar ao mês atual</button></sc-if>
<sc-if value="{{ em.telaPainel }}"><div class="trocador" role="group" aria-label="Formato do gráfico"><button type="button" aria-label="Ver em régua" title="Régua" aria-pressed="{{ naRegua }}" onClick="{{ verRegua }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 9h17v6h-17ZM9 9v6M14.500 9v6"></path></svg></button><button type="button" aria-label="Ver em colunas" title="Colunas" aria-pressed="{{ nasColunas }}" onClick="{{ verColunas }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V10h3.500v10ZM10.300 20V4h3.500v16ZM15.500 20v-7H19v7Z"></path></svg></button></div></sc-if>
</div>
</sc-if>
<div class="abertura">
<div><h1>{{ titulo }}</h1><p>{{ texto }}</p></div>
<sc-if value="{{ acaoTopo }}"><button type="button" class="botao linha sobre" onClick="{{ acaoTopo.pick }}">{{ acaoTopo.nome }}</button></sc-if>
</div>
<sc-if value="{{ emRegua }}">
<div class="regua {{ reguaClasse }}" role="img" aria-label="{{ reguaAlt }}">
<div class="regua-barra"><sc-for list="{{ regua }}" as="r"><i class="{{ r.classe }} {{ r.zero }}" style="flex-grow: {{ r.v }}"></i></sc-for></div>
<sc-if value="{{ estourou }}"><div class="limite {{ limiteClasse }}" style="left: {{ marcaRenda }}"><span>A renda acabou aqui</span></div></sc-if>
<div class="marcas"><sc-for list="{{ marcas }}" as="k"><span class="{{ k.classe }}" style="left: {{ k.x }}">{{ k.v }}</span></sc-for></div>
</div>
<div class="legenda">
<sc-for list="{{ regua }}" as="r">
<button type="button" onClick="{{ r.ir }}"><i class="{{ r.classe }}"></i><span>{{ r.nome }}</span><b>{{ r.valor }}</b></button>
</sc-for>
</div>
</sc-if>
<sc-if value="{{ emColunas }}">
<div class="lados">
<div class="lados-grade" aria-hidden="true"><sc-for list="{{ linhas }}" as="k"><span style="bottom: {{ k.y }}">{{ k.v }}</span></sc-for></div>
<div class="lados-barras" style="--quantos: {{ quantos }}"><sc-for list="{{ lados }}" as="r"><button type="button" onClick="{{ r.ir }}"><span class="lado-area"><i class="{{ r.classe }} {{ r.zero }}" style="height: {{ r.h }}"></i></span><span class="lado-nome">{{ r.nome }}</span><b>{{ r.valor }}</b></button></sc-for></div>
</div>
</sc-if>
<sc-if value="{{ semRenda }}"><p class="sem-renda">Nenhuma renda em {{ mesMin }}.</p></sc-if>
</section>
</sc-if>
<sc-if value="{{ em.telaPainel }}"><div class="abas-mes" role="group" aria-label="O que o gráfico mostra"><sc-for list="{{ abas }}" as="a"><button type="button" aria-pressed="{{ a.on }}" onClick="{{ a.pick }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ a.ic }}"></path></svg>{{ a.nome }}</button></sc-for></div></sc-if>
`;

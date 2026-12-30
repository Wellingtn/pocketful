'use strict';
/* Fixas e parcelas: o que já está comprometido nos próximos meses. */
Object.assign(App.prototype, {
  telaFixas({ forma }) {
    const s = this.state, m0 = mk(hoje()), futuro = [0, 1, 2, 3, 4, 5].map((n) => { const T = this.calc.tot(m0 + n); return { m: m0 + n, fixa: T.fixa, parcela: T.parcela, total: cent(T.fixa + T.parcela) }; }), teto = Math.max(1, ...futuro.map((f) => f.total)), prox = futuro[1];
    /* Uma conta que mudou de valor tem vários pedaços; aqui aparece só o último. */
    const vivas = s.itens.filter((i) => i.tipo === 'fixa' && !i.arquivado && this.calc.cadeia(i).pop() === i), pausada = (i) => i.pausas.some((p) => p.ate === null), acabou = (i) => i.fim !== null && i.fim < m0, ativas = vivas.filter((i) => !pausada(i) && !acabou(i));
    const linha = (i) => {
      let m = Math.max(m0, mk(i.data));
      while (this.calc.feito(i.id, String(m)) || this.calc.emPausa(i, m)) m++;
      const d = iso(m, +i.data.slice(8)), fim = i.fim !== null && m > i.fim;
      return { nome: i.nome, ic: this.icone(i.cat, i.kind), valor: (i.kind === 'renda' ? '+ ' : '') + real(i.valor), valorClasse: i.kind === 'renda' ? 'entra' : '', texto: 'Todo dia ' + +i.data.slice(8) + (i.kind === 'renda' ? '' : ', ' + forma(i).nome), proxima: fim ? 'Acaba em ' + nomeMes(i.fim) : (d < hoje() ? 'Em aberto desde ' : 'Próxima em ') + diaMes(d), editar: () => { this.setState({ mes: Math.max(m0, mk(i.data)) }); this.editarItem(i); } };
    };
    const grupo = (nome, l) => ({ nome, soma: real(soma(l, (i) => i.valor)) + ' por mês', itens: [...l].sort((a, b) => +a.data.slice(8) - +b.data.slice(8)).map(linha) }), parar = (i, texto) => ({ nome: i.nome, ic: this.icone(i.cat, i.kind), texto: texto + ', ' + real(i.valor) + ' por mês', retomar: () => this.abrirExclusao(i, 'retomar') });
    const carnes = this.carnes(m0, forma), paradas = [...vivas.filter(pausada).map((i) => parar(i, 'Pausada desde ' + nomeMes(i.pausas.find((p) => p.ate === null).de))), ...vivas.filter((i) => acabou(i) && !pausada(i)).slice(-6).map((i) => parar(i, 'Encerrada em ' + nomeMes(i.fim) + ' de ' + ano(i.fim)))];
    return {
      titulo: prox.total ? real(prox.total) + ' já comprometidos em ' + nomeMes(prox.m) : 'Nada comprometido em ' + nomeMes(prox.m), texto: 'Contas fixas e parcelas que já estão certas nos próximos meses.', acaoTopo: { nome: 'Nova conta fixa', pick: this.novoItem('despesa', 'fixa') },
      compromissos: futuro.map((f) => ({ mes: curto(f.m), total: f.total ? inteiro(f.total) : '', fixa: f.fixa / teto * 100 + '%', parcela: f.parcela / teto * 100 + '%', alt: maiusc(nomeMes(f.m)) + ': fixas ' + real(f.fixa) + ', parcelas ' + real(f.parcela) })),
      abasFixas: [['fixas', 'Fixas'], ['parcelas', 'Parceladas']].map(([id, nome]) => ({ nome, on: s.fixasAba === id, pick: () => this.setState({ fixasAba: id }) })), fixasClasse: 'mostra-' + s.fixasAba,
      gruposFixas: [grupo('Despesas', ativas.filter((i) => i.kind === 'despesa')), grupo('Receitas', ativas.filter((i) => i.kind === 'renda'))].filter((g) => g.itens.length), semFixas: !ativas.length, paradas, temParadas: paradas.length > 0,
      carnes, temCarne: carnes.length > 0, semCarne: !carnes.length, carnesTexto: carnes.length ? real(soma(carnes, (c) => c.v)) + ' por mês em ' + plural(carnes.length, 'compra', 'compras') : ''
    };
  }
});

MODELOS.fixas = `
<sc-if value="{{ em.telaFixas }}">
<section class="escuro compromissos"><div class="nomes"><span><i class="t-fixa"></i>Fixas</span><span><i class="t-parcela"></i>Parcelas</span></div>
<div class="pilhas"><sc-for list="{{ compromissos }}" as="f"><div role="img" aria-label="{{ f.alt }}"><b>{{ f.total }}</b><span class="pilha"><i class="t-parcela" style="height: {{ f.parcela }}"></i><i class="t-fixa" style="height: {{ f.fixa }}"></i></span><span>{{ f.mes }}</span></div></sc-for></div></section>
<div class="segmento largo so-fone" role="group" aria-label="O que mostrar"><sc-for list="{{ abasFixas }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div>
<div class="metades {{ fixasClasse }}">
<section class="folha bloco m-fixas"><h2>Fixas</h2>
<sc-for list="{{ gruposFixas }}" as="g"><div class="titulo-acao menor"><h3>{{ g.nome }}</h3><span class="suave">{{ g.soma }}</span></div><ul class="fixas"><sc-for list="{{ g.itens }}" as="i"><li><button type="button" onClick="{{ i.editar }}"><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ i.ic }}"></path></svg></span><span><b>{{ i.nome }}</b><small>{{ i.texto }}</small></span><span class="fixa-valor"><b class="num {{ i.valorClasse }}">{{ i.valor }}</b><small>{{ i.proxima }}</small></span></button></li></sc-for></ul></sc-for>
<sc-if value="{{ semFixas }}"><p class="vazio">Aluguel, internet, assinaturas e salário aparecem aqui quando você cadastra como fixos.</p></sc-if>
<sc-if value="{{ temParadas }}"><div class="titulo-acao menor"><h3>Pausadas e encerradas</h3></div><ul class="paradas"><sc-for list="{{ paradas }}" as="p"><li><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ p.ic }}"></path></svg></span><span><b>{{ p.nome }}</b><small>{{ p.texto }}</small></span><button type="button" class="botao linha" onClick="{{ p.retomar }}">Retomar</button></li></sc-for></ul></sc-if>
</section>
<section class="folha bloco m-parcelas"><h2>Parceladas</h2>
<sc-if value="{{ temCarne }}"><p class="nota">{{ carnesTexto }}</p><ul class="carnes">
<sc-for list="{{ carnes }}" as="k"><li>
<div class="entre"><b>{{ k.nome }}</b><span>{{ k.parcela }} por mês</span></div>
<div class="carne" role="img" aria-label="{{ k.alt }}"><sc-for list="{{ k.blocos }}" as="b"><i class="{{ b.classe }}">{{ b.n }}</i></sc-for></div>
<div class="entre pe-carne"><span class="suave">{{ k.texto }}</span><sc-if value="{{ k.antecipar }}"><button type="button" class="elo" onClick="{{ k.antecipar }}">Antecipar parcelas</button></sc-if></div>
</li></sc-for>
</ul></sc-if>
<sc-if value="{{ semCarne }}"><p class="vazio">Nenhuma compra parcelada em aberto.</p></sc-if>
</section>
</div>
</sc-if>
`;

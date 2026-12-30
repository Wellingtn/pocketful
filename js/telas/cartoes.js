'use strict';
/* Carteira de cartões, com as compras e a fatura de cada um. */
Object.assign(App.prototype, {
  telaCarteira({ arte }) {
    return {
      novoCartao: this.novoCartao,
      cartoes: this.cartoesAtivos().map((x) => ({
        nome: x.nome, alt: 'Ver gastos do ' + x.nome, arte: arte(x), marca: marcaDe(x), semImagem: !x.img, classe: x.img ? '' : 'liso', abrir: this.comTransicao(this.ir('cartoes', x.id))
      }))
    };
  },
  cartaoAberto({ m, T, arte, forma }, x) {
    const s = this.state, compras = T.d.filter((o) => o.i.banco === x.id).sort((a, b) => b.dia - a.dia), total = soma(compras, (o) => o.valor);
    const porMeio = FORMAS.map((f) => ({ f, v: soma(compras.filter((o) => o.i.forma === f.id), (o) => o.valor) })).filter((y) => y.v).map((y) => real(y.v) + ' ' + y.f.frase);
    const primeiro = Math.min(m, ...s.itens.filter((i) => i.banco === x.id).map((i) => mk(i.data))), meses = [5, 4, 3, 2, 1, 0].map((d) => m - d).filter((y) => y >= primeiro)
      .map((y) => ({ y, v: soma(this.calc.ocorr(y).filter((o) => o.i.banco === x.id && o.i.kind === 'despesa'), (o) => o.valor) })), maior = Math.max(1, ...meses.map((o) => o.v));
    const { carnes, maisCarnes, abrirCarnes } = this.primeirosCarnes(m, forma, x.id);
    return {
      voltar: this.comTransicao(this.ir('cartoes')), voltarNome: 'Carteira', titulo: x.nome, texto: (compras.length ? real(total) + ' em ' + plural(compras.length, 'compra', 'compras') + ' em ' + nomeMes(m) + (porMeio.length > 1 ? ': ' + porMeio.join(', ') : '') + '.' : 'Nenhuma compra em ' + nomeMes(m) + '.') + (x.vence ? ' A fatura vence no dia ' + x.vence + '.' : ''),
      acaoTopo: { nome: 'Editar cartão', pick: () => this.abrir({ k: 'cartao', id: x.id, nome: x.nome, cor: x.cor, img: x.img, vence: x.vence ? String(x.vence) : '', fecha: x.fecha ? String(x.fecha) : '' }) },
      aberto: {
        fatura: this.faturaDe(x, m),
        nome: x.nome, arte: arte(x), marca: marcaDe(x), semImagem: !x.img, classe: x.img ? '' : 'liso', vazio: !compras.length, temCarne: carnes.length > 0, carnes, maisCarnes, abrirCarnes,
        compras: compras.map((o) => ({ dia: String(o.dia).padStart(2, '0'), nome: o.i.nome, det: o.i.cat + (o.g === 'parcela' ? ', ' + this.calc.rotuloParcela(o).toLowerCase() : o.g === 'fixa' ? ', fixa' : '') + ', ' + FORMAS.find((f) => f.id === o.i.forma).nome.toLowerCase(), ic: this.icone(o.i.cat, 'despesa'), valor: real(o.valor), editar: () => this.editarItem(o.i) })),
        meses: meses.map(({ y, v }) => ({ mes: curto(y), on: y === m, alt: maiusc(nomeMes(y)) + ': ' + real(v), v: v ? inteiro(v) : '', h: v / maior * 120 + 'px', abrir: () => this.setState({ mes: y }) }))
      }
    };
  },
  /* A fatura do mês em um cartão: o que foi no crédito e quanto disso já está pago. */
  faturaDe(x, m) {
    const t = this.calc.fatura(x, m), pago = !t.abertas.length, v = t.pagamento, vencida = !pago && !!t.vence && t.vence < hoje(), dias = x.fecha ? ' Junta as compras até ' + diaMes(this.ultimoDia(x, m)) + '.' : '';
    if (!t.compras.length) return { tem: false };
    return {
      tem: true, valor: real(t.total), classe: pago ? 'pago' : vencida ? 'vencida' : '', nome: 'Fatura de ' + nomeMes(m), botao: pago ? 'Paga' : 'Marcar como paga', ic: pago ? VISTO : ICONES.relogio, pagar: v || !pago ? this.abrirFatura(x, m) : this.ir('lancamentos'),
      texto: (pago ? (v ? 'Paga em ' + diaMes(v.data) + ', com ' + this.calc.nomeOrigem(v.origem, v.nota) + '.' : 'As compras já estão pagas.') : (t.falta < t.total ? 'Faltam ' + real(t.falta) + '. ' : '') + (!t.vence ? 'Informe o dia do vencimento em Editar cartão.' : t.vence === hoje() ? 'Vence hoje.' : (vencida ? 'Venceu em ' : 'Vence em ') + diaMes(t.vence) + '.')) + dias,
      temPartes: t.parciais.length > 0, partes: t.parciais.map((p) => ({ nome: p.tipo === 'estorno' ? 'Estorno na fatura' : 'Pago com ' + this.calc.nomeOrigem(p.origem, p.nota), dia: diaMes(p.data), valor: real(p.valor), excluir: p.tipo === 'estorno' ? null : () => this.excluirParcial(p.id) }))
    };
  },
  /* Último dia de compra que ainda entra na fatura do mês. */
  ultimoDia(x, m) { for (let k = m + 1; k >= m - 1; k--) for (let dia = diasNo(k); dia >= 1; dia--) if (this.calc.mesDaFatura(x, k, dia) === m) return iso(k, dia); return iso(m, 31); },
  /* O cartão tocado cresce até o lugar dele na tela seguinte, em vez de a tela só trocar. */
  comTransicao(f) {
    return () => (document.startViewTransition && this.state.config.animar && !matchMedia('(prefers-reduced-motion: reduce)').matches ? document.startViewTransition(f) : f());
  }
});

MODELOS.cartoes = `
<sc-if value="{{ em.telaCarteira }}">
<section class="carteira">
<h1 class="sr">Carteira</h1>
<button type="button" class="vaga" aria-label="Adicionar cartão" title="Adicionar cartão" onClick="{{ novoCartao }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.500v15M4.500 12h15"></path></svg></button>
<sc-for list="{{ cartoes }}" as="c"><button type="button" class="na-carteira" aria-label="{{ c.alt }}" onClick="{{ c.abrir }}"><span class="cartao {{ c.classe }}" style="background: {{ c.arte }}; view-transition-name: {{ c.marca }}"><sc-if value="{{ c.semImagem }}"><span>{{ c.nome }}</span><span class="base"><svg aria-hidden="true" width="42" height="32" viewBox="0 0 48 36" fill="none" stroke="#6E5210" stroke-width="1.3"><rect x=".7" y=".7" width="46.6" height="34.6" rx="7" fill="#DDB544"></rect><path d="M1 12h15v12H1M47 12H32v12h15M16 12c0-5 3-6 3-11M32 12c0-5-3-6-3-11M16 24c0 5 3 6 3 11M32 24c0 5-3 6-3 11"></path></svg><svg class="ic ondas" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9.500a5 5 0 0 1 0 5M11 7a10 10 0 0 1 0 10M15 4.500a15 15 0 0 1 0 15"></path></svg></span></sc-if></span><span class="extensao"><span class="ambiente" style="background: {{ c.arte }}"></span><span class="ver-gastos">Ver gastos<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9.500 6 6 6-6 6"></path></svg></span></span></button></sc-for>
</section>
</sc-if>

<sc-if value="{{ em.cartaoAberto }}">
<div class="aberto">
<div class="cartao {{ aberto.classe }}" style="background: {{ aberto.arte }}; view-transition-name: {{ aberto.marca }}" role="img" aria-label="Cartão {{ aberto.nome }}"><sc-if value="{{ aberto.semImagem }}"><span>{{ aberto.nome }}</span><span class="base"><svg aria-hidden="true" width="42" height="32" viewBox="0 0 48 36" fill="none" stroke="#6E5210" stroke-width="1.3"><rect x=".7" y=".7" width="46.6" height="34.6" rx="7" fill="#DDB544"></rect><path d="M1 12h15v12H1M47 12H32v12h15M16 12c0-5 3-6 3-11M32 12c0-5-3-6-3-11M16 24c0 5 3 6 3 11M32 24c0 5-3 6-3 11"></path></svg><svg class="ic ondas" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9.500a5 5 0 0 1 0 5M11 7a10 10 0 0 1 0 10M15 4.500a15 15 0 0 1 0 15"></path></svg></span></sc-if></div>
<div class="aberto-corpo">
<sc-if value="{{ aberto.fatura.tem }}"><section class="folha fatura {{ aberto.fatura.classe }}"><div><h2>{{ aberto.fatura.nome }}</h2><b>{{ aberto.fatura.valor }}</b><p class="nota">{{ aberto.fatura.texto }}</p><sc-if value="{{ aberto.fatura.temPartes }}"><ul class="partes"><sc-for list="{{ aberto.fatura.partes }}" as="p"><li><span>{{ p.nome }}, {{ p.dia }}</span><b>{{ p.valor }}</b><sc-if value="{{ p.excluir }}"><button type="button" class="elo" onClick="{{ p.excluir }}">Excluir</button></sc-if></li></sc-for></ul></sc-if></div><button type="button" class="situacao-pg {{ aberto.fatura.classe }}" onClick="{{ aberto.fatura.pagar }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ aberto.fatura.ic }}"></path></svg><span>{{ aberto.fatura.botao }}</span></button></section></sc-if>
<section class="folha bloco">
<h2>Gasto por mês</h2>
<div class="colunas"><sc-for list="{{ aberto.meses }}" as="b"><button type="button" class="coluna" aria-pressed="{{ b.on }}" aria-label="{{ b.alt }}" onClick="{{ b.abrir }}"><span class="cima" style="height: 146px"><b>{{ b.v }}</b><i class="sobe" style="height: {{ b.h }}"></i></span><span class="rot">{{ b.mes }}</span></button></sc-for></div>
</section>
<section class="folha bloco">
<h2>Compras de {{ mesMin }}</h2>
<ul class="compras-lista"><sc-for list="{{ aberto.compras }}" as="p"><li><button type="button" class="lanc curta" onClick="{{ p.editar }}"><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ p.ic }}"></path></svg></span><span><b>{{ p.nome }}</b><small>Dia {{ p.dia }}, {{ p.det }}</small></span><span class="num">{{ p.valor }}</span><span class="sr">Editar</span></button></li></sc-for></ul>
<sc-if value="{{ aberto.vazio }}"><p class="vazio">Nada foi pago com este cartão em {{ mesMin }}.</p></sc-if>
</section>
<sc-if value="{{ aberto.temCarne }}">
<section class="folha bloco">
<h2>Parcelas neste cartão</h2>
<ul class="carnes"><sc-for list="{{ aberto.carnes }}" as="k"><li>
<div class="entre"><b>{{ k.nome }}</b><span>{{ k.parcela }} por mês</span></div>
<div class="carne" role="img" aria-label="{{ k.alt }}"><sc-for list="{{ k.blocos }}" as="b"><i class="{{ b.classe }}">{{ b.n }}</i></sc-for></div>
<div class="entre pe-carne"><span class="suave">{{ k.texto }}</span><sc-if value="{{ k.antecipar }}"><button type="button" class="elo" onClick="{{ k.antecipar }}">Antecipar parcelas</button></sc-if></div>
</li></sc-for></ul>
<sc-if value="{{ aberto.maisCarnes }}"><button type="button" class="botao linha todos-carnes" onClick="{{ aberto.abrirCarnes }}">{{ aberto.maisCarnes }}</button></sc-if>
</section>
</sc-if>
</div>
</div>
</sc-if>
`;

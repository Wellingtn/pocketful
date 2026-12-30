'use strict';
/* Orçamento: estou dentro do limite? */
Object.assign(App.prototype, {
  /* Uma categoria com limite, usada aqui e no painel. */
  linhaDoLimite(l) {
    const passou = l.estado === 'passou', perto = l.estado === 'perto';
    return {
      nome: l.cat, ic: this.icone(l.cat, 'despesa'), w: Math.min(100, l.parte * 100) + '%', classe: l.estado, pct: Math.round(l.parte * 100) + '%', gastoDe: real(l.gasto) + ' de ' + real(l.limite),
      resta: passou ? 'Passou ' + real(-l.resta) : !l.resta ? 'No limite' : perto ? 'Só ' + real(l.resta) : real(l.resta), restaNota: passou ? 'do limite' : !l.resta ? 'nada para gastar' : perto ? 'até o limite' : 'para gastar', alt: l.cat + ': ' + real(l.gasto) + ' de ' + real(l.limite) + (passou ? ', passou do limite' : perto ? ', perto do limite' : '')
    };
  },
  telaOrcamento({ m }) {
    const o = this.calc.orcamentoDoMes(m), nm = nomeMes(m), m0 = mk(hoje()), dias = m === m0 ? diasNo(m) - +hoje().slice(8) + 1 : 0, passaram = o.com.filter((l) => l.estado === 'passou').length, perto = o.com.filter((l) => l.estado === 'perto').length;
    const abrir = (cat) => () => { const atual = this.calc.limiteDe(cat, m); this.abrir({ k: 'limite', cat, m, valor: atual ? escreve(atual) : escreve(this.calc.sugestaoDeLimite(cat, m) || 0).replace(/^0,00$|^0$/, ''), escopo: 'sempre', tinha: !!atual }); };
    const semNada = !o.com.length, sugestoes = semNada ? this.sugestoes(m) : [], compara = (l) => (!l.antes ? 'Nada em ' + nomeMes(m - 1) : Math.abs(l.gasto - l.antes) < 1 ? 'Igual a ' + nomeMes(m - 1) : real(Math.abs(cent(l.gasto - l.antes))) + (l.gasto > l.antes ? ' a mais' : ' a menos') + ' que em ' + nomeMes(m - 1));
    return {
      titulo: semNada ? 'Quanto você quer gastar por mês?' : o.resta >= 0 ? 'Ainda dá para gastar ' + real(o.resta) + ' em ' + nm : 'Você passou ' + real(-o.resta) + ' do orçamento de ' + nm,
      texto: semNada ? 'Escolha um limite para cada categoria. O app avisa quando você chegar perto dele.' : passaram || perto ? [passaram && plural(passaram, 'categoria passou', 'categorias passaram') + ' do limite', perto && plural(perto, 'está perto', 'estão perto') + ' dele'].filter(Boolean).join(' e ') + '.' : 'Todas as categorias estão dentro do limite.',
      temOrcamento: !semNada, semOrcamento: semNada, totalW: Math.min(100, o.parte * 100) + '%', totalClasse: o.resta < 0 ? 'passou' : '',
      faixaOrc: [{ nome: 'Limite do mês', valor: real(o.limite) }, { nome: 'Já lançado, ' + Math.round(o.parte * 100) + '%', valor: real(o.gasto) }, { nome: o.resta >= 0 ? 'Disponível' : 'Passou', valor: real(Math.abs(o.resta)), classe: o.resta < 0 ? 'alerta' : '' }, { nome: dias && o.resta > 0 ? 'Por dia até o fim do mês' : 'Fora do orçamento', valor: real(dias && o.resta > 0 ? cent(o.resta / dias) : o.fora) }],
      limites: o.com.map((l) => ({ ...this.linhaDoLimite(l), compara: compara(l), editar: abrir(l.cat) })), temSemLimite: !semNada && o.sem.length > 0, livres: o.sem.map((l) => ({ nome: l.cat, ic: this.icone(l.cat, 'despesa'), valor: real(l.gasto), definir: abrir(l.cat) })), foraTexto: o.fora ? real(o.fora) + ' em ' + nm : '',
      maisCategoria: !semNada && this.categorias('despesa').some((c) => !o.com.some((l) => l.cat === c) && !o.sem.some((l) => l.cat === c)) ? () => this.abrir({ k: 'limite', cat: '', m, valor: '', escopo: 'sempre', tinha: false }) : null,
      temSugestao: sugestoes.length > 0, semSugestao: !sugestoes.length, sugestoes: sugestoes.map(({ cat, valor }) => ({ nome: cat, ic: this.icone(cat, 'despesa'), valor: real(valor) })), usarSugestoes: () => this.usarSugestoes(m), primeiroLimite: () => this.abrir({ k: 'limite', cat: '', m, valor: '', escopo: 'sempre', tinha: false })
    };
  },
  sugestoes(m) { return this.categorias('despesa').map((cat) => ({ cat, valor: this.calc.sugestaoDeLimite(cat, m) })).filter((s) => s.valor).sort((a, b) => b.valor - a.valor); },
  usarSugestoes(m) {
    const orcamento = Object.fromEntries(this.sugestoes(m).map(({ cat, valor }) => [cat, [{ de: m, ate: null, valor }]]));
    this.avisa('Limites criados. Toque em cada um para ajustar.', { orcamento }, true);
  },
  formLimite(f) {
    if (f.k !== 'limite') return {};
    const cats = this.categorias('despesa').filter((c) => c === f.cat || !this.calc.limiteDe(c, f.m)), gasto = f.cat ? this.calc.porCat(this.calc.tot(f.m).d)[f.cat] || 0 : 0, media = f.cat ? this.calc.sugestaoDeLimite(f.cat, f.m) : 0;
    return {
      eLimite: true, escolheCat: !f.tinha, listaLimite: f.tinha ? {} : this.lista('limite', { rotulo: 'Categoria', valor: f.cat, aviso: 'Escolha a categoria', escolher: (cat) => this.muda({ cat, valor: f.valor || (this.calc.sugestaoDeLimite(cat, f.m) ? escreve(this.calc.sugestaoDeLimite(cat, f.m)) : '') }), opcoes: cats.map((nome) => ({ id: nome, nome, ic: this.icone(nome, 'despesa') })) }),
      notaLimite: !f.cat ? '' : 'Em ' + nomeMes(f.m) + ' já foram lançados ' + dinheiro.formato.format(gasto) + '.' + (media ? ' A média dos últimos meses fica perto de ' + dinheiro.formato.format(media) + '.' : ''),
      opLimite: [['sempre', 'De ' + nomeMes(f.m) + ' em diante', 'Vira o limite de todo mês'], ['um', 'Só em ' + nomeMes(f.m), 'Depois volta ao que era']].map(([id, nome, dica]) => ({ nome, dica, on: f.escopo === id, pick: () => this.muda({ escopo: id }) }))
    };
  },
  salvarLimite(f, valor, erro) {
    if (!f.cat) return erro('Escolha a categoria.');
    if (!valor) return erro('Informe um valor maior que zero.');
    this.avisa('Limite de ' + f.cat + ' salvo', { orcamento: this.calc.comLimite(f.cat, f.m, valor, f.escopo === 'um') }, true);
  },
  tirarLimite(f) { this.avisa('Limite de ' + f.cat + ' retirado', { orcamento: this.calc.semLimite(f.cat, f.m) }, true); },
  /* Depois de lançar uma despesa, avisa se a categoria chegou perto do limite ou passou dele. */
  avisoDeLimite(estado, cat, m) {
    const l = new Calculo(estado).orcamentoDoMes(m).com.find((x) => x.cat === cat);
    return !l || l.estado === 'ok' ? '' : l.estado === 'passou' ? '. ' + cat + ' passou ' + (dinheiro.oculto ? '' : real(-l.resta) + ' ') + 'do limite.' : '. ' + cat + ' chegou a ' + Math.round(l.parte * 100) + '% do limite.';
  }
});

MODELOS.orcamento = `
<sc-if value="{{ em.telaOrcamento }}">
<sc-if value="{{ temOrcamento }}">
<section class="escuro orcamento-total"><ul class="faixa"><sc-for list="{{ faixaOrc }}" as="n"><li class="{{ n.classe }}"><span>{{ n.nome }}</span><b>{{ n.valor }}</b></li></sc-for></ul><span class="barra-total {{ totalClasse }}"><i style="width: {{ totalW }}"></i></span></section>
<section class="folha bloco"><div class="titulo-acao"><h2>Limites por categoria</h2><sc-if value="{{ maisCategoria }}"><button type="button" class="botao linha" onClick="{{ maisCategoria }}">Novo limite</button></sc-if></div>
<ul class="limites"><sc-for list="{{ limites }}" as="l"><li><button type="button" class="{{ l.classe }}" aria-label="{{ l.alt }}" onClick="{{ l.editar }}"><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ l.ic }}"></path></svg></span><span class="limite-nome"><b>{{ l.nome }}</b><small>{{ l.compara }}</small></span><span class="limite-barra"><span class="trilho"><i style="width: {{ l.w }}"></i></span><small>{{ l.gastoDe }}</small></span><span class="limite-pct">{{ l.pct }}</span><span class="limite-resta"><b class="num">{{ l.resta }}</b><small>{{ l.restaNota }}</small></span></button></li></sc-for></ul></section>
<sc-if value="{{ temSemLimite }}"><section class="folha bloco"><div class="titulo-acao"><h2>Sem limite</h2><span class="suave">{{ foraTexto }}</span></div><ul class="paradas"><sc-for list="{{ livres }}" as="l"><li><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ l.ic }}"></path></svg></span><span><b>{{ l.nome }}</b><small>{{ l.valor }}</small></span><button type="button" class="botao linha" onClick="{{ l.definir }}">Definir limite</button></li></sc-for></ul></section></sc-if>
</sc-if>
<sc-if value="{{ semOrcamento }}"><section class="folha bloco comeco-orc">
<sc-if value="{{ temSugestao }}"><h2>Comece pela média dos últimos meses</h2><p class="nota">Estes são os seus gastos médios, arredondados para cima. Você ajusta cada um depois.</p><ul class="sugestoes"><sc-for list="{{ sugestoes }}" as="s"><li><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ s.ic }}"></path></svg><span>{{ s.nome }}</span><b class="num">{{ s.valor }}</b></li></sc-for></ul><div class="botoes"><button type="button" class="botao cheio" onClick="{{ usarSugestoes }}">Usar estes limites</button><button type="button" class="botao linha" onClick="{{ primeiroLimite }}">Definir um por um</button></div></sc-if>
<sc-if value="{{ semSugestao }}"><p class="vazio">Ainda não há despesas de meses anteriores para tirar uma média.</p><button type="button" class="botao cheio" onClick="{{ primeiroLimite }}">Definir o primeiro limite</button></sc-if>
</section></sc-if>
</sc-if>
`;

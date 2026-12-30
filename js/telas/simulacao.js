'use strict';
/* Simulação dos próximos meses. */
Object.assign(App.prototype, {
  telaSimulacao() {
    const s = this.state, { sim } = s, com = this.calc.projetar(true), ha = sim.lista.some((h) => h.on), sem = ha ? this.calc.projetar(false) : com, foco = Math.min(Math.max(s.simMes || com[1].m, com[0].m), com[5].m), p = com.find((x) => x.m === foco), b = sem.find((x) => x.m === foco), dif = cent(p.fim - b.fim), sobra = cent(p.entra - p.contas);
    const valores = [...com, ...sem].map((x) => x.fim), alto = Math.max(0, ...valores), baixo = Math.max(0, ...valores.map((v) => -v)), esc = 170 / ((alto + baixo) || 1), media = this.calc.mediaDoDia(), previstos = soma(this.caixasAtivas(), (c) => this.calc.plano(c, foco));
    const tira = (id) => sim.lista.filter((h) => h.id !== id), troca = (id) => sim.lista.map((h) => (h.id === id ? { ...h, on: !h.on } : h));
    return {
      voltar: this.ir('painel'), voltarNome: 'Painel', titulo: this.veredito(p),
      texto: 'Você começaria com ' + real(p.ini) + ' e terminaria o mês com ' + real(p.fim) + '.' + (ha && dif ? ' São ' + real(Math.abs(dif)) + (dif > 0 ? ' a mais' : ' a menos') + ' que sem a simulação.' : ''),
      semSaldoSim: !s.saldo, cadastrarSaldo: () => this.abrir({ k: 'saldo', valor: '' }),
      fatos: [
        { nome: 'A renda do mês cobre as contas?', valor: sobra >= 0 ? 'Sim, sobram ' + real(sobra) : 'Não, faltam ' + real(-sobra), classe: sobra < 0 ? 'negativo' : '', nota: 'Entram ' + real(p.entra) + ' e vencem ' + real(p.contas) + '.' },
        { nome: 'Dia mais apertado', valor: p.menor.d ? real(p.menor.v) : 'Nenhum', classe: p.menor.v < 0 ? 'negativo' : '', nota: p.menor.d ? 'No dia ' + diaMes(p.menor.d) + ', antes de outras entradas.' : 'O saldo não cai abaixo do início do mês.' },
        { nome: 'No fim de ' + nomeMes(foco), valor: real(p.fim), classe: p.fim < 0 ? 'negativo' : '', nota: 'Descontando o dia a dia e as caixinhas, se estiverem ligados.' }
      ],
      topoS: alto * esc + 24 + 'px', baseS: baixo ? baixo * esc + 24 + 'px' : '0px', comparar: ha,
      mesesSim: com.map((x, n) => ({ mes: curto(x.m), on: x.m === foco, alt: maiusc(nomeMes(x.m)) + ': termina com ' + real(x.fim), abrir: () => this.setState({ simMes: x.m }), hPos: Math.max(0, x.fim * esc) + 'px', hNeg: Math.max(0, -x.fim * esc) + 'px', rotPos: x.fim >= 0 ? inteiro(x.fim) : '', rotNeg: x.fim < 0 ? '\u2212' + inteiro(-x.fim) : '', baseCima: ha && sem[n].fim >= 0 ? { y: sem[n].fim * esc + 'px' } : null, baseBaixo: ha && sem[n].fim < 0 ? { y: -sem[n].fim * esc + 'px' } : null })),
      novaEntrada: () => this.abrir({ k: 'simular', kind: 'renda', nome: '', valor: '', data: iso(mk(hoje()) + 1, 5), repete: 'uma', parc: '2' }), novoGasto: () => this.abrir({ k: 'simular', kind: 'despesa', nome: '', valor: '', data: iso(mk(hoje()) + 1, 10), repete: 'uma', parc: '2' }),
      simAntecipar: () => this.abrir({ k: 'carnes', q: '', cartao: '', sim: true }), temHipotese: sim.lista.length > 0, semHipotese: !sim.lista.length,
      hipoteses: sim.lista.map((h) => {
        const i = h.tipo === 'antecipar' && s.itens.find((x) => x.id === h.item), passou = h.tipo === 'lanc' && h.repete === 'uma' && h.data < hoje(), morta = h.tipo === 'antecipar' && (!i || !this.calc.marcaveis(i, h.data < hoje() ? hoje() : h.data).some((k) => h.ks.includes(k)));
        const nome = h.tipo === 'antecipar' ? 'Antecipar ' + (i ? i.nome : 'compra excluída') : h.nome;
        return {
          nome, on: h.on, classe: h.on && !passou && !morta ? '' : 'fora', ic: h.tipo === 'antecipar' ? ICONES.antecipar : h.kind === 'renda' ? 'M12 4.500v13M6.500 12l5.500 5.500 5.500-5.500' : 'M12 19.500v-13M6.500 12 12 6.500l5.500 5.500',
          texto: morta ? 'Não vale mais: essas parcelas já foram pagas.' : passou ? 'Já passou de ' + diaMes(h.data) + '. Mude a data para continuar valendo.' : h.tipo === 'antecipar' ? plural(h.ks.length, 'parcela', 'parcelas') + ' por ' + real(h.valor) + ', em ' + diaMes(h.data) + '. ' + this.alivio(i, h) : (h.kind === 'renda' ? 'Entra ' : 'Sai ') + (h.repete === 'mes' ? real(h.valor) + ' todo mês, desde ' + diaMes(h.data) : h.repete === 'parc' ? real(h.valor) + ' em ' + h.parcelas + ' vezes, desde ' + diaMes(h.data) : real(h.valor) + ' em ' + diaMes(h.data)),
          ligar: () => this.mudarSim({ lista: troca(h.id) }), ligarAlt: 'Considerar ' + nome, tirar: () => this.mudarSim({ lista: tira(h.id) }, 'Hipótese removida', true), tirarAlt: 'Remover ' + nome,
          editar: h.tipo === 'lanc' ? () => this.abrir({ k: 'simular', id: h.id, kind: h.kind, nome: h.nome, valor: escreve(h.valor), data: h.data, repete: h.repete, parc: String(h.parcelas || 2) }) : () => this.setState({ simMes: Math.min(com[5].m, Math.max(com[0].m, mk(h.data))) })
        };
      }),
      simDia: { on: sim.diaADia, pick: () => this.mudarSim({ diaADia: !sim.diaADia }) }, simDiaTexto: media ? 'Média de ' + real(media) + ' por mês em compras à vista, nos últimos meses.' : 'Ainda não há compras à vista para tirar uma média.',
      simGuardar: { on: sim.guardar, pick: () => this.mudarSim({ guardar: !sim.guardar }) }, simGuardarTexto: previstos ? 'O planejado é ' + real(previstos) + ' por mês.' : 'Nenhuma caixinha com depósito planejado.', temCaixasSim: this.caixasAtivas().length > 0,
      extratoTitulo: maiusc(nomeMes(foco)) + ', dia a dia',
      extrato: [{ nome: 'Começa com', valor: real(p.ini), classe: 'marco' }, ...p.eventos.map((e) => ({ dia: String(+e.d.slice(8)).padStart(2, '0'), nome: e.nome, sim: e.sim, valor: (e.tipo === 'renda' ? '+ ' : '\u2212 ') + real(e.valor), classe: e.tipo === 'renda' ? 'entra' : '' })), ...(p.dia ? [{ nome: 'Gastos do dia a dia', valor: '\u2212 ' + real(p.dia) }] : []), { nome: 'Termina com', valor: real(p.fim), classe: 'marco' + (p.fim < 0 ? ' negativo' : '') }]
    };
  },
  veredito(p) {
    const mes = nomeMes(p.m);
    if (p.fim < 0) return 'Em ' + mes + ' faltam ' + real(-p.fim);
    if (p.menor.v < 0) return 'Em ' + mes + ' dá, mas aperta no dia ' + +p.menor.d.slice(8);
    return 'Em ' + mes + ' dá para pagar tudo';
  },
  /* Quando a antecipação começa a compensar: os meses que ficam sem a parcela e quanto se economiza. */
  alivio(i, h) {
    const m = h.ks.map((k) => mk(i.data) + k).sort((a, b) => a - b), a = m[0], b = m[m.length - 1], economia = cent(soma(h.ks, (k) => this.calc.valorDaParcela(i, k)) - h.valor);
    return (a === b ? 'Livra ' + nomeMes(a) + ' de ' + ano(a) : 'Livra de ' + nomeMes(a) + (ano(a) !== ano(b) ? ' de ' + ano(a) : '') + ' a ' + nomeMes(b) + ' de ' + ano(b)) + (economia > 0 ? ' e economiza ' + real(economia) : '') + '.';
  },
  formSimulacao(f) {
    const e = f.k === 'simular', renda = f.kind === 'renda';
    return {
      eSimular: e, pedeVezes: e && f.repete === 'parc', rotDataSim: renda ? 'Quando entra' : 'Quando sai',
      opRepete: e ? [['uma', 'Uma vez'], ['mes', 'Todo mês'], ...(renda ? [] : [['parc', 'Parcelado']])].map(([id, nome]) => ({ nome, on: f.repete === id, pick: () => this.muda({ repete: id }) })) : []
    };
  }
});

MODELOS.simulacao = `
<sc-if value="{{ em.telaSimulacao }}">
<sc-if value="{{ semSaldoSim }}"><div class="lembrete" role="note"><span>Sem o saldo da conta, a simulação começa do zero.</span><span class="lembrete-acoes"><button type="button" class="elo" onClick="{{ cadastrarSaldo }}">Cadastrar saldo</button></span></div></sc-if>
<ul class="fatos"><sc-for list="{{ fatos }}" as="x"><li class="folha"><h2>{{ x.nome }}</h2><b class="{{ x.classe }}">{{ x.valor }}</b><p class="nota">{{ x.nota }}</p></li></sc-for></ul>
<div class="sim-corpo">
<div class="sim-coluna">
<section class="folha bloco">
<h2>E se…</h2>
<p class="nota">Monte hipóteses e ligue ou desligue cada uma. Nada aqui muda suas contas de verdade.</p>
<div class="sim-botoes"><button type="button" class="botao linha" onClick="{{ novaEntrada }}">Entrar dinheiro</button><button type="button" class="botao linha" onClick="{{ simAntecipar }}">Antecipar parcelas</button><button type="button" class="botao linha" onClick="{{ novoGasto }}">Ter um gasto</button></div>
<sc-if value="{{ temHipotese }}"><ul class="hipoteses"><sc-for list="{{ hipoteses }}" as="h"><li class="{{ h.classe }}"><button type="button" class="hip" onClick="{{ h.editar }}"><span class="selo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ h.ic }}"></path></svg></span><span><b>{{ h.nome }}</b><small>{{ h.texto }}</small></span></button><button type="button" class="chave" role="switch" aria-checked="{{ h.on }}" aria-label="{{ h.ligarAlt }}" onClick="{{ h.ligar }}"><i></i></button><button type="button" class="fechar" aria-label="{{ h.tirarAlt }}" onClick="{{ h.tirar }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"></path></svg></button></li></sc-for></ul></sc-if>
<div class="sim-ligar"><div class="linha-chave"><span><b>Contar gastos do dia a dia</b><small>{{ simDiaTexto }}</small></span><button type="button" class="chave" role="switch" aria-checked="{{ simDia.on }}" aria-label="Contar gastos do dia a dia" onClick="{{ simDia.pick }}"><i></i></button></div>
<sc-if value="{{ temCaixasSim }}"><div class="linha-chave"><span><b>Contar depósitos nas caixinhas</b><small>{{ simGuardarTexto }}</small></span><button type="button" class="chave" role="switch" aria-checked="{{ simGuardar.on }}" aria-label="Contar depósitos nas caixinhas" onClick="{{ simGuardar.pick }}"><i></i></button></div></sc-if></div>
</section>
</div>
<div class="sim-coluna">
<section class="folha bloco">
<h2>Saldo no fim de cada mês</h2>
<p class="nota">Toque em um mês para ver o detalhe.</p>
<div class="colunas"><sc-for list="{{ mesesSim }}" as="b"><button type="button" class="coluna" aria-pressed="{{ b.on }}" aria-label="{{ b.alt }}" onClick="{{ b.abrir }}"><span class="cima" style="height: {{ topoS }}"><b>{{ b.rotPos }}</b><i class="sobe" style="height: {{ b.hPos }}"></i><sc-if value="{{ b.baseCima }}"><u style="bottom: {{ b.baseCima.y }}"></u></sc-if></span><span class="baixo" style="height: {{ baseS }}"><i class="desce" style="height: {{ b.hNeg }}"></i><b>{{ b.rotNeg }}</b><sc-if value="{{ b.baseBaixo }}"><u style="top: {{ b.baseBaixo.y }}"></u></sc-if></span><span class="rot">{{ b.mes }}</span></button></sc-for></div>
<sc-if value="{{ comparar }}"><div class="chaves"><span><i class="cheio"></i>Com a simulação</span><span><i class="antes"></i>Sem ela</span></div></sc-if>
</section>
<section class="folha bloco">
<h2>{{ extratoTitulo }}</h2>
<ul class="extrato"><sc-for list="{{ extrato }}" as="x"><li class="{{ x.classe }}"><span class="dia-ext">{{ x.dia }}</span><span>{{ x.nome }}<sc-if value="{{ x.sim }}"><em>simulado</em></sc-if></span><span class="num">{{ x.valor }}</span></li></sc-for></ul>
</section>
</div>
</div>
</sc-if>
`;

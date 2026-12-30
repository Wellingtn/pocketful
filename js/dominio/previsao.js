'use strict';
Object.assign(Calculo.prototype, {
  /* Um rascunho: as hipóteses ficam em sim.lista e são aplicadas sobre uma cópia dos lançamentos. Nada aqui altera os dados de verdade. */
  itensSimulados() {
    const s = this.dados, ativas = s.sim.lista.filter((h) => h.on), aPartir = (d) => (d < hoje() ? hoje() : d);
    let itens = s.itens;
    ativas.filter((h) => h.tipo === 'antecipar').forEach((h) => {
      itens = itens.map((i) => {
        if (i.id !== h.item) return i;
        const data = aPartir(h.data), ks = this.marcaveis(i, data).filter((k) => h.ks.includes(k)), cheio = soma(h.ks, (k) => this.valorDaParcela(i, k));
        return ks.length ? { ...i, pagas: { ...i.pagas, ...this.dividirValor(i, ks, h.valor * soma(ks, (k) => this.valorDaParcela(i, k)) / cheio, { data, naFatura: false, em: h.em, sim: true }) } } : i;
      });
    });
    return [...itens, ...ativas.filter((h) => h.tipo === 'lanc' && (h.repete !== 'uma' || h.data >= hoje())).map((h) => ({ id: h.id, kind: h.kind, tipo: h.repete === 'mes' ? 'fixa' : 'momento', nome: h.nome, valor: h.valor, cat: '', data: h.data, forma: 'pix', banco: '', parcelas: h.repete === 'parc' ? h.parcelas : 1, fim: null, criado: 0, pagas: {}, pagos: {}, sim: true }))];
  },
  /* Média do que foi gasto por mês em compras à vista, nos últimos três meses com lançamentos. */
  mediaDoDia() {
    const m0 = mk(hoje()), primeiro = Math.min(m0, ...this.dados.itens.map((i) => mk(i.data))), l = [1, 2, 3].map((d) => m0 - d).filter((m) => m >= primeiro).map((m) => this.tot(m).momento);
    return l.length ? cent(soma(l, (v) => v) / l.length) : 0;
  },
  /* Seis meses a partir de hoje: cada entrada e cada conta no dia em que o dinheiro se move. */
  projetar(simulada) {
    const { dados } = this, h = hoje(), m0 = mk(h), ultimo = m0 + 5, { sim } = dados, media = sim.diaADia ? this.mediaDoDia() : 0;
    let saldo = dados.saldo ? this.movimento(h).saldo : 0;
    /* Com a simulação, as mesmas contas rodam sobre uma cópia que inclui as hipóteses. */
    const calc = simulada ? new Calculo({ ...dados, itens: this.itensSimulados() }) : this, ev = {};
    const por = (d, valor, nome, tipo, simulado) => { if (mk(d) > ultimo) return; const k = d + nome + tipo + !!simulado; ev[k] = ev[k] || { d, valor: 0, nome, tipo, sim: !!simulado }; ev[k].valor = cent(ev[k].valor + valor); };
    for (let m = Math.min(m0, mk(dados.pagoDesde)) - 1; m <= ultimo; m++) calc.ocorr(m).forEach((x) => {
      const simulado = x.i.sim || !!(x.ante && x.ante.sim);
      if (x.i.kind === 'renda') { const d = iso(m, x.dia); if (d > h || (simulado && d === h)) por(d, x.valor, x.i.nome, 'renda', simulado); return; }
      const p = calc.situacaoDe(x), cartao = x.i.forma === 'credito' && !x.ante && dados.cartoes.find((c) => c.id === x.i.banco);
      if (p.pago && !simulado) return;
      const d = p.pago || p.naHora ? p.data : p.vence || iso(m + 1, 31);
      por(d < h ? h : d, x.valor, cartao ? 'Fatura ' + cartao.nome : x.ante ? 'Antecipação de ' + x.i.nome : x.i.nome, 'conta', simulado);
    });
    if (sim.guardar) dados.caixas.forEach((c) => { for (let m = Math.max(m0, c.inicio); m <= ultimo; m++) if (!c.feitos[m]) por(iso(m, 31), this.plano(c, m), 'Guardar em ' + c.nome, 'guarda'); });
    const todos = Object.values(ev).sort((a, b) => (a.d !== b.d ? (a.d < b.d ? -1 : 1) : a.tipo === 'renda' ? -1 : b.tipo === 'renda' ? 1 : b.valor - a.valor));
    return Array.from({ length: 6 }, (_, n) => {
      const m = m0 + n, l = todos.filter((e) => mk(e.d) === m), t = (tipo) => cent(soma(l.filter((e) => e.tipo === tipo), (e) => e.valor)), entra = t('renda'), contas = t('conta'), guarda = t('guarda');
      const dia = cent(n ? media : media * (diasNo(m) - +h.slice(8)) / diasNo(m)), r = { m, ini: saldo, entra, contas, guarda, dia, eventos: l, menor: { v: saldo, d: '' } };
      let v = saldo;
      l.filter((e) => e.tipo !== 'guarda').forEach((e) => { v = cent(v + (e.tipo === 'renda' ? e.valor : -e.valor)); if (v < r.menor.v) r.menor = { v, d: e.d }; });
      r.fim = saldo = cent(saldo + entra - contas - guarda - dia);
      return r;
    });
  }
});

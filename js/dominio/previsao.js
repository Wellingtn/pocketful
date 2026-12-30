'use strict';
Object.assign(Calculo.prototype, {
  /* O que ainda vai acontecer até o mês, no dia em que o dinheiro se move. É a única previsão do app: o painel e a simulação usam a mesma.
     O que está atrasado entra hoje; fatura sem vencimento, no fim do mês seguinte ao da compra. */
  eventos(ultimo, { guardar = true } = {}) {
    const h = hoje(), m0 = mk(h), l = this.abertos(ultimo).map((c) => {
      const d = c.naHora || c.kind === 'renda' ? c.data : c.vence || iso(c.mes + 1, 31);
      return { d: d < h ? h : d, valor: c.valor, nome: c.curto || c.nome, tipo: c.kind === 'renda' ? 'renda' : 'conta', sim: c.sim, semVencimento: c.kind === 'despesa' && !c.vence };
    });
    if (guardar) this.dados.caixas.filter((c) => !c.arquivada).forEach((c) => { for (let m = Math.max(m0, c.inicio); m <= ultimo; m++) if (!this.deposito(c, m)) l.push({ d: iso(m, 31), valor: this.plano(c, m), nome: 'Guardar em ' + c.nome, tipo: 'guarda', sim: false }); });
    return l.filter((e) => mk(e.d) <= ultimo && e.valor > 0);
  },
  /* Saldo previsto: o de hoje, mais o que falta receber, menos contas e depósitos planejados até a data. */
  previsto(ate) {
    const l = this.eventos(mk(ate)), vale = l.filter((e) => e.d <= ate);
    return { saldo: cent(this.saldoHoje().saldo + soma(vale, (e) => (e.tipo === 'renda' ? e.valor : -e.valor))), semVencimento: l.some((e) => e.semVencimento) };
  },
  /* Um rascunho: as hipóteses ficam em sim.lista e são aplicadas sobre uma cópia dos lançamentos. Nada aqui altera os dados de verdade. */
  itensSimulados() {
    const s = this.dados, ativas = s.sim.lista.filter((h) => h.on), aPartir = (d) => (d < hoje() ? hoje() : d);
    let itens = s.itens;
    ativas.filter((h) => h.tipo === 'antecipar').forEach((h) => {
      itens = itens.map((i) => {
        if (i.id !== h.item) return i;
        const data = aPartir(h.data), ks = this.marcaveis(i, data).filter((k) => h.ks.includes(k)), cheio = soma(h.ks, (k) => this.valorDaParcela(i, k));
        return ks.length ? { ...i, pagas: { ...i.pagas, ...this.dividirValor(i, ks, cent(h.valor * soma(ks, (k) => this.valorDaParcela(i, k)) / cheio), { data, naFatura: false, em: h.em, sim: true }) } } : i;
      });
    });
    return [...itens, ...ativas.filter((h) => h.tipo === 'lanc' && (h.repete !== 'uma' || h.data >= hoje())).map((h) => ({ id: h.id, kind: h.kind, tipo: h.repete === 'mes' ? 'fixa' : 'momento', nome: h.nome, valor: h.valor, cat: '', data: h.data, forma: 'pix', banco: '', parcelas: h.repete === 'parc' ? h.parcelas : 1, fim: null, criado: 0, pagas: {}, pendentes: {}, sim: true }))];
  },
  /* Média do que foi gasto por mês em compras à vista, nos últimos três meses com lançamentos. */
  mediaDoDia() {
    const m0 = mk(hoje()), primeiro = Math.min(m0, ...this.dados.itens.map((i) => mk(i.data))), l = [1, 2, 3].map((d) => m0 - d).filter((m) => m >= primeiro).map((m) => this.tot(m).momento);
    return l.length ? cent(soma(l, (v) => v) / l.length) : 0;
  },
  /* Seis meses a partir de hoje. Com a simulação, as mesmas contas rodam sobre uma cópia que inclui as hipóteses. */
  projetar(simulada, { diaADia, guardar } = this.dados.sim) {
    const h = hoje(), m0 = mk(h), ultimo = m0 + 5, media = diaADia ? this.mediaDoDia() : 0, calc = simulada ? new Calculo({ ...this.dados, itens: this.itensSimulados() }) : this, juntos = {};
    calc.eventos(ultimo, { guardar }).forEach((e) => { const k = e.d + e.nome + e.tipo + e.sim; juntos[k] = juntos[k] ? { ...juntos[k], valor: cent(juntos[k].valor + e.valor) } : e; });
    const todos = Object.values(juntos).sort((a, b) => (a.d !== b.d ? (a.d < b.d ? -1 : 1) : a.tipo === 'renda' ? -1 : b.tipo === 'renda' ? 1 : b.valor - a.valor));
    let saldo = this.dados.saldo ? this.saldoHoje().saldo : 0;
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

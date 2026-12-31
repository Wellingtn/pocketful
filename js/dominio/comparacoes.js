'use strict';
/* Comparar períodos: um mês com outro, os últimos meses com os anteriores, um ano com o outro.
   Médias e tendências usam só meses terminados: o que está em andamento ainda não tem todas as compras e pareceria sempre mais barato. */
Object.assign(Calculo.prototype, {
  primeiroMes() { return this.dados.itens.length ? Math.min(...this.dados.itens.map((i) => mk(i.data))) : null; },
  mesesFechados() { const de = this.primeiroMes(), ate = mk(hoje()) - 1; return de === null || de > ate ? [] : Array.from({ length: ate - de + 1 }, (_, k) => de + k); },
  somaDosMeses(l) {
    const r = { renda: 0, desp: 0, res: 0, guard: 0, cats: {} };
    l.forEach((m) => { const T = this.tot(m); ['renda', 'desp', 'res', 'guard'].forEach((k) => { r[k] = cent(r[k] + T[k]); }); Object.entries(this.porCat(T.d)).forEach(([k, v]) => { r.cats[k] = cent((r.cats[k] || 0) + v); }); });
    return r;
  },
  /* Dois grupos de meses, categoria por categoria, da que mais mudou à que menos mudou. */
  comparar(la, lb) {
    const a = this.somaDosMeses(la), b = this.somaDosMeses(lb);
    return { a, b, cats: [...new Set([...Object.keys(a.cats), ...Object.keys(b.cats)])].map((cat) => { const x = a.cats[cat] || 0, y = b.cats[cat] || 0; return { cat, a: x, b: y, dif: cent(x - y) }; }).sort((x, y) => Math.abs(y.dif) - Math.abs(x.dif) || y.a - x.a) };
  },
  /* Os últimos meses terminados contra os que vieram antes: três e três, ou menos quando ainda não há seis. */
  tendencia() {
    const l = this.mesesFechados(), k = Math.min(3, Math.floor(l.length / 2));
    return k ? { k, depois: l.slice(-k), antes: l.slice(-2 * k, -k), ...this.comparar(l.slice(-k), l.slice(-2 * k, -k)) } : null;
  },
  /* Um ano contra o anterior, só nos meses que existem e já terminaram nos dois. */
  anoContraAno(a) {
    const l = this.mesesFechados(), de = Math.max(a * 12, l.length ? l[0] + 12 : Infinity), ate = Math.min(a * 12 + 11, l.length ? l[l.length - 1] : -1);
    if (de > ate) return null;
    const meses = Array.from({ length: ate - de + 1 }, (_, k) => de + k);
    return { ano: a, de, ate, meses, ...this.comparar(meses, meses.map((m) => m - 12)) };
  },
  anosComparaveis() { const l = this.mesesFechados(); return l.length < 13 ? [] : Array.from({ length: ano(l[l.length - 1]) - ano(l[0] + 12) + 1 }, (_, k) => ano(l[l.length - 1]) - k); }
});

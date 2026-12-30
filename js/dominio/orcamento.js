'use strict';
/* Orçamento: quanto a pessoa quer gastar por categoria em cada mês. Um limite não é uma despesa; ele só é comparado com o que foi lançado.
   Cada categoria guarda uma lista de limites, com o mês em que começam e, se for o caso, o mês em que acabam. Vale o último que cobre o mês. */
const PERTO_DO_LIMITE = 0.8;
Object.assign(Calculo.prototype, {
  limiteDe(cat, m) {
    let v = 0;
    (this.dados.orcamento[cat] || []).forEach((l) => { if (m >= l.de && (l.ate === null || m <= l.ate)) v = l.valor; });
    return v;
  },
  /* Conta tudo o que está lançado no mês, pago ou não: o que ainda vai vencer já está comprometido.
     Categoria que só tem conta fixa, como o aluguel, encosta no limite todo mês; isso é esperado, então só avisa se passar. */
  orcamentoDoMes(m) {
    const T = this.tot(m), agora = this.porCat(T.d), fixo = this.porCat(T.d.filter((x) => x.g === 'fixa')), antes = this.porCat(this.tot(m - 1).d), nomes = this.dados.cats.filter((c) => c.kind === 'despesa').map((c) => c.nome);
    const linhas = nomes.map((cat) => { const limite = this.limiteDe(cat, m), gasto = agora[cat] || 0; return { cat, limite, gasto, antes: antes[cat] || 0, resta: cent(limite - gasto), parte: limite ? gasto / limite : 0, estado: !limite ? 'livre' : gasto > limite ? 'passou' : gasto >= limite * PERTO_DO_LIMITE && gasto !== fixo[cat] ? 'perto' : 'ok' }; });
    const com = linhas.filter((l) => l.limite).sort((a, b) => b.parte - a.parte || b.limite - a.limite), sem = linhas.filter((l) => !l.limite && l.gasto).sort((a, b) => b.gasto - a.gasto), limite = cent(soma(com, (l) => l.limite)), gasto = cent(soma(com, (l) => l.gasto));
    return { com, sem, limite, gasto, resta: cent(limite - gasto), parte: limite ? gasto / limite : 0, fora: cent(soma(sem, (l) => l.gasto)) };
  },
  /* Média dos três meses anteriores com despesas, arredondada para cima até um número fácil de lembrar. */
  sugestaoDeLimite(cat, m) {
    const l = [1, 2, 3].map((d) => this.tot(m - d)).filter((t) => t.desp).map((t) => this.porCat(t.d)[cat] || 0), media = l.length ? soma(l, (v) => v) / l.length : 0, passo = media >= 1000 ? 50 : media >= 100 ? 10 : 5;
    return media ? Math.ceil(cent(media) / passo) * passo : 0;
  },
  /* Troca o limite dali em diante, ou só em um mês. Limites do futuro que o novo cobre deixam de valer. */
  comLimite(cat, m, valor, soEste) {
    const l = this.dados.orcamento[cat] || [], novo = { de: m, ate: soEste ? m : null, valor };
    const outros = soEste ? l.filter((x) => !(x.de === m && x.ate === m)) : l.filter((x) => x.de < m).map((x) => (x.ate === null || x.ate >= m ? { ...x, ate: m - 1 } : x));
    return { ...this.dados.orcamento, [cat]: [...outros, novo] };
  },
  semLimite(cat, m) {
    const { [cat]: l = [], ...resto } = this.dados.orcamento, fica = l.filter((x) => x.de < m).map((x) => (x.ate === null || x.ate >= m ? { ...x, ate: m - 1 } : x));
    return fica.length ? { ...resto, [cat]: fica } : resto;
  }
});

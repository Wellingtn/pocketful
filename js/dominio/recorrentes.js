'use strict';
/* O que se repete. Uma conta fixa que mudou de valor tem vários pedaços; aqui ela é uma só, do primeiro ao último. */
Object.assign(Calculo.prototype, {
  /* Cada conta fixa é a lista dos pedaços dela, em ordem. */
  recorrentes() {
    const vistos = new Set();
    return this.dados.itens.filter((i) => i.tipo === 'fixa' && !i.arquivado).map((i) => (vistos.has(i.id) ? null : this.cadeia(i))).filter((l) => l && !vistos.has(l[0].id) && (l.forEach((i) => vistos.add(i.id)), true));
  },
  pedacoEm(l, m) { return l.find((i) => mk(i.data) <= m && (i.fim === null || m <= i.fim)) || null; },
  /* Um mês da conta: feito, previsto, atraso ou pausa. Nada quando ela não existe naquele mês. */
  mesDaFixa(l, m) {
    const x = this.ocorr(m).find((o) => o.g === 'fixa' && l.some((i) => i.id === o.i.id)), i = this.pedacoEm(l, m);
    if (x) { const p = this.situacaoDe(x); return { m, x, i: x.i, d: iso(m, x.dia), valor: x.valor, vence: p.vence, estado: p.pago ? 'feito' : p.vencida ? 'atraso' : 'previsto' }; }
    return i && this.emPausa(i, m) ? { m, i, d: iso(m, +i.data.slice(8)), valor: i.valor, estado: 'pausa' } : null;
  },
  /* Os meses em aberto que já passaram, e todos os de agora em diante, menos os que já aconteceram. */
  proximosDaFixa(l, quantos) {
    const m0 = mk(hoje()), ini = mk(l[0].data), r = [];
    for (let m = Math.min(ini, m0); m < Math.max(m0, ini) + quantos; m++) { const x = this.mesDaFixa(l, m); if (x && (m < m0 ? x.estado === 'atraso' : x.estado !== 'feito')) r.push(x); }
    return r;
  },
  /* O primeiro mês em aberto deste em diante. É dele que partem editar, pausar e encerrar. */
  proximaDaFixa(l) {
    const de = Math.max(mk(hoje()), mk(l[0].data));
    for (let m = de; m <= de + 36; m++) { const x = this.mesDaFixa(l, m); if (x && (x.estado === 'previsto' || x.estado === 'atraso')) return x; }
    return null;
  },
  /* O que já foi pago ou recebido, do mais novo ao mais antigo, com o valor de verdade. */
  historicoDaFixa(l) {
    const ids = l.map((i) => i.id), chaves = this.dados.movimentos.flatMap((v) => (v.tipo === 'estorno' ? [] : [v, ...(v.alvos || [])]).filter((a) => ids.includes(a.item)).map((a) => +a.chave));
    return [...new Set(chaves)].sort((a, b) => b - a).map((m) => this.mesDaFixa(l, m)).filter((x) => x && x.estado === 'feito');
  },
  /* A pausa em aberto pode ter começado em um pedaço anterior ao último. */
  pausadaDesde(l) {
    let de = null;
    for (const i of [...l].reverse()) { const p = i.pausas.find((x) => x.ate === null); if (!p) break; de = p.de; }
    return de;
  },
  /* Uma conta fixa com o mesmo nome que ainda vale ou está pausada. Serve para avisar antes de cadastrar duas vezes. */
  fixaIgual(kind, nome, menos) {
    const chave = semAcento(nome.trim());
    return this.recorrentes().find((l) => { const i = l[l.length - 1]; return i.kind === kind && semAcento(i.nome.trim()) === chave && (i.fim === null || i.fim >= mk(hoje())) && !l.some((x) => x.id === menos); }) || null;
  },

  /* ---------- Mudanças. Devolvem os itens novos; o que já aconteceu está nos movimentos e não muda. ---------- */
  /* De que mês em diante uma ação vale. Com um valor novo marcado para o futuro, ainda dá para agir antes dele. */
  inicioDaAcao(l, m) { const ult = mk(l[l.length - 1].data); return Math.max(m, Math.min(ult, Math.max(mk(hoje()), mk(l[0].data)))); },
  trocarPedacos(l, f) { return this.dados.itens.flatMap((i) => (l.includes(i) ? f(i) : [i])); },
  pausarFixa(l, m) { return this.trocarPedacos(l, (i) => [i.fim !== null && i.fim < m && i !== l[l.length - 1] ? i : { ...i, pausas: [...i.pausas, { de: Math.max(m, mk(i.data)), ate: null }] }]); },
  /* O pedaço que vale no mês termina antes dele. Os que viriam depois saem; se algum já teve pagamento, fica guardado só para o histórico. */
  encerrarFixa(l, m) {
    const n = Math.max(0, l.filter((i) => mk(i.data) <= m).length - 1), usado = (i) => this.dados.movimentos.some((v) => v.item === i.id || (v.alvos || []).some((a) => a.item === i.id));
    return this.trocarPedacos(l, (i) => { const k = l.indexOf(i); return k < n ? [i] : k > n ? (usado(i) ? [{ ...i, arquivado: true }] : []) : [{ ...i, fim: i.fim === null ? m - 1 : Math.min(i.fim, m - 1), segue: undefined }]; });
  },
  retomarFixa(l, de) {
    return this.trocarPedacos(l, (i) => {
      const pausas = i.pausas.map((p) => (p.ate === null ? { ...p, ate: de - 1 } : p)).filter((p) => p.ate >= p.de);
      return [i !== l[l.length - 1] ? { ...i, pausas } : { ...i, fim: null, segue: undefined, pausas: i.fim !== null && i.fim < de - 1 ? [...pausas, { de: i.fim + 1, ate: de - 1 }] : pausas }];
    });
  },
  pularMes(l, m) { const alvo = this.pedacoEm(l, m); return this.trocarPedacos(l, (i) => [i === alvo ? { ...i, pausas: [...i.pausas, { de: m, ate: m }] } : i]); },
  /* Tira um mês só da pausa: o que vem antes e depois dele continua pausado. */
  naoPularMes(l, m) {
    return this.trocarPedacos(l, (i) => [{ ...i, pausas: i.pausas.flatMap((p) => (m < p.de || (p.ate !== null && m > p.ate) ? [p] : [{ de: p.de, ate: m - 1 }, { de: m + 1, ate: p.ate }].filter((x) => x.ate === null || x.ate >= x.de))) }]);
  }
});

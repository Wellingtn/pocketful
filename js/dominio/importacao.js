'use strict';
/* Importar extrato: o que cada linha é, e o que ela vira. A regra é não contar o mesmo dinheiro duas vezes. */
/* Palavras que aparecem em qualquer extrato e não dizem de quem é o gasto. */
const PALAVRAS_DE_BANCO = new Set('pix ted doc compra compras debito credito cartao pagamento pagto pgto transferencia transf enviada enviado recebida recebido conta banco boleto automatico visa mastercard master elo ltda eireli para dos das com loja lojas brasil servicos comercio parcela aut deb cred cta trf ref sao rua ltd via'.split(' '));
const palavrasDe = (t) => semAcento(t).split(/[^a-z0-9]+/).filter((p) => p.length > 2 && !/^\d+$/.test(p) && !PALAVRAS_DE_BANCO.has(p));
const mesmaPalavra = (p, q) => p === q || (p.length > 5 && q.length > 5 && (p.startsWith(q) || q.startsWith(p)));
/* Pistas de categoria, pelo ícone dela: funciona mesmo que a pessoa tenha mudado o nome. */
const PISTAS = [
  ['Assinaturas', /netflix|spotify|prime video|amazon ?prime|disney|hbo|globoplay|deezer|youtube|icloud|google one|assinatura/], ['Video game', /steam|playstation|\bpsn\b|xbox|nintendo|epic games|riot/],
  ['Restaurante', /ifood|rappi|restaurante|lanch|pizza|burg(u|er)|padaria|cafe\b|cafeteria|churrasc|sushi|bar e|sorvet|mcdonald|subway/], ['Mercado', /mercado(?! ?(livre|pago))|supermerc|atacad|hortifrut|sacolao|carrefour|assai|acougue|mercearia/],
  ['Transporte', /\buber\b|\b99 ?(app|pop|taxi)|posto|combust|gasolin|shell|ipiranga|estaciona|pedagio|sem parar|metro\b|onibus|passagem/], ['Saúde', /farma|drogari|drogasil|hospital|clinica|laborat|dentista|medic|unimed|psicol/],
  ['Contas', /energia|eletric|\bluz\b|saneamento|\bagua\b|internet|\bclaro\b|\bvivo\b|\btim\b|\boi\b|telefon|\bgas\b|iptu|ipva|tarifa|anuidade/], ['Moradia', /aluguel|condomin|imobiliari/], ['Lazer', /cinema|cinemark|ingresso|teatro|show\b|hotel|airbnb|booking/], ['Salário', /salario|folha|provento|remunera|vencimentos/]
];
const PAGA_FATURA = /(pagamento|pagto|pgto|pag|debito aut\w*)\b.*\b(fatura|cartao|cartoes)|\bfatura\b.*\b(paga|cartao|credito)|^pagamento (recebido|efetuado|on ?line)/, GUARDA = /\b(aplicacao|aplic|resgate|rdb|cdb|poupanca|caixinha|cofrinho|investimento)\b/;
Object.assign(Calculo.prototype, {
  /* Um extrato repete os mesmos nomes centenas de vezes, então as palavras de cada um são separadas uma vez só. */
  palavras(t) { this.lidas = this.lidas || new Map(); if (!this.lidas.has(t)) this.lidas.set(t, palavrasDe(t)); return this.lidas.get(t); },
  nomesParecidos(a, b) { const l = this.palavras(b); return this.palavras(a).some((p) => l.some((q) => mesmaPalavra(p, q))); },
  /* O que a pessoa já usou: a categoria mais recente de cada nome e de cada palavra. */
  costumes(kind) {
    this.habitos = this.habitos || {};
    if (!this.habitos[kind]) {
      const nomes = new Map(), termos = new Map();
      this.dados.itens.filter((i) => i.kind === kind).sort((a, b) => (a.data < b.data ? 1 : -1)).forEach((i, ordem) => { const u = { cat: i.cat, ordem }, n = semAcento(i.nome); if (!nomes.has(n)) { nomes.set(n, u); this.palavras(i.nome).forEach((p) => { if (!termos.has(p)) termos.set(p, u); }); } });
      this.habitos[kind] = { nomes, termos: [...termos], vistos: new Map() };
    }
    return this.habitos[kind];
  },
  costumeDe(nome, kind) {
    const { nomes, termos, vistos } = this.costumes(kind), n = semAcento(nome);
    if (nomes.has(n)) return nomes.get(n);
    if (!vistos.has(n)) { const l = this.palavras(nome); vistos.set(n, l.length ? termos.filter(([q]) => l.some((p) => mesmaPalavra(p, q))).map(([, u]) => u).sort((a, b) => a.ordem - b.ordem)[0] || null : null); }
    return vistos.get(n);
  },
  /* O que já está no app perto do período e pode ser a mesma coisa que uma linha. No cartão, só as compras dele; na conta, o que passa por ela. */
  parecidosComExtrato(de, ate, { tipo, banco }) {
    const r = [], noCartao = tipo === 'cartao', dia = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8)) / 864e5, por = (lado, valor, datas, nome, mais) => r.push({ lado, valor, datas, dias: datas.map(dia), nome, ...mais });
    for (let m = mk(de) - 1; m <= mk(ate) + 1; m++) this.ocorr(m).forEach((x) => {
      const credito = x.i.kind === 'despesa' && x.i.forma === 'credito', avulso = x.feito && x.feito.tipo === 'pagamento';
      if (x.estorno || (noCartao ? !credito || (banco && x.i.banco && x.i.banco !== banco) || (x.ante && !x.ante.naFatura) : credito && !avulso)) return;
      por(x.i.kind === 'renda' ? 1 : -1, x.valor, [iso(m, x.dia), ...(avulso || (x.feito && x.feito.tipo === 'receita') ? [x.feito.data] : [])], x.i.nome, { x, aberto: !noCartao && !x.feito, sozinho: !!x.feito && x.feito.id.startsWith('auto:') && x.g === 'fixa' });
    });
    const caixa = (v) => (this.dados.caixas.find((c) => c.id === v.caixa) || { nome: 'caixinha' }).nome;
    this.dados.movimentos.forEach((v) => {
      if (v.tipo === 'estorno' && (noCartao ? v.destino === 'fatura' && v.cartao === banco : v.destino === 'conta')) por(1, v.valor, [v.data], 'estorno');
      if (noCartao) return;
      if (v.tipo === 'fatura') por(-1, v.valor, [v.data], 'pagamento da fatura');
      if (v.tipo === 'deposito') por(-1, v.valor, [v.data], 'depósito em ' + caixa(v));
      if (v.tipo === 'retirada' && v.destino === 'conta') por(1, v.valor, [v.data], 'retirada de ' + caixa(v));
    });
    return r;
  },
  /* Dá um destino para cada linha: adicionar, marcar como paga uma conta que já existia, ou deixar de fora. Cada coisa do app casa com uma linha só,
     então dois gastos iguais no mesmo dia não se confundem com um. */
  casarExtrato(linhas, origem) {
    if (!linhas.length) return [];
    const datas = linhas.map((l) => l.data).sort(), cand = this.parecidosComExtrato(datas[0], datas[datas.length - 1], origem), pares = [], usadas = new Map(), usados = new Set(), dia = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8)) / 864e5;
    /* Só interessa o que está a até dez dias, então as coisas do app ficam guardadas por dia. */
    const porDia = new Map();
    cand.forEach((c, j) => new Set(c.dias).forEach((d) => { if (!porDia.has(d)) porDia.set(d, []); porDia.get(d).push(j); }));
    linhas.forEach((l, i) => {
      const quando = dia(l.data), v = Math.abs(l.valor), lado = Math.sign(l.valor), perto10 = new Map();
      for (let n = 0; n <= 10; n++) [quando - n, quando + n].forEach((d) => (porDia.get(d) || []).forEach((j) => { if (!perto10.has(j)) perto10.set(j, n); }));
      perto10.forEach((longe, j) => {
        const c = cand[j];
        if (c.lado !== lado) return;
        const igual = cent(v - c.valor) === 0, perto = Math.abs(v - c.valor) <= c.valor * 0.25;
        if (!igual && !(perto && (c.aberto || (c.sozinho && longe <= 5)))) return;
        const nome = this.nomesParecidos(l.bruto, c.nome);
        if (igual ? c.aberto || longe <= 3 : nome) pares.push({ i, j, nota: longe + (igual ? 0 : 20) + (nome ? 0 : 5) });
      });
    });
    pares.sort((a, b) => a.nota - b.nota || a.i - b.i).forEach(({ i, j }) => { if (!usadas.has(i) && !usados.has(j)) { usadas.set(i, cand[j]); usados.add(j); } });
    return linhas.map((l, i) => {
      const c = usadas.get(i), renda = l.valor > 0, texto = semAcento(l.bruto), base = { ...l, kind: renda ? 'renda' : 'despesa', alvo: null }, fora = (grupo, motivo) => ({ ...base, grupo, acao: 'fora', motivo }), noCartao = origem.tipo === 'cartao';
      if (c && (c.aberto || (c.sozinho && cent(Math.abs(l.valor) - c.valor) !== 0))) return { ...base, grupo: 'espera', acao: 'quita', alvo: { item: c.x.i.id, chave: c.x.chave, previsto: c.x.previsto, nome: c.nome, mes: c.x.m }, motivo: c.aberto ? 'Marca ' + c.nome + ' de ' + nomeMes(c.x.m) + ' como ' + (renda ? 'recebido' : 'pago') : 'Corrige o valor de ' + c.nome + ' de ' + nomeMes(c.x.m), previsto: cent(Math.abs(l.valor) - c.valor) ? c.valor : null };
      if (c) return fora('repetido', 'Já está no app: ' + c.nome + ', ' + diaMes(c.datas[c.datas.length - 1]));
      if (PAGA_FATURA.test(texto) && (renda === noCartao)) return fora('ignorado', noCartao ? 'Parece o pagamento da fatura, que não é uma compra' : 'Parece pagamento de fatura. As compras já contam no cartão');
      if (noCartao && renda) return fora('ignorado', 'Parece estorno. Registre na própria compra, em Estornar');
      if (!noCartao && GUARDA.test(texto) && !/rendimento/.test(texto)) return fora('ignorado', renda ? 'Parece resgate. Registre na caixinha, em Retirar dinheiro' : 'Parece dinheiro guardado. Registre na caixinha');
      return { ...base, grupo: 'novo', acao: 'novo', motivo: '' };
    });
  },
  /* Categoria: a que veio no arquivo, a que a pessoa já usou para o mesmo nome, ou uma pista na descrição. certa diz se vale confiar. */
  categoriaDoExtrato({ bruto, nome, cat, kind }) {
    const cats = this.dados.cats.filter((c) => c.kind === kind), daqui = (n) => cats.find((c) => semAcento(c.nome) === semAcento(n));
    const doArquivo = cat && daqui(cat), usado = this.costumeDe(nome, kind), pista = PISTAS.find(([ic, f]) => f.test(semAcento(bruto)) && cats.some((c) => c.ic === ic));
    if (doArquivo) return { cat: doArquivo.nome, certa: true };
    if (usado && daqui(usado.cat)) return { cat: usado.cat, certa: true };
    if (pista) return { cat: cats.find((c) => c.ic === pista[0]).nome, certa: true };
    return { cat: (cats.find((c) => c.ic === (kind === 'renda' ? 'etiqueta' : 'Compras')) || cats[0] || { nome: 'Outros' }).nome, certa: false };
  },
  /* Os lançamentos e movimentos de uma importação. Todos levam o mesmo lote, para dar para desfazer tudo depois.
     O que é do mesmo dia do saldo informado já estava nele: o instante zero diz isso. */
  montarImportacao(linhas, { tipo, banco }, lote) {
    const { saldo } = this.dados, itens = [], movimentos = [], trocados = new Set(), forma = (t) => (/\bpix\b/.test(t) ? 'pix' : /debito|compra|cartao/.test(t) ? 'debito' : 'pix');
    linhas.forEach((l, n) => {
      const valor = Math.abs(l.valor), id = lote.toString(36) + n.toString(36);
      if (l.acao === 'novo') itens.push({ id: 'i' + id, kind: l.kind, tipo: 'momento', nome: l.nome, valor, cat: l.cat, data: l.data, ...(l.kind === 'renda' ? { forma: 'pix', banco: '' } : { forma: tipo === 'cartao' ? 'credito' : forma(semAcento(l.bruto)), banco }), parcelas: 1, fim: null, criado: 0, pagas: {}, pendentes: {}, pausas: [], lote });
      if (l.acao === 'quita') {
        const { item, chave, previsto } = l.alvo, velho = this.feito(item, chave);
        if (velho) trocados.add(velho.v.id);
        movimentos.push({ id: 'm' + id, tipo: l.kind === 'renda' ? 'receita' : 'pagamento', item, chave, valor, data: l.data, origem: 'conta', nota: '', em: saldo && l.data === saldo.data ? 0 : lote, lote, ...(valor === previsto ? {} : { previsto }) });
      }
    });
    return { itens: [...this.dados.itens, ...itens], movimentos: [...this.dados.movimentos.filter((v) => !trocados.has(v.id)), ...movimentos] };
  },
  /* As importações que ainda têm algo aqui, da mais nova à mais antiga. */
  lotes() {
    const r = new Map();
    [...this.dados.itens, ...this.dados.movimentos].forEach((x) => { if (x.lote) r.set(x.lote, (r.get(x.lote) || 0) + 1); });
    return [...r].map(([lote, n]) => ({ lote, n })).sort((a, b) => b.lote - a.lote);
  },
  semLote(lote) {
    const ids = new Set(this.dados.itens.filter((i) => i.lote === lote).map((i) => i.id));
    return { itens: this.dados.itens.filter((i) => !ids.has(i.id)), movimentos: this.dados.movimentos.filter((v) => v.lote !== lote && !ids.has(v.item)).map((v) => (v.alvos ? { ...v, alvos: v.alvos.filter((a) => !ids.has(a.item)) } : v)) };
  }
});

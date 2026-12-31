'use strict';
/* Ações que mudam os dados. Cada janela tem a sua, chamada por salvar(). Os valores chegam já lidos do que foi digitado. */
Object.assign(App.prototype, {
  salvar() {
    const f = this.state.f, erro = (t) => this.setState({ erro: t });
    const acao = { renda: 'salvarItem', despesa: 'salvarItem', cartao: 'salvarCartao', caixa: 'salvarCaixa', valor: 'salvarValor', categoria: 'salvarCategoria', antecipar: 'salvarAntecipacao', pagar: 'salvarPagamento', deposito: 'salvarDeposito', retirar: 'salvarRetirada', excluir: 'salvarExclusao', simular: 'salvarSimulacao', moeda: 'trocarMoeda', saldo: 'salvarSaldo', limite: 'salvarLimite', linhaImp: 'salvarLinhaDoExtrato', apagar: 'apagarTudo' }[f.k];
    if (!acao) return;
    if ('nome' in f && !f.nome.trim()) return erro('Escreva um nome para salvar.');
    this[acao](f, lerValor(f.valor || ''), erro);
  },

  /* ---------- Lançamentos ---------- */
  salvarItem(f, valor, erro) {
    const s = this.state;
    if (!valor) return erro('Informe um valor maior que zero.');
    if (!dataReal(f.data)) return erro('Escolha uma data entre 2000 e 2099.');
    const cat = f.cat === '__nova' ? f.novaCat.trim() : f.cat, parcelado = f.k === 'despesa' && f.tipo === 'momento' && f.modo === 'parc', parcelas = parcelado ? parseInt(f.parc, 10) : 1;
    if (!cat) return erro('Dê um nome para a nova categoria.');
    if (parcelado && !(parcelas >= 2)) return erro('Informe em quantos meses foi parcelado, a partir de 2.');
    if (parcelado && !podeParcelar(f.forma)) return erro('Compra parcelada só pode ser no Pix ou no crédito.');
    if (f.k === 'despesa' && temBanco(f.forma) && this.cartoesAtivos().length && !s.cartoes.some((c) => c.id === f.banco)) return erro('Escolha o banco.');
    if (parcelas > 120) return erro('O limite é de 120 parcelas.');
    const novo = { id: f.id || novoId('i'), kind: f.k, tipo: f.tipo, nome: f.nome.trim(), valor, cat, data: f.data, ...conferirPagamento({ kind: f.k, forma: f.forma, banco: f.banco }), parcelas, fim: null, criado: Date.now(), pagas: {}, pendentes: {}, pausas: [] };
    const cats = this.categorias(f.k).includes(cat) ? s.cats : [...s.cats, { kind: f.k, nome: cat, ic: 'etiqueta' }], nome = f.k === 'renda' ? 'Renda' : 'Despesa';
    const recusa = f.id && this.recusaDaCompra(s.itens.find((x) => x.id === f.id), novo);
    if (recusa) return erro(recusa);
    /* A mesma conta fixa duas vezes quase sempre é engano. Avisa uma vez, e quem quiser as duas confirma. */
    const velho = f.id && s.itens.find((x) => x.id === f.id), chaveNome = semAcento(f.nome.trim()), igual = f.tipo === 'fixa' && f.repete !== chaveNome && !(velho && velho.tipo === 'fixa' && semAcento(velho.nome.trim()) === chaveNome) && this.calc.fixaIgual(f.k, f.nome, f.id);
    if (igual) { const i = igual[igual.length - 1], parou = this.calc.pausadaDesde(igual); return this.setState({ f: { ...f, repete: chaveNome }, erro: 'Já existe ' + i.nome + ' como ' + (f.k === 'renda' ? 'renda' : 'despesa') + ' fixa, ' + (parou === null ? 'todo dia ' + +i.data.slice(8) + '.' : 'pausada desde ' + nomeMes(parou) + '. Você pode retomar em Fixas e parcelas.') + ' Se forem duas contas diferentes, salve mesmo assim.' }); }
    if (f.id) { const { itens, movimentos, aviso } = this.trocarItem(s.itens.find((x) => x.id === f.id), novo, f.m); return this.avisa(nome + ' atualizada' + (aviso ? '. ' + aviso : ''), { itens, movimentos, cats }, true); }
    let movimentos = s.movimentos;
    if (f.k === 'despesa') {
      const pago = f.pago === undefined ? this.pagoPadrao(f) : f.pago, sozinho = this.pagoPadrao(f), chave = String(mk(f.data)), parte = this.calc.valorDaParcela(novo, 0), falta = pago ? this.calc.faltaNaCaixa(f.origem, parte) : '';
      if (falta) return erro(falta);
      if (!pago && sozinho) novo.pendentes = { [chave]: true };
      else if (pago && !(sozinho && f.origem === 'conta')) movimentos = [...movimentos, { id: novoId('m'), tipo: 'pagamento', item: novo.id, chave, valor: parte, data: f.data > hoje() ? hoje() : f.data, ...this.origemDe(f), em: Date.now() }];
    }
    const itens = [...s.itens, novo];
    this.avisa(nome + ' adicionada' + (f.k === 'despesa' ? this.avisoDeLimite({ ...s, itens, movimentos, cats }, cat, mk(f.data)) : ''), { itens, movimentos, cats, mes: mk(f.data) });
  },
  /* O total e o número de parcelas não podem contradizer o que já foi pago. */
  recusaDaCompra(velho, novo) {
    if (velho.parcelas === 1 || novo.parcelas === 1 || velho.tipo !== novo.tipo) return '';
    const l = this.calc.quitadas(velho), pago = cent(soma(l, (q) => q.v)), ultima = Math.max(0, ...l.map((q) => q.n + 1)), br = dinheiro.formato.format(pago);
    if (novo.valor < pago) return 'Já foram quitados ' + br + ' desta compra. O total não pode ser menor.';
    if (novo.parcelas < ultima) return 'A parcela ' + ultima + ' já foi paga, então são pelo menos ' + ultima + '.';
    return l.length >= novo.parcelas && novo.valor !== pago ? 'Todas as parcelas já foram pagas, somando ' + br + '. Para mudar o valor, mude os pagamentos.' : '';
  },
  origemDe(f) { return { origem: f.origem, nota: f.origem === 'outros' ? f.nota.trim() : '' }; },
  /* Troca um item preservando o que já aconteceu. Compra única à vista é um fato só, então o pagamento acompanha a correção. */
  trocarItem(velho, dados, visto = this.state.mes) {
    const s = this.state, meu = (v) => v.item === velho.id && v.tipo !== 'estorno', tem = s.movimentos.some((v) => meu(v) || (v.alvos || []).some((a) => a.item === velho.id)), refazer = (g) => s.movimentos.map((v) => (v.alvos ? { ...v, alvos: v.alvos.map((a) => (a.item === velho.id ? { ...a, ...g(a) } : a)) } : meu(v) ? { ...v, ...g(v) } : v));
    const novo = { ...velho, ...dados, id: velho.id, criado: velho.criado, fim: velho.fim, pausas: velho.pausas, pendentes: velho.pendentes, pagas: velho.pagas };
    /* Mudou de fixa para de momento, ou o contrário: é outra coisa. O que já aconteceu fica com o antigo. */
    if (velho.tipo !== novo.tipo) return { movimentos: s.movimentos, itens: [...(tem ? s.itens.map((x) => (x === velho ? { ...velho, arquivado: true } : x)) : s.itens.filter((x) => x !== velho)), { ...novo, id: tem ? novoId('i') : velho.id, criado: Date.now(), fim: null, pausas: [], pendentes: {}, pagas: {} }], aviso: tem ? 'O que já tinha acontecido continua no histórico.' : '' };
    if (velho.tipo === 'fixa') {
      /* Mudar algo fixo não reescreve o passado: o antigo termina e o novo começa na data escolhida, levando os movimentos dali em diante. */
      const ini = Math.max(mk(novo.data), mk(velho.data)), jaTeve = s.movimentos.some((v) => [v, ...(v.alvos || [])].some((a) => a.item === velho.id && +a.chave < ini)), dividir = ini > mk(velho.data) && (visto > mk(velho.data) || jaTeve), id = dividir ? novoId('i') : velho.id;
      const pronto = this.calc.feito(velho.id, String(ini)), aviso = pronto && pronto.valor !== novo.valor ? maiusc(nomeMes(ini)) + ' já estava ' + (novo.kind === 'renda' ? 'recebido' : 'pago') + ' por ' + dinheiro.formato.format(pronto.valor) + ' e não mudou.' : '';
      if (!dividir) return { itens: s.itens.map((x) => (x === velho ? novo : x)), movimentos: s.movimentos, aviso };
      const daqui = (k) => +k >= ini, parte = (o, g) => Object.fromEntries(Object.entries(o).filter(([k]) => g(k)));
      return { aviso, itens: [...s.itens.map((x) => (x === velho ? { ...velho, fim: ini - 1, segue: id, pendentes: parte(velho.pendentes, (k) => !daqui(k)) } : x)), { ...novo, id, fim: velho.fim !== null && velho.fim >= ini ? velho.fim : null, pendentes: parte(velho.pendentes, daqui), pausas: velho.pausas.filter((p) => p.ate === null || p.ate >= ini) }], movimentos: refazer((a) => (daqui(a.chave) ? { item: id } : {})) };
    }
    /* Compra: as marcas acompanham o mês dela. O pagamento automático é refeito com os dados novos; o que a pessoa marcou só muda se for uma compra única. */
    const anda = mk(novo.data) - mk(velho.data), chave = (k) => (k[0] === 'a' ? k : String(+k + anda)), unica = velho.parcelas === 1 && novo.parcelas === 1;
    if (novo.parcelas > 1) novo.pagas = Object.fromEntries(Object.entries(velho.pagas).filter(([k, p]) => +k < novo.parcelas && mk(novo.data) + +k > mk(p.data) && p.data >= novo.data)); else novo.pagas = {};
    novo.pendentes = Object.fromEntries(Object.keys(velho.pendentes).map((k) => [chave(k), true]));
    const some = (v) => meu(v) && ((v.id.startsWith('auto:') && velho.parcelas === 1) || (v.chave[0] === 'a' && !Object.values(novo.pagas).some((p) => 'a' + p.em === v.chave)));
    return { itens: s.itens.map((x) => (x === velho ? novo : x)), movimentos: refazer((a) => ({ chave: chave(a.chave), ...(unica && a.tipo && a.valor === velho.valor && !('previsto' in a && a.previsto !== a.valor) ? { valor: novo.valor, ...(a.previsto === undefined ? {} : { previsto: novo.valor }) } : {}), ...(unica && a.tipo && a.data === velho.data ? { data: novo.data > hoje() ? hoje() : novo.data } : {}) })).filter((v) => !some(v)), aviso: '' };
  },
  salvarAntecipacao(f, valor, erro) {
    const s = this.state, i = s.itens.find((x) => x.id === f.item), novas = this.calc.marcaveis(i, f.data).filter((k) => f.marcadas.includes(k)), pagas = { ...i.pagas }, em = Date.now();
    if (!novas.length && !f.tiradas.length) return erro(f.sim ? 'Toque nas parcelas que você anteciparia.' : 'Toque nas parcelas que você já pagou.');
    /* Tirar uma parcela de um grupo já pago diminui o pagamento do grupo na mesma medida. */
    let movimentos = s.movimentos;
    f.tiradas.forEach((k) => { const p = pagas[k]; delete pagas[k]; movimentos = movimentos.flatMap((v) => (v.item !== i.id || v.chave !== 'a' + p.em ? [v] : Object.values(pagas).some((o) => o.em === p.em) ? [{ ...v, valor: cent(v.valor - p.valor) }] : [])); });
    if (novas.length) {
      if (!dataReal(f.data) || (!f.sim && f.data > hoje())) return erro('A data do pagamento não pode ser no futuro.');
      if (f.sim && f.data < hoje()) return erro('Escolha uma data de hoje em diante.');
      if (f.data < i.data) return erro('A data do pagamento não pode ser antes da compra.');
      if (!valor) return erro('Informe quanto você pagou por elas.');
      if (f.sim) return this.mudarSim({ lista: [...s.sim.lista, { id: novoId('s'), tipo: 'antecipar', item: i.id, ks: novas, valor, data: f.data, on: true, em }] }, 'Entrou na simulação');
      Object.assign(pagas, this.calc.dividirValor(i, novas, valor, { data: f.data, naFatura: f.saida === 'fatura', em }));
    }
    this.avisa(novas.length ? plural(novas.length, 'parcela antecipada', 'parcelas antecipadas') : 'Antecipação desfeita', { itens: s.itens.map((x) => (x === i ? { ...i, pagas } : x)), movimentos, f: f.volta || null }, true);
  },

  /* ---------- Pagar e receber ---------- */
  salvarPagamento(f, valor, erro) {
    const renda = f.kind === 'renda', s = this.state;
    if (!dataReal(f.data) || f.data > hoje()) return erro('A data do ' + (renda ? 'recebimento' : 'pagamento') + ' não pode ser no futuro.');
    if (f.parcelada && f.escopo !== 'esta') return this.salvarParcelas(f, this.calc.parcelasDoPagamento(f), valor, erro);
    if (f.fatura) return this.salvarFatura(f, valor, erro);
    if (!valor) return erro(renda ? 'Informe quanto você recebeu.' : 'Informe quanto você pagou.');
    const falta = renda ? '' : this.calc.faltaNaCaixa(f.origem, valor, f.mov);
    if (falta) return erro(falta);
    const [a] = f.alvos, antes = s.movimentos.find((v) => v.id === f.mov), novo = { ...(antes || { id: novoId('m'), tipo: renda ? 'receita' : 'pagamento', item: a.item, chave: a.chave, em: Date.now() }), valor, data: f.data, ...(renda ? { origem: 'conta', nota: '' } : this.origemDe(f)) };
    /* O valor previsto só é guardado quando o pago foi diferente: ele diz quanto da compra isso quitou. */
    if (valor !== f.previsto) novo.previsto = f.previsto; else delete novo.previsto;
    /* Mudou depois de registrado: conta como registrado agora, para entrar no saldo se a data for a do dia em que ele foi informado. */
    if (antes && novo.id.startsWith('auto:')) novo.id = novoId('m');
    this.avisa(renda ? 'Recebimento salvo' : 'Marcado como pago', { movimentos: antes ? s.movimentos.map((v) => (v === antes ? novo : v)) : [...s.movimentos, novo], itens: s.itens.map((i) => (i.id === a.item ? this.semPendente(i, a.chave) : i)) }, true);
  },
  semPendente(i, chave) { const { [chave]: _, ...pendentes } = i.pendentes; return { ...i, pendentes }; },
  salvarParcelas(f, p, valor, erro) {
    const { i } = p, em = Date.now(), pago = p.adiante.length ? valor : p.valor(p.ks), adiantado = cent(pago - p.valor(p.noMes));
    if (!p.ks.length) return erro('Toque nas parcelas que foram pagas.');
    if (f.data < i.data) return erro('A data do pagamento não pode ser antes da compra.');
    if (!pago) return erro('Informe quanto você pagou por elas.');
    if (p.adiante.length && adiantado <= 0) return erro('O total precisa passar de ' + dinheiro.formato.format(p.valor(p.noMes)) + ', que é o valor das parcelas já cobradas.');
    const falta = this.calc.faltaNaCaixa(f.origem, pago);
    if (falta) return erro(falta);
    const base = { tipo: 'pagamento', item: i.id, data: f.data, ...this.origemDe(f), em }, novos = p.noMes.map((k) => ({ ...base, id: novoId('m') + k, chave: String(p.ini + k), valor: this.calc.parcela(i, k) }));
    if (p.adiante.length) novos.push({ ...base, id: novoId('m'), chave: 'a' + em, valor: adiantado });
    this.avisa(p.ks.length === p.abertas.length ? 'Compra quitada' : plural(p.ks.length, 'parcela marcada como paga', 'parcelas marcadas como pagas'), { movimentos: [...this.state.movimentos, ...novos], itens: this.state.itens.map((x) => (x === i ? { ...i, pagas: { ...i.pagas, ...this.calc.dividirValor(i, p.adiante, adiantado, { data: f.data, naFatura: false, em }) } } : x)) }, true);
  },
  /* Fatura: paga tudo, uma parte, com desconto ou com juros. Ao mudar uma fatura já paga, desfaz a anterior e refaz. */
  salvarFatura(f, valor, erro) {
    const base = f.mov ? this.semFatura(f.mov) : { itens: this.state.itens, movimentos: this.state.movimentos }, calc = new Calculo({ ...this.state, ...base }), cartao = this.state.cartoes.find((c) => c.id === f.fatura.cartao), t = calc.fatura(cartao, f.fatura.mes), dif = cent(valor - t.falta), em = Date.now();
    if (!valor && t.falta) return erro('Informe quanto você pagou.');
    const falta = calc.faltaNaCaixa(f.origem, valor);
    if (falta) return erro(falta);
    const mov = { id: novoId('m'), tipo: 'fatura', cartao: cartao.id, mes: f.fatura.mes, valor, data: f.data, ...this.origemDe(f), em }, nome = 'fatura ' + cartao.nome + ' de ' + nomeMes(f.fatura.mes);
    if (dif < 0 && f.resto !== 'desconto') return this.avisa('Parte da fatura paga. Faltam ' + real(-dif) + '.', { ...base, movimentos: [...base.movimentos, { ...mov, parcial: true }] }, true);
    let { itens } = base;
    const pesos = t.abertas.map((x) => x.valor), partes = dif < 0 ? calc.repartir(cent(soma(pesos, (p) => p) + dif), pesos) : pesos;
    mov.alvos = t.abertas.map((x, j) => ({ item: x.i.id, chave: x.chave, valor: partes[j], previsto: x.valor }));
    mov.quita = t.parciais.map((v) => v.id);
    if (dif > 0) {
      const cats = this.categorias('despesa'), juros = { id: novoId('i'), kind: 'despesa', tipo: 'momento', nome: 'Juros da ' + nome, valor: dif, cat: cats.includes('Contas') ? 'Contas' : cats[0], data: f.data, forma: 'credito', banco: cartao.id, parcelas: 1, fim: null, criado: em, pagas: {}, pendentes: {}, pausas: [], juros: mov.id };
      itens = [...itens, juros];
      mov.alvos.push({ item: juros.id, chave: String(mk(f.data)), valor: dif, previsto: dif });
    }
    this.avisa(dif > 0 ? 'Fatura paga, com ' + dinheiro.formato.format(dif) + ' de juros' : 'Fatura paga', { itens, movimentos: [...base.movimentos, mov] }, true);
  },
  semFatura(id) { return { itens: this.state.itens.filter((i) => i.juros !== id), movimentos: this.state.movimentos.filter((v) => v.id !== id) }; },
  /* "Ainda não paguei". O que acontece sozinho passa a esperar a pessoa marcar; parcela adiantada volta para o mês dela. */
  desmarcar(f) {
    const s = this.state, v = s.movimentos.find((x) => x.id === f.mov), renda = f.kind === 'renda';
    if (v.tipo === 'fatura') return this.avisa('Fatura em aberto de novo', this.semFatura(v.id), true);
    const i = s.itens.find((x) => x.id === v.item), devolve = v.chave[0] === 'a' && Object.values(i.pagas).some((p) => 'a' + p.em === v.chave && !p.naFatura), movimentos = s.movimentos.filter((x) => x !== v);
    if (devolve) return this.avisa('Parcelas de volta aos meses delas', { movimentos, itens: s.itens.map((x) => (x === i ? { ...i, pagas: Object.fromEntries(Object.entries(i.pagas).filter(([, p]) => 'a' + p.em !== v.chave)) } : x)) }, true);
    this.avisa(renda ? 'Voltou para a receber' : 'Voltou para contas a pagar', { movimentos, itens: s.itens.map((x) => (x === i ? { ...i, pendentes: { ...i.pendentes, [v.chave]: true } } : x)) }, true);
  },
  excluirParcial(id) { this.avisa('Pagamento parcial excluído', { movimentos: this.state.movimentos.filter((v) => v.id !== id) }, true); },

  /* ---------- Pausar, encerrar, estornar e excluir ---------- */
  salvarExclusao(f, valor, erro) {
    const s = this.state;
    if (f.alvo === 'caixa') {
      const c = s.caixas.find((x) => x.id === f.id), total = this.calc.totalCaixa(c, Infinity), saida = total > 0 ? [{ id: novoId('m'), tipo: 'retirada', caixa: c.id, valor: total, data: hoje(), destino: f.destino, nota: f.destino === 'outros' ? f.nota.trim() : '', em: Date.now() }] : [];
      return this.avisa('Caixinha excluída. O histórico dela continua.', { caixas: s.caixas.map((x) => (x === c ? { ...c, arquivada: true } : x)), movimentos: [...s.movimentos, ...saida], sub: '' }, true);
    }
    const i = s.itens.find((x) => x.id === f.id), l = this.calc.cadeia(i), m = i.tipo === 'fixa' ? this.calc.inicioDaAcao(l, f.m) : 0, trocar = (x) => ({ itens: s.itens.map((y) => (y === i ? { ...i, ...x } : y)) }), nm = nomeMes(m);
    if (f.opcao === 'pausar') return this.avisa('Pausada a partir de ' + nm, { itens: this.calc.pausarFixa(l, m) }, true);
    if (f.opcao === 'encerrar') return this.avisa('Não entra mais a partir de ' + nm, { itens: this.calc.encerrarFixa(l, m) }, true);
    if (f.opcao === 'retomar') {
      const de = Math.max(mk(hoje()), m);
      return this.avisa('Retomada em ' + nomeMes(de), { itens: this.calc.retomarFixa(l, de) }, true);
    }
    if (f.opcao === 'estornar') {
      const pago = this.pagoDoItem(i);
      if (!dataReal(f.data) || f.data > hoje()) return erro('A data do estorno não pode ser no futuro.');
      if (f.data < i.data) return erro('O estorno não pode ser antes da compra.');
      if (valor > pago) return erro('O estorno não pode passar do que foi pago, ' + dinheiro.formato.format(pago) + '.');
      const cartao = f.destino === 'fatura' && s.cartoes.find((c) => c.id === i.banco), volta = valor ? [{ id: novoId('m'), tipo: 'estorno', item: i.id, valor, data: f.data, destino: f.destino, nota: '', em: Date.now(), ...(cartao ? { cartao: cartao.id, mes: this.calc.mesDaFatura(cartao, mk(f.data), +f.data.slice(8)) } : {}) }] : [];
      return this.avisa(valor ? 'Compra estornada' : 'Compra cancelada', { ...trocar({ cancelada: f.data }), movimentos: [...s.movimentos, ...volta] }, true);
    }
    this.avisa((i.kind === 'renda' ? 'Renda' : 'Despesa') + ' excluída', { ...this.semItens(l.map((x) => x.id)), sub: '' }, true);
  },
  /* Apaga o item e o que aconteceu com ele. Em fatura já paga, o pagamento continua valendo; só a compra sai da lista dela. */
  semItens(ids) { return { itens: this.state.itens.filter((x) => !ids.includes(x.id)), movimentos: this.state.movimentos.filter((v) => !ids.includes(v.item)).map((v) => (v.alvos ? { ...v, alvos: v.alvos.filter((a) => !ids.includes(a.item)) } : v)) }; },
  desfazerEstorno(i) { this.avisa('Compra de volta', { itens: this.state.itens.map((x) => { if (x !== i) return x; const { cancelada, ...resto } = i; return resto; }), movimentos: this.state.movimentos.filter((v) => !(v.tipo === 'estorno' && v.item === i.id)) }, true); },
  pagoDoItem(i) { const meus = this.state.movimentos.flatMap((v) => (v.item === i.id && v.tipo === 'pagamento' ? [v.valor] : (v.alvos || []).filter((a) => a.item === i.id).map((a) => a.valor))); return cent(soma(meus, (v) => v)); },
  /* Cartão usado em alguma compra é arquivado: some da carteira, mas as compras e as faturas continuam com ele. */
  excluirCartao(id) {
    const s = this.state, usado = s.itens.some((i) => i.banco === id) || s.movimentos.some((v) => v.cartao === id);
    this.avisa(usado ? 'Cartão excluído. As compras e as faturas dele continuam.' : 'Cartão excluído', { cartoes: usado ? s.cartoes.map((c) => (c.id === id ? { ...c, arquivado: true } : c)) : s.cartoes.filter((c) => c.id !== id), sub: '' }, true);
  },

  /* ---------- Cartões, saldo e categorias ---------- */
  salvarCartao(f, _, erro) {
    const s = this.state, dia = (t) => parseInt(t, 10) || 0, vence = dia(f.vence), fecha = dia(f.fecha), fora = (t, v) => t.trim() && !(v >= 1 && v <= 31), c = { id: f.id || novoId('c'), nome: f.nome.trim(), cor: f.cor, img: f.img, vence, fecha };
    if (fora(f.vence, vence)) return erro('O dia do vencimento vai de 1 a 31.');
    if (fora(f.fecha, fecha)) return erro('O dia do fechamento vai de 1 a 31.');
    if (fecha && !vence) return erro('Informe também o dia do vencimento.');
    if (fecha && fecha === vence) return erro('O fechamento e o vencimento não podem ser no mesmo dia.');
    this.avisa(f.id ? 'Cartão atualizado' : 'Cartão adicionado', { cartoes: f.id ? s.cartoes.map((x) => (x.id === f.id ? c : x)) : [...s.cartoes, c], f: f.volta ? { ...f.volta, banco: c.id } : null });
  },
  salvarSaldo(f, valor, erro) {
    const t = f.valor.trim();
    if (!/\d/.test(t)) return erro('Digite quanto tem na conta. Pode ser zero.');
    /* O saldo anterior continua valendo para o dia dele: é o que dá um passado de verdade ao patrimônio. No mesmo dia, é uma correção. */
    const { saldo: velho, saldosAntigos } = this.state;
    this.avisa(velho ? 'Saldo atualizado' : 'Saldo cadastrado', { saldosAntigos: velho && velho.data < hoje() ? [...saldosAntigos, velho] : saldosAntigos, saldo: { valor: /^[-\u2212]/.test(t) ? -valor : valor, data: hoje(), em: Date.now() } });
  },
  salvarCategoria(f, _, erro) {
    const s = this.state, nome = f.nome.trim(), igual = (c) => c.kind === f.kind && c.nome === f.antes;
    if (nome !== f.antes && this.categorias(f.kind).some((n) => n.toLowerCase() === nome.toLowerCase() && n !== f.antes)) return erro('Já existe uma categoria com esse nome.');
    if (!f.antes) return this.avisa('Categoria criada', { cats: [...s.cats, { kind: f.kind, nome, ic: f.ic }] });
    const { [f.antes]: limites, ...outros } = s.orcamento, orcamento = f.kind === 'despesa' && limites ? { ...outros, [nome]: limites } : s.orcamento;
    this.avisa('Categoria atualizada', { orcamento, cats: s.cats.map((c) => (igual(c) ? { ...c, nome, ic: f.ic } : c)), itens: nome === f.antes ? s.itens : s.itens.map((i) => (i.kind === f.kind && i.cat === f.antes ? { ...i, cat: nome } : i)), cat: s.cat === f.antes ? nome : s.cat });
  },

  /* ---------- Caixinhas ---------- */
  salvarCaixa(f, valor, erro) {
    const s = this.state, nome = f.nome.trim();
    const quer = lerValor(f.meta), prazo = f.prazo ? mk(f.prazo) : null, inicio = f.id ? s.caixas.find((c) => c.id === f.id).inicio : s.mes;
    if (f.prazo && !dataReal(f.prazo)) return erro('Escolha uma data de prazo que exista.');
    if (f.prazo && !quer) return erro('Para ter um prazo, informe quanto quer juntar.');
    if (prazo !== null && prazo < Math.max(inicio, mk(hoje())) && !(f.id && (s.caixas.find((c) => c.id === f.id).meta || {}).prazo === prazo)) return erro('O prazo precisa ser deste mês em diante.');
    const meta = quer ? { valor: quer, prazo } : null;
    if (f.id) return this.avisa('Caixinha atualizada', { caixas: s.caixas.map((c) => (c.id === f.id ? { ...c, nome, meta } : c)) }, true);
    if (!valor && !quer) return erro('Informe quanto guardar por mês ou quanto quer juntar.');
    this.avisa('Caixinha criada', { caixas: [...s.caixas, { id: novoId('b'), nome, valor, inicio, ajustes: [], meta }] });
  },
  salvarValor(f, valor, erro) {
    const n = parseInt(f.n, 10);
    if (!valor) return erro('Informe um valor maior que zero.');
    if (f.escopo === 'alguns' && !(n >= 2)) return erro('Informe pelo menos 2 meses.');
    const a = { de: f.m, ate: f.escopo === 'um' ? f.m : f.escopo === 'alguns' ? f.m + n - 1 : null, valor }, c = this.state.caixas.find((x) => x.id === f.cx);
    this.avisa('Plano atualizado' + (this.calc.deposito(c, f.m) ? '. O depósito de ' + nomeMes(f.m) + ' já feito não mudou.' : ''), { caixas: this.state.caixas.map((x) => (x === c ? { ...c, ajustes: [...c.ajustes, a] } : x)) }, true);
  },
  /* Do mês atual em diante, um toque basta: foi hoje, no valor do plano. Mês passado e depósito já feito abrem a janela. */
  depositar(c, m) {
    const feito = this.calc.deposito(c, m), valor = this.calc.plano(c, m);
    if (feito || !valor || m < mk(hoje())) return this.abrir({ k: 'deposito', cx: c.id, m, mov: feito ? feito.id : '', valor: feito || valor ? escreve(feito ? feito.valor : valor) : '', data: feito ? feito.data : hoje() });
    this.avisa('Depósito de ' + nomeMes(m) + ' feito', { movimentos: [...this.state.movimentos, { id: novoId('m'), tipo: 'deposito', caixa: c.id, mes: m, valor, data: hoje(), nota: '', em: Date.now() }] }, true);
  },
  /* Um valor a mais, fora do plano. Soma no total e na meta, e não conta como o depósito do mês. */
  depositarExtra(c) { this.abrir({ k: 'deposito', cx: c.id, m: mk(hoje()), mov: '', valor: '', data: hoje(), extra: true }); },
  salvarDeposito(f, valor, erro) {
    const s = this.state, c = s.caixas.find((x) => x.id === f.cx), antes = s.movimentos.find((v) => v.id === f.mov);
    if (!valor) return erro('Informe quanto você depositou.');
    if (!dataReal(f.data) || f.data > hoje()) return erro('A data do depósito não pode ser no futuro.');
    if (antes && cent(this.calc.totalCaixa(c, Infinity) - antes.valor + valor) < 0) return erro('Parte desse dinheiro já saiu da caixinha.');
    const novo = { ...(antes || { id: novoId('m'), tipo: 'deposito', caixa: c.id, mes: f.extra ? mk(f.data) : f.m, nota: '', em: Date.now(), ...(f.extra ? { extra: true } : {}) }), valor, data: f.data };
    this.avisa('Depósito salvo', { movimentos: antes ? s.movimentos.map((v) => (v === antes ? novo : v)) : [...s.movimentos, novo] }, true);
  },
  excluirDeposito(f) {
    const s = this.state, v = s.movimentos.find((x) => x.id === f.mov), c = s.caixas.find((x) => x.id === f.cx);
    if (cent(this.calc.totalCaixa(c, Infinity) - v.valor) < 0) return this.setState({ erro: 'Parte desse dinheiro já saiu da caixinha.' });
    this.avisa('Depósito excluído', { movimentos: s.movimentos.filter((x) => x !== v) }, true);
  },
  salvarRetirada(f, valor, erro) {
    const c = this.state.caixas.find((x) => x.id === f.cx), tem = this.calc.totalCaixa(c, Infinity);
    if (!valor) return erro('Informe quanto vai retirar.');
    if (valor > tem) return erro('A caixinha tem só ' + dinheiro.formato.format(tem) + '.');
    if (!dataReal(f.data) || f.data > hoje()) return erro('A data da retirada não pode ser no futuro.');
    this.avisa(f.destino === 'conta' ? 'Voltou para o saldo em conta' : 'Retirada registrada', { movimentos: [...this.state.movimentos, { id: novoId('m'), tipo: 'retirada', caixa: c.id, valor, data: f.data, destino: f.destino, nota: f.destino === 'outros' ? f.nota.trim() : '', em: Date.now() }] }, true);
  },
  excluirRetirada(id) { const v = this.state.movimentos.find((x) => x.id === id), c = v && this.state.caixas.find((x) => x.id === v.caixa); if (v.tipo === 'deposito' && cent(this.calc.totalCaixa(c, Infinity) - v.valor) < 0) return this.avisa('Parte desse dinheiro já saiu da caixinha.'); this.avisa(v.tipo === 'deposito' ? 'Depósito excluído' : 'Retirada excluída', { movimentos: this.state.movimentos.filter((v) => v.id !== id) }, true); },

  /* ---------- Simulação ---------- */
  mudarSim(x, aviso, volta) { const sim = { ...this.state.sim, ...x }; if (aviso) this.avisa(aviso, { sim }, volta); else this.setState({ sim }); },
  salvarSimulacao(f, valor, erro) {
    const s = this.state, parcelas = f.repete === 'parc' ? parseInt(f.parc, 10) : 1;
    if (!valor) return erro('Informe um valor maior que zero.');
    if (!dataReal(f.data) || (f.data < hoje() && f.repete === 'uma')) return erro('Escolha uma data de hoje em diante.');
    if (f.repete === 'parc' && !(parcelas >= 2 && parcelas <= 120)) return erro('Informe em quantas vezes, de 2 a 120.');
    const h = { id: f.id || novoId('s'), tipo: 'lanc', kind: f.kind, nome: f.nome.trim(), valor, data: f.data, repete: f.repete, parcelas, on: true };
    this.mudarSim({ lista: f.id ? s.sim.lista.map((x) => (x.id === f.id ? h : x)) : [...s.sim.lista, h] }, f.id ? 'Simulação atualizada' : 'Entrou na simulação');
  },

  /* ---------- Moeda ---------- */
  escolherMoeda(para) {
    const de = this.state.moeda;
    if (para === de) return;
    if (!this.state.config.converter) { const antes = soDados(this.state); usarMoeda(para, this.state.config.ocultar); return this.avisa('Moeda trocada para ' + nomeMoeda(para).toLowerCase(), { ...mapearValores(antes, (v) => (v > 0 ? Math.max(cent(v), 1 / dinheiro.unidade) : cent(v))), moeda: para, volta: antes }, true); }
    const volta = this.voltaExata(para);
    if (volta) return this.avisa('Valores de volta em ' + nomeMoeda(para).toLowerCase() + ', como eram', volta, true);
    this.abrir({ k: 'moeda', para, cotacao: '', inversa: true, estado: 'buscando' });
    buscarCotacao(de, para).then(({ taxa, data }) => ({ cotacao: NUM6.format(taxa < 1 ? 1 / taxa : taxa), inversa: taxa < 1, estado: 'ok', data }), () => ({ estado: 'erro' }))
      .then((r) => { const f = this.state.f; if (f && f.k === 'moeda' && f.para === para && f.estado === 'buscando') this.muda(r); });
  },
  taxa(f) { const c = lerCotacao(f.cotacao); return c && f.inversa ? 1 / c : c; },
  trocarMoeda(f, _, erro) {
    const s = this.state, taxa = this.taxa(f);
    if (!taxa) return erro(f.estado === 'buscando' ? 'Aguarde a cotação ou digite um valor.' : 'Digite a cotação para converter.');
    const antes = soDados(s);
    usarMoeda(f.para, s.config.ocultar);
    const menor = 1 / dinheiro.unidade, depois = { ...mapearValores(antes, (v) => (v > 0 ? Math.max(cent(v * taxa), menor) : cent(v * taxa))), moeda: f.para };
    /* Converter arredonda. A cópia permite voltar à moeda de antes com os centavos de antes, se nada tiver mudado no caminho. */
    gravar(CHAVE_CONVERSAO, { moeda: antes.moeda, depois: resumo(depois), antes: JSON.parse(JSON.stringify(antes)) });
    this.avisa('Valores convertidos para ' + nomeMoeda(f.para).toLowerCase(), { ...depois, volta: antes }, true);
  },
  voltaExata(para) { try { const c = JSON.parse(ler(CHAVE_CONVERSAO)); return c && c.moeda === para && c.depois === resumo(soDados(this.state)) ? c.antes : null; } catch (e) { return null; } },

  /* ---------- Backup e dados ---------- */
  baixar() {
    baixarArquivo('pocketful-backup-' + hoje() + '.json', 'application/json', escreverBackup(this.state));
    this.avisa('Backup baixado', { config: { ...this.state.config, ultimoBackup: hoje(), adiado: '' } });
  },
  async restaurar(e) {
    const campo = e.target, arq = campo.files && campo.files[0];
    if (!arq) return;
    try {
      const { dados, config } = lerBackup(await arq.text()), c = this.state.config, n = dados.separados.length;
      this.avisa('Backup restaurado' + (n ? '. ' + plural(n, 'registro com problema ficou separado', 'registros com problema ficaram separados') : ''), { ...dados, config: config ? { ...config, ultimoBackup: c.ultimoBackup, desde: c.desde || hoje(), adiado: '' } : c }, true);
    } catch (x) { this.avisa(x.message === 'versão nova' ? 'Este backup é de uma versão mais nova do Pocketful. Atualize a página e tente de novo.' : x.message === 'migração' ? 'Os totais deste backup não bateram na conversão. Nada foi alterado.' : 'Este arquivo não é um backup válido. Nada foi alterado.'); }
    campo.value = '';
  },
  exportar() {
    const linhas = linhasDaPlanilha(this.calc);
    baixarArquivo('pocketful-' + hoje() + '.csv', 'text/csv', escreverCsv(linhas));
    this.avisa('Planilha baixada com ' + plural(linhas.length - 1, 'lançamento', 'lançamentos'));
  },
  baixarAntigos() { baixarArquivo('pocketful-dados-ate-2.5.json', 'application/json', ler(CHAVE_ANTIGA) || ''); this.avisa('Cópia baixada. Ela pode ser restaurada como um backup.'); },
  baixarIlegivel() { baixarArquivo('pocketful-dados-ilegiveis.txt', 'text/plain', ler(CHAVE + PROBLEMA) || ler(CHAVE_ANTIGA + PROBLEMA) || ''); this.avisa('Cópia baixada'); },
  baixarSeparados() { baixarArquivo('pocketful-registros-separados.json', 'application/json', JSON.stringify(this.state.separados, null, 1)); this.avisa('Registros baixados'); },
  descartarSeparados() { this.avisa('Registros descartados', { separados: [] }, true); },
  /* Apaga também as cópias das versões anteriores: quem pede para apagar tudo não espera que sobre algo. */
  apagarTudo() {
    apagarCopias();
    this.avisa('Tudo foi apagado', { ...vazio(), moeda: this.state.moeda, config: { ...this.state.config, ultimoBackup: '', desde: '', adiado: '' } }, true);
  },
  async copiarSuporte() {
    const s = this.state, t = ['Pocketful ' + VERSAO, 'Navegador: ' + navigator.userAgent, 'Tela: ' + innerWidth + ' x ' + innerHeight, 'Tema ' + s.config.tema + ', navegação ' + s.config.nav + ', moeda ' + s.moeda, 'Registros: ' + s.itens.length + ' lançamentos, ' + s.movimentos.length + ' movimentos, ' + s.cartoes.length + ' cartões, ' + s.caixas.length + ' caixinhas'].join('\n');
    try { await navigator.clipboard.writeText(t); this.avisa('Informações copiadas'); } catch (e) { this.avisa('O navegador não deixou copiar.'); }
  }
});

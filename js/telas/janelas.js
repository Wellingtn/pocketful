'use strict';
/* Janelas de cadastro e a lista de escolha usada no app todo. */
Object.assign(App.prototype, {
  formulario({ m, arte, forma }) {
    const s = this.state, f = s.f, k = f.k, novo = !f.id, eItem = k === 'renda' || k === 'despesa', eCartao = k === 'cartao', eCaixa = k === 'caixa', eValor = k === 'valor', eCategoria = k === 'categoria', eMoeda = k === 'moeda', eSaldo = k === 'saldo', eAntecipar = k === 'antecipar', eCarnes = k === 'carnes', eApagar = k === 'apagar';
    const parcelada = k === 'despesa' && f.tipo === 'momento' && f.modo === 'parc', set = {};
    ['nome', 'valor', 'data', 'parc', 'cat', 'novaCat', 'n', 'cotacao', 'vence', 'fecha', 'nota', 'meta', 'prazo'].forEach((campo) => { set[campo] = (e) => this.muda({ [campo]: e.target.value }); });
    /* Virou parcelada com débito ou dinheiro marcado: passa para crédito. */
    const comRegra = (campo, ids) => (o, i) => ({ ...o, pick: () => { const g = { ...f, [campo]: ids[i] }, parcela = k === 'despesa' && g.tipo === 'momento' && g.modo === 'parc'; this.muda({ [campo]: ids[i], ...(parcela && !podeParcelar(f.forma) ? { forma: 'credito' } : {}) }); } });
    const escolha = (campo, itens) => itens.map(([id, nome, dica]) => ({ nome, dica, on: f[campo] === id, pick: () => this.muda({ [campo]: id }) }));
    return {
      f, set, foco: this.foco, salvar: this.salvar, erro: s.erro, dica: this.dica(f), perigos: this.perigos(f, m),
      fechar: this.fechar, tecla: (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'file') { e.preventDefault(); this.salvar(); } },
      eItem, eDespesa: k === 'despesa', eCartao, eValor, eCategoria, eMoeda, eAntecipar, eApagar, parcelada, pedeParcela: k === 'despesa' && f.tipo === 'momento',
      nomeAntes: !eItem && k !== 'simular' && !eValor && !eMoeda && !eSaldo && !eAntecipar && !eCarnes && !eApagar && !['pagar', 'retirar', 'deposito', 'excluir', 'limite', 'doMes'].includes(k), /* No cadastro, o valor vem primeiro: é o que a pessoa tem na cabeça. */ nomeDepois: eItem || k === 'simular', focoValor: eItem || k === 'simular' ? this.foco : () => {}, ...this.formPagamento(f), ...this.formSimulacao(f), ...this.formLimite(f), ...this.formDoMes(f, forma), eCaixa, temSalvar: !eCarnes && k !== 'doMes', eCarnes, ...(eCarnes ? this.buscaCarnes(f, m, forma) : {}), ...(eAntecipar ? this.talao(f) : {}), antecipar: k === 'despesa' && parcelada && f.id ? this.anteciparDe(s.itens.find((i) => i.id === f.id)) : null, teclado: eSaldo ? 'text' : 'decimal', pedeValor: eItem || eValor || eSaldo || k === 'retirar' || k === 'deposito' || k === 'simular' || k === 'limite' || (eCaixa && novo), catNova: eItem && f.cat === '__nova', algunsMeses: eValor && f.escopo === 'alguns',
      dTitulo: { renda: novo ? 'Nova renda' : 'Editar renda', despesa: novo ? 'Nova despesa' : 'Editar despesa', cartao: novo ? 'Novo cartão' : 'Editar cartão', caixa: novo ? 'Nova caixinha' : 'Editar caixinha', valor: 'Mudar valor de ' + (eValor ? nomeMes(f.m) : ''), categoria: f.antes ? 'Editar categoria' : 'Nova categoria de ' + f.kind, moeda: 'Mudar para ' + (eMoeda ? nomeMoeda(f.para).toLowerCase() : ''), antecipar: f.sim ? 'E se eu antecipar?' : 'Antecipar parcelas', carnes: f.sim ? 'Qual compra anteciparia?' : 'Carnês em aberto', pagar: f.kind === 'renda' ? (f.jaPago ? 'Recebimento' : 'Marcar como recebido') : f.jaPago ? 'Pagamento' : 'Marcar como pago', deposito: f.extra ? 'Depósito a mais' : 'Depósito de ' + (k === 'deposito' ? nomeMes(f.m) : ''), limite: f.tinha ? 'Limite de ' + f.cat : 'Novo limite', doMes: 'Comprometido em ' + (k === 'doMes' ? nomeMes(f.m) : ''), excluir: f.alvo === 'caixa' ? 'Excluir caixinha' : f.soEstorno ? 'Estornar compra' : (s.itens.find((i) => i.id === f.id) || {}).tipo === 'fixa' ? 'Pausar ou excluir' : 'Estornar ou excluir', retirar: 'Retirar dinheiro', simular: (f.id ? 'Editar ' : '') + (f.kind === 'renda' ? (f.id ? 'entrada simulada' : 'E se entrar mais dinheiro?') : f.id ? 'gasto simulado' : 'E se eu gastar com isto?'), saldo: s.saldo ? 'Atualizar saldo' : 'Cadastrar saldo', apagar: 'Apagar tudo?' }[k],
      dAcao: { ...(eItem && f.repete && f.repete === semAcento(f.nome.trim()) ? { renda: 'Salvar mesmo assim', despesa: 'Salvar mesmo assim' } : { renda: 'Salvar renda', despesa: 'Salvar despesa' }), cartao: 'Salvar cartão', caixa: novo ? 'Criar caixinha' : 'Salvar caixinha', valor: 'Mudar valor', categoria: 'Salvar categoria', moeda: 'Converter e mudar', antecipar: f.sim ? 'Simular' : 'Salvar', pagar: f.jaPago ? 'Salvar' : f.kind === 'renda' ? 'Marcar como recebido' : 'Marcar como pago', deposito: 'Salvar depósito', limite: 'Salvar limite', excluir: f.alvo === 'caixa' ? 'Excluir caixinha' : { pausar: 'Pausar', retomar: 'Retomar', encerrar: 'Encerrar', apagar: 'Apagar tudo', estornar: lerValor(f.valor || '') ? 'Estornar' : 'Cancelar compra' }[f.opcao], retirar: 'Retirar', simular: 'Simular', saldo: 'Salvar saldo', apagar: 'Apagar tudo' }[k], acaoClasse: eApagar || (k === 'excluir' && (f.alvo === 'caixa' || f.opcao === 'apagar')) ? 'botao cheio vinho' : 'botao cheio',
      rotNome: eCartao ? 'Nome do cartão' : eCaixa ? 'Para que é essa caixinha?' : eCategoria ? 'Nome da categoria' : 'Descrição', rotValor: eSaldo ? 'Quanto tem na conta agora' : k === 'retirar' ? 'Quanto vai retirar' : k === 'deposito' ? 'Quanto depositou' : k === 'limite' ? 'Limite por mês' : parcelada ? 'Valor total da compra' : eCaixa ? 'Quanto guardar por mês' : eValor ? 'Novo valor' : 'Valor',
      rotData: f.tipo === 'fixa' ? (novo ? 'Primeiro mês e dia' : 'Vale a partir de') : k === 'renda' ? 'Data' : 'Data da compra',
      opTipo: escolha('tipo', [['fixa', 'Fixa, todo mês'], ['momento', 'De momento, uma vez']]).map(comRegra('tipo', ['fixa', 'momento'])), opModo: escolha('modo', [['vista', 'À vista'], ['parc', 'Parcelada']]).map(comRegra('modo', ['vista', 'parc'])),
      ...(k === 'despesa' ? this.listasDePagamento(f, parcelada, arte) : {}), listaCat: eItem ? this.listaDeCategorias(f) : {},
      opEscopo: eValor ? escolha('escopo', [['um', 'Só em ' + nomeMes(f.m), 'Depois volta ao valor de antes'], ['alguns', 'Por alguns meses', 'Você escolhe quantos, a partir de ' + nomeMes(f.m)], ['sempre', 'De ' + nomeMes(f.m) + ' em diante', 'Vira o novo valor da caixinha']]) : [],
      opIcone: eCategoria ? ICONES_CATEGORIA.map((id) => ({ d: ICONES[id], nome: 'Ícone ' + id.toLowerCase(), on: f.ic === id || ICONES[f.ic] === ICONES[id], pick: () => this.muda({ ic: id }) })) : [],
      cotacaoRotulo: eMoeda ? 'Quanto vale 1 ' + (f.inversa ? f.para + ' em ' + s.moeda : s.moeda + ' em ' + f.para) : '', cotacaoEstado: !eMoeda ? '' : { buscando: 'Buscando a cotação de hoje...', ok: 'Cotação de ' + f.data + ', da ExchangeRate-API. Você pode trocar o número.', erro: 'Não consegui buscar a cotação. Digite o valor para continuar.' }[f.estado],
      previa: eCartao ? arte(f) : '', previaClasse: f.img ? '' : 'liso', previaNome: eCartao && !f.img ? f.nome || 'Seu cartão' : '', temImagem: eCartao && !!f.img, imagemRotulo: f.img ? 'Trocar imagem' : 'Escolher imagem', tirarImagem: () => this.muda({ img: '' }),
      opCor: eCartao ? CORES.map(([nome, cor]) => ({ nome, cor, on: f.cor === cor && !f.img, pick: () => this.muda({ cor, img: '' }) })) : [],
      lerImagem: async (e) => {
        const arq = e.target.files && e.target.files[0];
        if (!arq) return;
        try { const img = await reduzirImagem(arq); if (this.state.f && this.state.f.k === 'cartao') this.muda({ img }); }
        catch (x) { this.setState({ erro: 'Não consegui abrir essa imagem. Tente um arquivo PNG ou JPG.' }); }
      }
    };
  },
  dica(f) {
    const s = this.state;
    if (f.k === 'cartao') return 'Com a foto ou a arte do seu cartão, ele aparece na carteira igual ao original. O recorte é automático.';
    if (f.k === 'caixa' && !f.id) return 'Com uma meta, o valor por mês pode ficar em branco.';
    if (f.k === 'antecipar') return this.dicaAntecipar(f);
    if (f.k === 'pagar') return this.dicaPagamento(f);
    if (f.k === 'saldo') return 'Copie o valor que aparece no app do banco. Daqui em diante ele sobe com as rendas e desce com as despesas e os depósitos nas caixinhas. Se a conta estiver no vermelho, use o sinal de menos.';
    if (f.k === 'moeda') { const taxa = this.taxa(f); return taxa ? formatoDe(s.moeda).format(1000) + ' viram ' + formatoDe(f.para).format(1000 * taxa) + '. A conversão vale para todos os lançamentos e caixinhas.' : ''; }
    if (f.k === 'apagar') return 'Saem deste navegador ' + plural(s.itens.length, 'lançamento', 'lançamentos') + ', ' + plural(s.cartoes.length, 'cartão', 'cartões') + ' e ' + plural(s.caixas.length, 'caixinha', 'caixinhas') + '. Suas preferências continuam. Baixe um backup antes se quiser guardar.';
    if (f.k === 'categoria') { const n = f.antes ? this.usos(f) : 0; return n ? 'Usada em ' + plural(n, 'lançamento', 'lançamentos') + '. Eles acompanham a mudança de nome. Para excluir, troque antes a categoria deles.' : ''; }
    if ((f.k !== 'renda' && f.k !== 'despesa') || !DATA.test(f.data)) return '';
    const v = lerValor(f.valor), n = parseInt(f.parc, 10), ini = mk(f.data);
    const velho = f.id && s.itens.find((x) => x.id === f.id), outra = velho && velho.tipo === 'fixa' && velho.fim !== null && this.calc.cadeia(velho).pop() !== velho && ini <= velho.fim ? velho.fim : null;
    if (f.tipo === 'fixa') return outra !== null ? 'A mudança vale de ' + nomeMes(ini) + ' a ' + nomeMes(outra) + '. Em ' + nomeMes(outra + 1) + ' já há outra mudança marcada.' : f.id ? 'A mudança vale de ' + nomeMes(ini) + ' em diante. Os meses anteriores ficam como estavam.' : 'Entra sozinha todo mês, no dia ' + +f.data.slice(8) + '.';
    if (f.k === 'despesa' && f.modo === 'parc' && v && n > 1) return n + ' parcelas de ' + dinheiro.formato.format(v / n) + '. A última cai em ' + nomeMes(ini + n - 1) + ' de ' + ano(ini + n - 1) + '.' + (ini < mk(hoje()) ? ' Pela data da compra, ' + plural(Math.min(n, mk(hoje()) - ini + 1), 'parcela já foi cobrada.', 'parcelas já foram cobradas.') : '');
    return '';
  },
  usos(f) { return this.state.itens.filter((i) => i.kind === f.kind && i.cat === f.antes).length; },
  perigos(f, m) {
    const s = this.state, sem = (lista) => lista.filter((x) => x.id !== f.id);
    if (f.k === 'categoria' && f.antes && !this.usos(f)) return [{ nome: 'Excluir', pick: () => this.avisa('Categoria excluída', { cats: s.cats.filter((c) => c.kind !== f.kind || c.nome !== f.antes), orcamento: Object.fromEntries(Object.entries(s.orcamento).filter(([k]) => f.kind !== 'despesa' || k !== f.antes)) }, true) }];
    if (f.k === 'pagar' && f.jaPago) return [{ nome: f.kind === 'renda' ? 'Ainda não recebi' : 'Ainda não paguei', pick: () => this.desmarcar(f) }];
    if (f.k === 'limite') return f.tinha ? [{ nome: 'Tirar limite', pick: () => this.tirarLimite(f) }] : [];
    if (f.k === 'deposito' && f.mov) return [{ nome: 'Excluir depósito', pick: () => this.excluirDeposito(f) }];
    if (f.k === 'saldo' && s.saldo) return [{ nome: 'Parar de estimar', pick: () => this.avisa('Saldo removido', { saldo: null }, true) }];
    if (!f.id || f.k === 'excluir') return [];
    if (f.k === 'cartao') return [{ nome: 'Excluir', pick: () => this.excluirCartao(f.id) }];
    if (f.k === 'caixa') return [{ nome: 'Excluir', pick: () => (s.movimentos.some((v) => v.caixa === f.id || v.origem === 'caixa:' + f.id) ? this.abrir({ k: 'excluir', alvo: 'caixa', id: f.id, destino: 'conta', nota: '', valor: '' }) : this.avisa('Caixinha excluída', { caixas: sem(s.caixas), sub: '' }, true)) }];
    if (f.k !== 'renda' && f.k !== 'despesa') return [];
    const it = s.itens.find((x) => x.id === f.id), nome = f.k === 'renda' ? 'Renda' : 'Despesa', apagar = { nome: 'Excluir', pick: () => this.avisa(nome + ' excluída', this.semItens([it.id]), true) };
    /* O que se repete ou tem parcelas passa por uma janela, porque excluir pode mexer no passado. Uma compra única é apagada direto, e dá para desfazer. */
    if (it.cancelada) return [{ nome: 'Desfazer estorno', pick: () => this.desfazerEstorno(it) }, apagar];
    if (it.tipo === 'fixa') return [{ nome: 'Pausar ou excluir', pick: () => this.abrirExclusao(it, '', false, f.m) }];
    if (it.parcelas > 1) return [{ nome: 'Estornar ou excluir', pick: () => this.abrirExclusao(it, 'estornar') }];
    return it.kind === 'renda' ? [apagar] : [{ nome: 'Estornar', pick: () => this.abrirExclusao(it, 'estornar', true) }, apagar];
  },
  /* Uma só para o app todo, no lugar da lista do navegador. Com até seis opções no cadastro, elas já aparecem abertas. */
  lista(id, { rotulo, valor, opcoes, escolher, fixa, aviso }) {
    const s = this.state, aberta = !!fixa || s.lista === id, atual = opcoes.find((o) => o.id === valor) || (aviso ? { nome: aviso } : opcoes[0]), temBusca = !fixa && opcoes.length > 8, q = aberta && temBusca ? semAcento(s.listaQ) : '';
    const raiz = () => document.querySelector('[data-lista="' + id + '"]'), fechar = () => { this.setState({ lista: '', listaQ: '' }); const c = raiz() && raiz().querySelector('.lista-campo'); if (c) c.focus(); };
    const abrir = () => {
      this.setState({ lista: id, listaQ: '' });
      const p = raiz().querySelector('.lista-painel'), alvo = (temBusca && matchMedia('(hover: hover)').matches && p.querySelector('input')) || p.querySelector('[aria-selected=true]') || p.querySelector('[role=option]');
      if (alvo) alvo.focus({ preventScroll: true });
      p.scrollIntoView({ block: 'nearest' });
    };
    const escolherItem = (o) => { if (!fixa) fechar(); escolher(o.id); };
    const visiveis = opcoes.filter((o) => !q || o.sempre || semAcento(o.nome + ' ' + (o.detalhe || '')).includes(q));
    let grupo = '';
    return {
      id, rotulo, alt: rotulo + ': ' + atual.nome, nome: atual.nome, ic: atual.ic, sinal: atual.sinal, arte: atual.arte, campo: !fixa, aberta, classe: fixa ? 'fixa' : (aberta ? 'aberta' : '') + (atual.nome === aviso ? ' sem-escolha' : ''), temBusca, q: s.listaQ, vazio: !visiveis.length,
      mudarQ: (e) => this.setState({ listaQ: e.target.value }), alternar: () => (aberta ? fechar() : abrir()),
      itens: visiveis.map((o) => { const titulo = o.grupo && o.grupo !== grupo ? o.grupo : ''; grupo = o.grupo; return { nome: o.nome, ic: o.ic, sinal: o.sinal, arte: o.arte, detalhe: o.detalhe, titulo, classe: o.sempre ? 'criar' : '', on: o.id === valor, pick: () => escolherItem(o) }; }),
      tecla: (e) => {
        const p = raiz().querySelector('.lista-painel'), naBusca = e.target.tagName === 'INPUT', passo = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (passo && !(naBusca && e.key !== 'ArrowDown')) {
          e.preventDefault();
          if (!aberta) return abrir();
          const l = [...p.querySelectorAll('[role=option]')], i = l.indexOf(document.activeElement), salto = i < 0 || e.key === 'ArrowRight' || e.key === 'ArrowLeft' ? passo : passo * getComputedStyle(p.querySelector('[role=listbox]')).gridTemplateColumns.split(' ').length;
          (l[i + salto] || l[i + passo] || l[i] || l[0]).focus();
        } else if (e.key === 'Enter' && naBusca) {
          e.preventDefault(); e.stopPropagation();
          if (visiveis.length) escolherItem(visiveis[0]);
        } else if (e.key === 'Escape' && aberta && !fixa) { e.stopPropagation(); fechar(); }
      }
    };
  },
  listaDeCategorias(f) {
    const nomes = this.categorias(f.k);
    return this.lista('cat', { rotulo: 'Categoria', valor: f.cat, escolher: (cat) => this.muda({ cat }), fixa: nomes.length <= 6, opcoes: [...nomes.map((nome) => ({ id: nome, nome, ic: this.icone(nome, f.k) })), { id: '__nova', nome: 'Criar outra', ic: 'M12 5v14M5 12h14', sempre: true }] });
  },
  /* Primeiro como pagou; embaixo, de qual banco saiu. Dinheiro não tem banco. */
  listasDePagamento(f, parcelada, arte) {
    const bancos = this.state.cartoes.filter((c) => !c.arquivado || c.id === f.banco).map((c) => ({ id: c.id, nome: c.nome, arte: arte(c) }));
    return {
      listaMeio: this.lista('meio', { rotulo: 'Pago com', valor: f.forma, aviso: 'Escolha a forma', escolher: (forma) => this.muda({ forma }), opcoes: FORMAS.filter((x) => !parcelada || podeParcelar(x.id)).map(({ id, nome, ic }) => ({ id, nome, ic })) }),
      pedeBanco: temBanco(f.forma),
      listaBanco: this.lista('banco', {
        rotulo: 'Banco', valor: f.banco, aviso: bancos.length ? 'Escolha o banco' : 'Nenhum banco cadastrado', opcoes: [...bancos, { id: '__novo', nome: 'Adicionar banco', ic: 'M12 5v14M5 12h14', sempre: true }],
        escolher: (banco) => (banco === '__novo' ? this.abrir({ k: 'cartao', nome: '', cor: CORES[3][1], img: '', vence: '', fecha: '', volta: this.state.f }) : this.muda({ banco }))
      })
    };
  }
});

MODELOS.janela = `
<sc-if value="{{ dialogo }}">
<div class="cortina" onKeyDown="{{ tecla }}">
<div class="janela" role="dialog" aria-modal="true" aria-label="{{ dTitulo }}">
<div class="janela-topo"><h2>{{ dTitulo }}</h2><button type="button" class="fechar" aria-label="Fechar" onClick="{{ fechar }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"></path></svg></button></div>
<div class="corpo">
<sc-if value="{{ eItem }}"><div class="segmento" role="group" aria-label="Frequência"><sc-for list="{{ opTipo }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></sc-if>
<sc-if value="{{ nomeAntes }}"><label class="rotulo">{{ rotNome }}<input class="campo" ref="{{ foco }}" value="{{ f.nome }}" onChange="{{ set.nome }}"></label></sc-if>
<sc-if value="{{ escolheCat }}"><div class="campo-lista"><span class="rotulo">Categoria</span><div class="lista  {{ listaLimite.classe }}" data-lista="{{ listaLimite.id }}" onKeyDown="{{ listaLimite.tecla }}"><sc-if value="{{ listaLimite.campo }}"><button type="button" class="campo lista-campo" aria-haspopup="listbox" aria-expanded="{{ listaLimite.aberta }}" aria-label="{{ listaLimite.alt }}" onClick="{{ listaLimite.alternar }}"><sc-if value="{{ listaLimite.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ listaLimite.ic }}"></path></svg></sc-if><sc-if value="{{ listaLimite.sinal }}"><span class="sinal">{{ listaLimite.sinal }}</span></sc-if><sc-if value="{{ listaLimite.arte }}"><span class="mini" aria-hidden="true" style="background: {{ listaLimite.arte }}"></span></sc-if><span class="lista-nome">{{ listaLimite.nome }}</span><svg class="ic lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9.500 5 5 5-5"></path></svg></button></sc-if><sc-if value="{{ listaLimite.aberta }}"><div class="lista-painel"><sc-if value="{{ listaLimite.temBusca }}"><label class="com-ic lista-busca"><span class="sr">Buscar na lista</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500"></path></svg><input class="campo" type="search" placeholder="Buscar" value="{{ listaLimite.q }}" onChange="{{ listaLimite.mudarQ }}"></label></sc-if><div class="lista-opcoes" role="listbox" aria-label="{{ listaLimite.rotulo }}"><sc-for list="{{ listaLimite.itens }}" as="op"><sc-if value="{{ op.titulo }}"><div class="lista-grupo" role="presentation">{{ op.titulo }}</div></sc-if><button type="button" class="opcao {{ op.classe }}" role="option" aria-selected="{{ op.on }}" onClick="{{ op.pick }}"><span class="selo"><sc-if value="{{ op.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ op.ic }}"></path></svg></sc-if><sc-if value="{{ op.sinal }}"><span class="sinal">{{ op.sinal }}</span></sc-if><sc-if value="{{ op.arte }}"><span class="mini" aria-hidden="true" style="background: {{ op.arte }}"></span></sc-if></span><span class="opcao-nome">{{ op.nome }}</span><sc-if value="{{ op.detalhe }}"><small>{{ op.detalhe }}</small></sc-if><sc-if value="{{ op.on }}"><svg class="ic certo" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg></sc-if></button></sc-for></div><sc-if value="{{ listaLimite.vazio }}"><p class="nota lista-vazia" role="status">Nada com esse nome.</p></sc-if></div></sc-if></div></div></sc-if>
<sc-if value="{{ pedeValor }}">
<div class="lado">
<label class="rotulo">{{ rotValor }}<input class="campo valor" ref="{{ focoValor }}" inputmode="{{ teclado }}" placeholder="0,00" value="{{ f.valor }}" onChange="{{ set.valor }}"></label>
<sc-if value="{{ eItem }}"><label class="rotulo">{{ rotData }}<input class="campo" type="date" value="{{ f.data }}" onChange="{{ set.data }}"></label></sc-if>
</div>
</sc-if>
<sc-if value="{{ eCaixa }}"><div class="lado"><label class="rotulo">Quanto quer juntar (opcional)<input class="campo valor" inputmode="decimal" placeholder="0,00" value="{{ f.meta }}" onChange="{{ set.meta }}"></label><label class="rotulo">Até quando (opcional)<input class="campo" type="date" value="{{ f.prazo }}" onChange="{{ set.prazo }}"></label></div></sc-if>
<sc-if value="{{ eLimite }}"><sc-if value="{{ notaLimite }}"><p class="nota explica">{{ notaLimite }}</p></sc-if><div class="opcoes" role="group" aria-label="Por quanto tempo"><sc-for list="{{ opLimite }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}"><b>{{ o.nome }}</b><small>{{ o.dica }}</small></button></sc-for></div></sc-if>
<sc-if value="{{ nomeDepois }}"><label class="rotulo">{{ rotNome }}<input class="campo" value="{{ f.nome }}" onChange="{{ set.nome }}"></label></sc-if>
<sc-if value="{{ pedeParcela }}">
<div class="lado">
<div class="segmento" role="group" aria-label="Forma da compra"><sc-for list="{{ opModo }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div>
<sc-if value="{{ parcelada }}"><label class="rotulo">Quantos meses<input class="campo" type="number" min="2" max="120" value="{{ f.parc }}" onChange="{{ set.parc }}"></label></sc-if>
</div>
<sc-if value="{{ antecipar }}"><button type="button" class="elo antecipar" onClick="{{ antecipar }}">Antecipar parcelas desta compra</button></sc-if>
</sc-if>
<sc-if value="{{ eItem }}">
<div class="lado">
<div class="campo-lista"><span class="rotulo">Categoria</span><div class="lista  {{ listaCat.classe }}" data-lista="{{ listaCat.id }}" onKeyDown="{{ listaCat.tecla }}"><sc-if value="{{ listaCat.campo }}"><button type="button" class="campo lista-campo" aria-haspopup="listbox" aria-expanded="{{ listaCat.aberta }}" aria-label="{{ listaCat.alt }}" onClick="{{ listaCat.alternar }}"><sc-if value="{{ listaCat.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ listaCat.ic }}"></path></svg></sc-if><sc-if value="{{ listaCat.sinal }}"><span class="sinal">{{ listaCat.sinal }}</span></sc-if><sc-if value="{{ listaCat.arte }}"><span class="mini" aria-hidden="true" style="background: {{ listaCat.arte }}"></span></sc-if><span class="lista-nome">{{ listaCat.nome }}</span><svg class="ic lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9.500 5 5 5-5"></path></svg></button></sc-if><sc-if value="{{ listaCat.aberta }}"><div class="lista-painel"><sc-if value="{{ listaCat.temBusca }}"><label class="com-ic lista-busca"><span class="sr">Buscar na lista</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500"></path></svg><input class="campo" type="search" placeholder="Buscar" value="{{ listaCat.q }}" onChange="{{ listaCat.mudarQ }}"></label></sc-if><div class="lista-opcoes" role="listbox" aria-label="{{ listaCat.rotulo }}"><sc-for list="{{ listaCat.itens }}" as="op"><sc-if value="{{ op.titulo }}"><div class="lista-grupo" role="presentation">{{ op.titulo }}</div></sc-if><button type="button" class="opcao {{ op.classe }}" role="option" aria-selected="{{ op.on }}" onClick="{{ op.pick }}"><span class="selo"><sc-if value="{{ op.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ op.ic }}"></path></svg></sc-if><sc-if value="{{ op.sinal }}"><span class="sinal">{{ op.sinal }}</span></sc-if><sc-if value="{{ op.arte }}"><span class="mini" aria-hidden="true" style="background: {{ op.arte }}"></span></sc-if></span><span class="opcao-nome">{{ op.nome }}</span><sc-if value="{{ op.detalhe }}"><small>{{ op.detalhe }}</small></sc-if><sc-if value="{{ op.on }}"><svg class="ic certo" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg></sc-if></button></sc-for></div><sc-if value="{{ listaCat.vazio }}"><p class="nota lista-vazia" role="status">Nada com esse nome.</p></sc-if></div></sc-if></div></div>
<sc-if value="{{ catNova }}"><label class="rotulo">Nome da categoria<input class="campo" value="{{ f.novaCat }}" onChange="{{ set.novaCat }}"></label></sc-if>
</div>
</sc-if>
<sc-if value="{{ eDespesa }}">
<div class="campo-lista"><span class="rotulo">Pago com</span><div class="lista  {{ listaMeio.classe }}" data-lista="{{ listaMeio.id }}" onKeyDown="{{ listaMeio.tecla }}"><sc-if value="{{ listaMeio.campo }}"><button type="button" class="campo lista-campo" aria-haspopup="listbox" aria-expanded="{{ listaMeio.aberta }}" aria-label="{{ listaMeio.alt }}" onClick="{{ listaMeio.alternar }}"><sc-if value="{{ listaMeio.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ listaMeio.ic }}"></path></svg></sc-if><sc-if value="{{ listaMeio.sinal }}"><span class="sinal">{{ listaMeio.sinal }}</span></sc-if><sc-if value="{{ listaMeio.arte }}"><span class="mini" aria-hidden="true" style="background: {{ listaMeio.arte }}"></span></sc-if><span class="lista-nome">{{ listaMeio.nome }}</span><svg class="ic lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9.500 5 5 5-5"></path></svg></button></sc-if><sc-if value="{{ listaMeio.aberta }}"><div class="lista-painel"><sc-if value="{{ listaMeio.temBusca }}"><label class="com-ic lista-busca"><span class="sr">Buscar na lista</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500"></path></svg><input class="campo" type="search" placeholder="Buscar" value="{{ listaMeio.q }}" onChange="{{ listaMeio.mudarQ }}"></label></sc-if><div class="lista-opcoes" role="listbox" aria-label="{{ listaMeio.rotulo }}"><sc-for list="{{ listaMeio.itens }}" as="op"><sc-if value="{{ op.titulo }}"><div class="lista-grupo" role="presentation">{{ op.titulo }}</div></sc-if><button type="button" class="opcao {{ op.classe }}" role="option" aria-selected="{{ op.on }}" onClick="{{ op.pick }}"><span class="selo"><sc-if value="{{ op.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ op.ic }}"></path></svg></sc-if><sc-if value="{{ op.sinal }}"><span class="sinal">{{ op.sinal }}</span></sc-if><sc-if value="{{ op.arte }}"><span class="mini" aria-hidden="true" style="background: {{ op.arte }}"></span></sc-if></span><span class="opcao-nome">{{ op.nome }}</span><sc-if value="{{ op.detalhe }}"><small>{{ op.detalhe }}</small></sc-if><sc-if value="{{ op.on }}"><svg class="ic certo" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg></sc-if></button></sc-for></div><sc-if value="{{ listaMeio.vazio }}"><p class="nota lista-vazia" role="status">Nada com esse nome.</p></sc-if></div></sc-if></div></div>
<sc-if value="{{ pedeBanco }}"><div class="campo-lista"><span class="rotulo">Banco</span><div class="lista  {{ listaBanco.classe }}" data-lista="{{ listaBanco.id }}" onKeyDown="{{ listaBanco.tecla }}"><sc-if value="{{ listaBanco.campo }}"><button type="button" class="campo lista-campo" aria-haspopup="listbox" aria-expanded="{{ listaBanco.aberta }}" aria-label="{{ listaBanco.alt }}" onClick="{{ listaBanco.alternar }}"><sc-if value="{{ listaBanco.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ listaBanco.ic }}"></path></svg></sc-if><sc-if value="{{ listaBanco.sinal }}"><span class="sinal">{{ listaBanco.sinal }}</span></sc-if><sc-if value="{{ listaBanco.arte }}"><span class="mini" aria-hidden="true" style="background: {{ listaBanco.arte }}"></span></sc-if><span class="lista-nome">{{ listaBanco.nome }}</span><svg class="ic lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9.500 5 5 5-5"></path></svg></button></sc-if><sc-if value="{{ listaBanco.aberta }}"><div class="lista-painel"><sc-if value="{{ listaBanco.temBusca }}"><label class="com-ic lista-busca"><span class="sr">Buscar na lista</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500"></path></svg><input class="campo" type="search" placeholder="Buscar" value="{{ listaBanco.q }}" onChange="{{ listaBanco.mudarQ }}"></label></sc-if><div class="lista-opcoes" role="listbox" aria-label="{{ listaBanco.rotulo }}"><sc-for list="{{ listaBanco.itens }}" as="op"><sc-if value="{{ op.titulo }}"><div class="lista-grupo" role="presentation">{{ op.titulo }}</div></sc-if><button type="button" class="opcao {{ op.classe }}" role="option" aria-selected="{{ op.on }}" onClick="{{ op.pick }}"><span class="selo"><sc-if value="{{ op.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ op.ic }}"></path></svg></sc-if><sc-if value="{{ op.sinal }}"><span class="sinal">{{ op.sinal }}</span></sc-if><sc-if value="{{ op.arte }}"><span class="mini" aria-hidden="true" style="background: {{ op.arte }}"></span></sc-if></span><span class="opcao-nome">{{ op.nome }}</span><sc-if value="{{ op.detalhe }}"><small>{{ op.detalhe }}</small></sc-if><sc-if value="{{ op.on }}"><svg class="ic certo" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg></sc-if></button></sc-for></div><sc-if value="{{ listaBanco.vazio }}"><p class="nota lista-vazia" role="status">Nada com esse nome.</p></sc-if></div></sc-if></div></div></sc-if>
</sc-if>
<sc-if value="{{ ePagar }}"><div class="entre alvo"><b>{{ alvoNome }}</b><span class="num">{{ alvoValor }}</span></div></sc-if>
<sc-if value="{{ pedeEscopo }}"><div><span class="rotulo" id="quais-parcelas" style="margin-bottom: 6px">Quais parcelas foram pagas</span><div class="segmento" role="group" aria-labelledby="quais-parcelas"><sc-for list="{{ opQuantas }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div>
<sc-if value="{{ pedeQuais }}"><div class="talao" role="group" aria-label="Parcelas"><sc-for list="{{ quaisParcelas }}" as="p"><button type="button" class="{{ p.classe }}" aria-pressed="{{ p.on }}" aria-label="{{ p.alt }}" disabled="{{ p.trava }}" onClick="{{ p.pick }}"><b>{{ p.n }}</b><small>{{ p.mes }}</small></button></sc-for></div></sc-if></div></sc-if>
<sc-if value="{{ pedeTotal }}"><label class="rotulo">{{ rotTotal }}<input class="campo valor" inputmode="decimal" value="{{ f.valor }}" onChange="{{ set.valor }}"></label></sc-if>
<sc-if value="{{ pedeResto }}"><div><span class="rotulo" id="o-que-falta" style="margin-bottom: 6px">E o que falta?</span><div class="segmento" role="group" aria-labelledby="o-que-falta"><sc-for list="{{ opResto }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></div></sc-if>
<sc-if value="{{ textoCaixa }}"><p class="nota explica">{{ textoCaixa }}</p></sc-if>
<sc-if value="{{ temOpcoes }}"><div class="opcoes" role="group" aria-label="O que fazer"><sc-for list="{{ opExcluir }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}"><b>{{ o.nome }}</b><small>{{ o.dica }}</small></button></sc-for></div></sc-if>
<sc-if value="{{ notaExcluir }}"><p class="nota explica">{{ notaExcluir }}</p></sc-if>
<sc-if value="{{ eRetirar }}">
<div class="entre" style="align-items: center; margin-top: -12px"><p class="nota" style="margin: 0">{{ temNaCaixa }}</p><button type="button" class="elo" onClick="{{ retirarTudo }}">Retirar tudo</button></div>
</sc-if>
<sc-if value="{{ pedeDestino }}"><div><span class="rotulo" id="destino" style="margin-bottom: 6px">Para onde vai</span><div class="opcoes" role="group" aria-labelledby="destino"><sc-for list="{{ opDestino }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}"><b>{{ o.nome }}</b><small>{{ o.dica }}</small></button></sc-for></div></div></sc-if>
<sc-if value="{{ novaDespesa }}"><div class="linha-chave"><span><b>Já foi pago</b><sc-if value="{{ pagoNota }}"><small>{{ pagoNota }}</small></sc-if></span><button type="button" class="chave" role="switch" aria-checked="{{ pago }}" aria-label="Já foi pago" onClick="{{ alternarPago }}"><i></i></button></div></sc-if>
<sc-if value="{{ pedeOrigem }}"><div class="campo-lista"><span class="rotulo">De onde saiu o dinheiro</span><div class="lista  {{ listaOrigem.classe }}" data-lista="{{ listaOrigem.id }}" onKeyDown="{{ listaOrigem.tecla }}"><sc-if value="{{ listaOrigem.campo }}"><button type="button" class="campo lista-campo" aria-haspopup="listbox" aria-expanded="{{ listaOrigem.aberta }}" aria-label="{{ listaOrigem.alt }}" onClick="{{ listaOrigem.alternar }}"><sc-if value="{{ listaOrigem.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ listaOrigem.ic }}"></path></svg></sc-if><sc-if value="{{ listaOrigem.sinal }}"><span class="sinal">{{ listaOrigem.sinal }}</span></sc-if><sc-if value="{{ listaOrigem.arte }}"><span class="mini" aria-hidden="true" style="background: {{ listaOrigem.arte }}"></span></sc-if><span class="lista-nome">{{ listaOrigem.nome }}</span><svg class="ic lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9.500 5 5 5-5"></path></svg></button></sc-if><sc-if value="{{ listaOrigem.aberta }}"><div class="lista-painel"><sc-if value="{{ listaOrigem.temBusca }}"><label class="com-ic lista-busca"><span class="sr">Buscar na lista</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500"></path></svg><input class="campo" type="search" placeholder="Buscar" value="{{ listaOrigem.q }}" onChange="{{ listaOrigem.mudarQ }}"></label></sc-if><div class="lista-opcoes" role="listbox" aria-label="{{ listaOrigem.rotulo }}"><sc-for list="{{ listaOrigem.itens }}" as="op"><sc-if value="{{ op.titulo }}"><div class="lista-grupo" role="presentation">{{ op.titulo }}</div></sc-if><button type="button" class="opcao {{ op.classe }}" role="option" aria-selected="{{ op.on }}" onClick="{{ op.pick }}"><span class="selo"><sc-if value="{{ op.ic }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ op.ic }}"></path></svg></sc-if><sc-if value="{{ op.sinal }}"><span class="sinal">{{ op.sinal }}</span></sc-if><sc-if value="{{ op.arte }}"><span class="mini" aria-hidden="true" style="background: {{ op.arte }}"></span></sc-if></span><span class="opcao-nome">{{ op.nome }}</span><sc-if value="{{ op.detalhe }}"><small>{{ op.detalhe }}</small></sc-if><sc-if value="{{ op.on }}"><svg class="ic certo" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"></path></svg></sc-if></button></sc-for></div><sc-if value="{{ listaOrigem.vazio }}"><p class="nota lista-vazia" role="status">Nada com esse nome.</p></sc-if></div></sc-if></div></div></sc-if>
<sc-if value="{{ pedeNota }}"><label class="rotulo">{{ rotNota }}<input class="campo" value="{{ f.nota }}" onChange="{{ set.nota }}"></label></sc-if>
<sc-if value="{{ pedeEstorno }}"><div class="lado"><label class="rotulo">Quanto voltou<input class="campo valor" inputmode="decimal" placeholder="0,00" value="{{ f.valor }}" onChange="{{ set.valor }}"></label><label class="rotulo">Quando voltou<input class="campo" type="date" value="{{ f.data }}" onChange="{{ set.data }}"></label></div></sc-if>
<sc-if value="{{ pedeQuando }}"><label class="rotulo">{{ rotQuando }}<input class="campo" type="date" value="{{ f.data }}" onChange="{{ set.data }}"></label></sc-if>
<sc-if value="{{ pedeEstorno }}"><div><span class="rotulo" id="volta" style="margin-bottom: 6px">Para onde voltou</span><div class="segmento" role="group" aria-labelledby="volta"><sc-for list="{{ opVolta }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></div><p class="nota explica">{{ pagoNaCompra }}</p></sc-if>
<sc-if value="{{ eSimular }}">
<div class="segmento" role="group" aria-label="Repetição"><sc-for list="{{ opRepete }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div>
<div class="lado"><label class="rotulo">{{ rotDataSim }}<input class="campo" type="date" value="{{ f.data }}" onChange="{{ set.data }}"></label><sc-if value="{{ pedeVezes }}"><label class="rotulo">Em quantas vezes<input class="campo" type="number" min="2" max="120" value="{{ f.parc }}" onChange="{{ set.parc }}"></label></sc-if></div>
<p class="dica">É só uma simulação. Nada disso entra nos seus lançamentos.</p>
</sc-if>
<sc-if value="{{ eValor }}">
<div class="opcoes" role="group" aria-label="Por quanto tempo"><sc-for list="{{ opEscopo }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}"><b>{{ o.nome }}</b><small>{{ o.dica }}</small></button></sc-for></div>
<sc-if value="{{ algunsMeses }}"><label class="rotulo">Quantos meses<input class="campo" type="number" min="2" max="60" value="{{ f.n }}" onChange="{{ set.n }}"></label></sc-if>
</sc-if>
<sc-if value="{{ eCartao }}">
<div class="arte"><div class="cartao {{ previaClasse }}" style="background: {{ previa }}"><span>{{ previaNome }}</span></div>
<div class="cores" role="group" aria-label="Cor do cartão"><sc-for list="{{ opCor }}" as="o"><button type="button" aria-label="{{ o.nome }}" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}" style="background: {{ o.cor }}"></button></sc-for></div></div>
<div class="rotulo">Imagem do cartão original<label class="arquivo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4ZM4 16l4.500-4.500 4 4 2.500-2.500 5 5M15 9h.01"></path></svg>{{ imagemRotulo }}<input type="file" accept="image/*" aria-label="Imagem do cartão original" onChange="{{ lerImagem }}"></label></div>
<div class="lado"><label class="rotulo">Dia do vencimento<input class="campo" type="number" min="1" max="31" placeholder="Opcional" value="{{ f.vence }}" onChange="{{ set.vence }}"></label><label class="rotulo">Dia do fechamento<input class="campo" type="number" min="1" max="31" placeholder="Opcional" value="{{ f.fecha }}" onChange="{{ set.fecha }}"></label></div>
<sc-if value="{{ temImagem }}"><button type="button" class="elo" onClick="{{ tirarImagem }}" style="justify-self: start; margin-top: -10px">Tirar a imagem e usar a cor</button></sc-if>
</sc-if>
<sc-if value="{{ eCategoria }}">
<div><span class="rotulo" id="icone-cat">Ícone</span>
<div class="icones" role="group" aria-labelledby="icone-cat"><sc-for list="{{ opIcone }}" as="o"><button type="button" aria-label="{{ o.nome }}" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ o.d }}"></path></svg></button></sc-for></div></div>
</sc-if>
<sc-if value="{{ eDoMes }}"><p class="nota explica">{{ notaDoMes }}</p><sc-for list="{{ gruposDoMes }}" as="g"><div class="grupo-do-mes"><div class="titulo-acao"><h3>{{ g.nome }}</h3><span class="suave">{{ g.soma }}</span></div><ul class="do-mes"><sc-for list="{{ g.linhas }}" as="x"><li><span class="num">{{ x.dia }}</span><span><b>{{ x.nome }}</b><small>{{ x.texto }}</small></span><span class="num {{ x.classe }}">{{ x.valor }}</span></li></sc-for></ul></div></sc-for><sc-if value="{{ semDoMes }}"><p class="vazio">Nada comprometido neste mês.</p></sc-if><button type="button" class="botao linha" onClick="{{ verNoCalendario }}">Ver no calendário</button></sc-if>
<sc-if value="{{ eCarnes }}">
<label class="com-ic"><span class="sr">Buscar carnê</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500"></path></svg><input class="campo" type="search" ref="{{ foco }}" placeholder="Buscar por nome, cartão ou categoria" value="{{ f.q }}" onChange="{{ mudarBusca }}"></label>
<sc-if value="{{ temResultado }}"><div class="lista-carnes"><ul class="carnes"><sc-for list="{{ listaCarnes }}" as="k"><li>
<div class="entre"><b>{{ k.nome }}</b><span>{{ k.parcela }} por mês</span></div>
<div class="carne" role="img" aria-label="{{ k.alt }}"><sc-for list="{{ k.blocos }}" as="b"><i class="{{ b.classe }}">{{ b.n }}</i></sc-for></div>
<div class="entre pe-carne"><span class="suave">{{ k.texto }}</span><sc-if value="{{ k.antecipar }}"><button type="button" class="elo" onClick="{{ k.antecipar }}">Antecipar parcelas</button></sc-if></div>
</li></sc-for></ul></div><p class="nota" role="status">{{ resumoCarnes }}</p></sc-if>
<sc-if value="{{ semResultado }}"><p class="lista-carnes nada" role="status">Nenhum carnê com essa busca. Confira o nome ou apague parte dele.</p></sc-if>
</sc-if>
<sc-if value="{{ eAntecipar }}">
<div><p class="ante-nome">{{ anteNome }}</p><p class="nota">{{ anteNota }}</p>
<div class="talao" role="group" aria-label="Parcelas"><sc-for list="{{ parcelasTalao }}" as="p"><button type="button" class="{{ p.classe }}" aria-pressed="{{ p.on }}" aria-label="{{ p.alt }}" disabled="{{ p.trava }}" onClick="{{ p.pick }}"><b>{{ p.n }}</b><small>{{ p.mes }}</small></button></sc-for></div>
<sc-if value="{{ marcarTodas }}"><button type="button" class="elo" onClick="{{ marcarTodas }}">{{ marcarTodasNome }}</button></sc-if></div>
<sc-if value="{{ temMarcadas }}">
<div class="lado"><label class="rotulo">{{ rotAnteValor }}<input class="campo valor" inputmode="decimal" value="{{ f.valor }}" onChange="{{ set.valor }}"></label><label class="rotulo">{{ rotAnteData }}<input class="campo" type="date" value="{{ f.data }}" onChange="{{ mudarDataPag }}"></label></div>
</sc-if>
<sc-if value="{{ perguntaSaida }}"><div><span class="rotulo" id="saiu-da-conta" style="margin-bottom: 6px">O dinheiro saiu da conta?</span><div class="segmento" role="group" aria-labelledby="saiu-da-conta"><sc-for list="{{ opSaida }}" as="o"><button type="button" aria-pressed="{{ o.on }}" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for></div></div></sc-if>
</sc-if>
<sc-if value="{{ eMoeda }}">
<div><label class="rotulo">{{ cotacaoRotulo }}<input class="campo valor" inputmode="decimal" placeholder="0,00" value="{{ f.cotacao }}" onChange="{{ set.cotacao }}"></label>
<p class="nota" role="status">{{ cotacaoEstado }}</p></div>
</sc-if>
<sc-if value="{{ dica }}"><p class="dica">{{ dica }}</p></sc-if>
<sc-if value="{{ erro }}"><p class="erro" role="alert">{{ erro }}</p></sc-if>
</div>
<sc-if value="{{ temSalvar }}"><div class="pe"><sc-for list="{{ perigos }}" as="o"><button type="button" class="botao perigo" onClick="{{ o.pick }}">{{ o.nome }}</button></sc-for><button type="button" class="{{ acaoClasse }}" onClick="{{ salvar }}">{{ dAcao }}</button></div></sc-if>
</div>
</div>
</sc-if>
`;

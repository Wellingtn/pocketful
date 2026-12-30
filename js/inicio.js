'use strict';
/* Liga o app à página. É o último arquivo a carregar. */
/* O GitHub Pages guarda arquivos por alguns minutos. Se a página e os arquivos forem de versões diferentes, recarrega uma vez;
   se continuar assim, avisa e para antes de tocar nos dados. */
const daPagina = document.documentElement.dataset.versao, marcaRecarga = 'pocketful-recarga';
if (daPagina !== VERSAO) {
  const jaTentou = sessionStorage.getItem(marcaRecarga) === daPagina + VERSAO;
  if (!jaTentou) { sessionStorage.setItem(marcaRecarga, daPagina + VERSAO); location.reload(); }
  document.getElementById('vinheta').remove();
  document.getElementById('app').textContent = jaTentou ? 'O Pocketful está sendo atualizado. Seus dados estão guardados. Tente de novo em alguns minutos.' : '';
  throw new Error('versões misturadas: página ' + daPagina + ', arquivos ' + VERSAO);
}
/* A conversão dos dados não bateu, não coube ou os dados são de uma versão mais nova: para antes de gravar e entrega o que está guardado. */
function parar(e) {
  const casa = document.getElementById('app'), por = (tag, texto) => { const x = document.createElement(tag); x.textContent = texto; casa.append(x); return x; };
  casa.className = 'parada';
  por('h1', 'Seus dados estão guardados, mas não abriram');
  por('p', { 'migração': 'Os totais não bateram ao passar para o formato novo, então nada foi alterado.', 'espaço': 'Não há espaço no navegador para o formato novo, então nada foi alterado.', 'versão nova': 'Eles são de uma versão mais nova do Pocketful. Atualize a página em alguns minutos.' }[e.message]);
  const b = por('button', 'Baixar meus dados');
  b.className = 'botao cheio'; b.type = 'button'; b.addEventListener('click', () => baixarArquivo('pocketful-meus-dados.json', 'application/json', e.bruto));
  const a = por('a', 'Avisar sobre o problema'); a.href = REPOSITORIO + '/issues/new'; a.className = 'elo';
}
let app;
try { app = new App(); } catch (e) { if (e.bruto === undefined) throw e; document.getElementById('vinheta').remove(); parar(e); throw e; }
app.setState({});
addEventListener('hashchange', () => { const r = lerRota('painel'), s = app.state; if (r.tela !== s.tela || r.sub !== s.sub) app.setState({ ...r, f: null, menu: false, dia: null }); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && (app.state.f || app.state.menu)) app.fechar(); });
addEventListener('click', (e) => { if (app.state.lista && !e.target.closest('.lista')) app.setState({ lista: '' }); });
/* A vinheta some sozinha; um toque pula. */
const vinheta = document.getElementById('vinheta');
vinheta.addEventListener('animationend', (e) => { if (e.target === vinheta) vinheta.remove(); });
vinheta.addEventListener('click', () => vinheta.remove());
temaDoSistema.addEventListener('change', () => app.desenhar());
/* A página pode ficar aberta de um dia para o outro. */
addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && app.registrarDia()) app.desenhar(); });
/* Mantém duas abas abertas com os mesmos dados. */
addEventListener('storage', (e) => {
  if (!e.newValue) return;
  try {
    if (e.key === CHAVE) app.state = { ...app.state, ...conferir(JSON.parse(e.newValue)), volta: null };
    else if (e.key === CHAVE_CONFIG) app.state = { ...app.state, config: conferirConfig(JSON.parse(e.newValue)) };
    else return;
    app.desenhar();
  } catch (x) { /* ignora escrita inválida */ }
});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

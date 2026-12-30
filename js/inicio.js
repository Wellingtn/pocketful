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
const app = new App();
app.setState({});
addEventListener('hashchange', () => { const r = lerRota('painel'), s = app.state; if (r.tela !== s.tela || r.sub !== s.sub) app.setState({ ...r, f: null, menu: false, dia: null }); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && (app.state.f || app.state.menu)) app.fechar(); });
addEventListener('click', (e) => { if (app.state.lista && !e.target.closest('.lista')) app.setState({ lista: '' }); });
/* A vinheta some sozinha; um toque pula. */
const vinheta = document.getElementById('vinheta');
vinheta.addEventListener('animationend', (e) => { if (e.target === vinheta) vinheta.remove(); });
vinheta.addEventListener('click', () => vinheta.remove());
temaDoSistema.addEventListener('change', () => app.desenhar());
/* Mantém duas abas abertas com os mesmos dados. */
addEventListener('storage', (e) => {
  if (!e.newValue) return;
  try {
    if (e.key === CHAVE) Object.assign(app.state, conferir(JSON.parse(e.newValue)), { volta: null });
    else if (e.key === CHAVE_CONFIG) app.state.config = conferirConfig(JSON.parse(e.newValue));
    else return;
    app.desenhar();
  } catch (x) { /* ignora escrita inválida */ }
});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

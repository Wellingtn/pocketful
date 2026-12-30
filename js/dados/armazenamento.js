'use strict';
/* Tudo o que lê ou grava no navegador passa por aqui. */
const CHAVE = 'pocketful', CHAVE_ANTIGA = 'controle-de-gastos', CHAVE_CONFIG = 'controle-de-gastos-config', CHAVE_CONVERSAO = 'pocketful-antes-da-conversao', PROBLEMA = '-com-problema';

let avisoInicial = '';
const ler = (chave) => { try { return localStorage.getItem(chave); } catch (e) { avisoInicial = 'Este navegador está bloqueando o salvamento.'; return null; } };
/* Abre os dados. Os de versões até a 2.5 ficam em outra chave, que nunca é alterada: são lidos, convertidos, conferidos e só então gravados na nova.
   Se a conversão não bater, dá erro com o texto original junto, para a página parar e oferecer os dados. */
function carregar() {
  const novo = ler(CHAVE), antigo = novo ? null : ler(CHAVE_ANTIGA), bruto = novo || antigo;
  if (!bruto) return vazio();
  try {
    const d = conferir(JSON.parse(bruto));
    if (antigo) { if (!gravar(CHAVE, compactar(d))) { const e = new Error('espaço'); e.bruto = bruto; throw e; } avisoInicial = 'Seus dados passaram para o formato novo. Os antigos continuam guardados.'; }
    if (d.separados.length && !avisoInicial) avisoInicial = '';
    return d;
  } catch (e) {
    if (antigo && ['migração', 'espaço'].includes(e.message)) { e.bruto = bruto; throw e; }
    try { localStorage.setItem((novo ? CHAVE : CHAVE_ANTIGA) + PROBLEMA, bruto); } catch (x) { /* sem espaço para a cópia */ }
    avisoInicial = e.message === 'versão nova' ? 'Os dados são de uma versão mais nova. Atualize a página.' : 'Não consegui ler os dados salvos. Uma cópia está em Configurações, Dados e backup.';
    if (e.message === 'versão nova') { e.bruto = bruto; throw e; }
    return vazio();
  }
}

/* ---------- Preferências ---------- */
const OPCOES = {
  tema: ['claro', 'escuro', 'auto'], nav: ['dock', 'lateral'], grafico: ['regua', 'colunas'], texto: ['normal', 'grande'],
  inicio: ['painel', 'lancamentos', 'contas', 'cartoes', 'orcamento', 'caixinhas'], periodo: ['6', '3', '12'], contas: ['lista', 'calendario'], lembrete: ['0', '15', '30'], animar: [true, false], ocultar: [false, true], converter: [true, false]
};
/* A primeira opção de cada lista é a padrão, menos no lembrete. */
function conferirConfig(c) {
  const r = {};
  if (c && c.inicio === 'investimentos') c = { ...c, inicio: 'caixinhas' };
  Object.keys(OPCOES).forEach((k) => { r[k] = c && OPCOES[k].includes(c[k]) ? c[k] : k === 'lembrete' ? '30' : OPCOES[k][0]; });
  ['ultimoBackup', 'desde', 'adiado'].forEach((k) => { r[k] = c && DATA.test(c[k]) ? c[k] : ''; });
  r.novidade = c && typeof c.novidade === 'string' ? c.novidade : '';
  return r;
}
function carregarConfig() {
  try { return conferirConfig(JSON.parse(localStorage.getItem(CHAVE_CONFIG))); } catch (e) { return conferirConfig(null); }
}

/* Devolve falso quando o navegador não deixa gravar, por falta de espaço ou bloqueio. */
function gravar(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); return true; } catch (e) { return false; }
}
const apagarCopias = () => [CHAVE_ANTIGA, CHAVE_ANTIGA + PROBLEMA, CHAVE + PROBLEMA, CHAVE_CONVERSAO].forEach((k) => { try { localStorage.removeItem(k); } catch (e) { /* bloqueado */ } });
/* Uma marca curta do conteúdo, só para saber se ele mudou. */
const resumo = (d) => { const t = JSON.stringify(d); let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return t.length + ':' + h; };

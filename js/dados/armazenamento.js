'use strict';
/* Tudo o que lê ou grava no navegador passa por aqui. */
const CHAVE = 'controle-de-gastos', CHAVE_CONFIG = 'controle-de-gastos-config';

/* Verdadeiro quando os dados vieram de uma versão sem a marcação de pago: a data de corte precisa ser gravada logo. */
let migrou = false;
let avisoInicial = '';
function carregar() {
  let bruto = null;
  try {
    bruto = localStorage.getItem(CHAVE);
    if (!bruto) return vazio();
    const d = JSON.parse(bruto);
    migrou = !d.pagoDesde;
    return conferir(d);
  } catch (e) {
    try { if (bruto) localStorage.setItem(CHAVE + '-com-problema', bruto); } catch (x) { /* sem espaço para a cópia */ }
    avisoInicial = bruto ? 'Não consegui ler os dados salvos. Restaure um backup.' : 'Este navegador está bloqueando o salvamento.';
    return vazio();
  }
}

/* ---------- Preferências ---------- */
const OPCOES = {
  tema: ['claro', 'escuro', 'auto'], nav: ['dock', 'lateral'], grafico: ['regua', 'colunas'], texto: ['normal', 'grande'],
  inicio: ['painel', 'lancamentos', 'investimentos', 'cartoes'], lembrete: ['0', '15', '30'], animar: [true, false], ocultar: [false, true], converter: [true, false]
};
/* A primeira opção de cada lista é a padrão, menos no lembrete. */
function conferirConfig(c) {
  const r = {};
  Object.keys(OPCOES).forEach((k) => { r[k] = c && OPCOES[k].includes(c[k]) ? c[k] : k === 'lembrete' ? '30' : OPCOES[k][0]; });
  ['ultimoBackup', 'desde', 'adiado'].forEach((k) => { r[k] = c && DATA.test(c[k]) ? c[k] : ''; });
  return r;
}
function carregarConfig() {
  try { return conferirConfig(JSON.parse(localStorage.getItem(CHAVE_CONFIG))); } catch (e) { return conferirConfig(null); }
}

/* Devolve falso quando o navegador não deixa gravar, por falta de espaço ou bloqueio. */
function gravar(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); return true; } catch (e) { return false; }
}

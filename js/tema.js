'use strict';
/* Aplica o tema antes de desenhar, para a tela não piscar. CHAVE_TEMA */
try {
  const c = JSON.parse(localStorage.getItem('controle-de-gastos-config')) || {};
  const d = document.documentElement.dataset;
  d.tema = c.tema === 'escuro' || (c.tema === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'escuro' : 'claro';
  d.animar = c.animar === false ? 'nao' : 'sim';
  d.nav = c.nav === 'lateral' ? 'lateral' : 'dock';
} catch (e) { /* segue no claro */ }

'use strict';
/* Dinheiro: moeda em uso, arredondamento, leitura do que foi digitado e escrita na tela. */
const MOEDAS = [
  ['BRL', 'Real brasileiro'], ['USD', 'Dólar americano'], ['EUR', 'Euro'], ['GBP', 'Libra esterlina'], ['ARS', 'Peso argentino'], ['UYU', 'Peso uruguaio'], ['PYG', 'Guarani paraguaio'], ['CLP', 'Peso chileno'],
  ['BOB', 'Boliviano'], ['PEN', 'Sol peruano'], ['COP', 'Peso colombiano'], ['MXN', 'Peso mexicano'], ['CAD', 'Dólar canadense'], ['AUD', 'Dólar australiano'], ['CHF', 'Franco suíço'], ['JPY', 'Iene japonês'], ['CNY', 'Yuan chinês']
];
const NUM = new Intl.NumberFormat('pt-BR'), INT = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }), NUM6 = new Intl.NumberFormat('pt-BR', { maximumSignificantDigits: 7, useGrouping: false }), COMPACTO = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
const dinheiro = { codigo: '', oculto: false, formato: null, simbolo: '', casas: 2, unidade: 100 };
const formatoDe = (codigo) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: codigo });
/* Quando o português só tem a sigla (ARS, PYG), usa o símbolo local ($, ₲). */
const simboloCurto = (codigo) => { const de = (f) => f.formatToParts(1).find((p) => p.type === 'currency').value, s = de(formatoDe(codigo)); return s !== codigo ? s : de(new Intl.NumberFormat('pt-BR', { style: 'currency', currency: codigo, currencyDisplay: 'narrowSymbol' })); };
function usarMoeda(codigo, oculto) {
  dinheiro.oculto = oculto;
  if (dinheiro.codigo === codigo) return;
  const formato = formatoDe(codigo), casas = formato.resolvedOptions().maximumFractionDigits;
  Object.assign(dinheiro, { codigo, formato, casas, unidade: 10 ** casas, simbolo: formato.formatToParts(1).find((p) => p.type === 'currency').value });
}
const nomeMoeda = (codigo) => (MOEDAS.find((x) => x[0] === codigo) || [codigo, codigo])[1];
const real = (v) => (dinheiro.oculto ? dinheiro.simbolo + ' ••••' : dinheiro.formato.format(v));
const inteiro = (v) => (dinheiro.oculto ? '•••' : v >= 1e5 ? COMPACTO.format(v) : INT.format(v));
const cent = (v) => Math.round(v * dinheiro.unidade) / dinheiro.unidade;
const escreve = (v) => v.toFixed(dinheiro.casas).replace('.', ',');
const lerNumero = (t) => { t = String(t).replace(/[^\d.,]/g, ''); if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); else if (/\.\d{3}$/.test(t)) t = t.replace(/\./g, ''); return parseFloat(t) || 0; };
const lerValor = (t) => cent(lerNumero(t));
/* Na cotação o ponto sozinho é decimal: 5.680 é cinco reais e pouco, não cinco mil. */
const lerCotacao = (t) => { t = String(t).replace(/[^\d.,]/g, ''); return parseFloat(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t) || 0; };
/* Arredonda para cima até um número fácil de ler: 1, 2, 5, 10, 20, 50... */
const redondo = (v) => { const p = 10 ** Math.floor(Math.log10(v || 1)); return [1, 2, 5, 10].map((k) => k * p).find((k) => k >= v); };

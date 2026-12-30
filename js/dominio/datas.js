'use strict';
/* Datas e textos em português. */
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], SEMANA_INTEIRA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
/* Um mês é um número só: ano * 12 + mês. Assim dá para somar e comparar direto. */
const mk = (d) => { const p = d.split('-'); return +p[0] * 12 + +p[1] - 1; };
const nomeMes = (m) => MES[m % 12];
const curto = (m) => MES[m % 12].slice(0, 3);
const ano = (m) => Math.floor(m / 12);
const diasNo = (m) => new Date(ano(m), m % 12 + 1, 0).getDate();
const iso = (m, d) => ano(m) + '-' + String(m % 12 + 1).padStart(2, '0') + '-' + String(Math.min(d, diasNo(m))).padStart(2, '0');
const hoje = () => { const d = new Date(); return iso(d.getFullYear() * 12 + d.getMonth(), d.getDate()); };
/* Uma data de verdade, entre 2000 e 2099: 31 de fevereiro não passa. */
const DATA = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const dataReal = (d) => DATA.test(d) && +d.slice(8) <= diasNo(mk(d));
const diaDaSemana = (d) => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8)).getDay();
const diasAte = (d, h = hoje()) => Math.round((Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8)) - Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1, +h.slice(8))) / 864e5);
const diasDesde = (d) => Math.floor((Date.now() - new Date(d + 'T12:00:00').getTime()) / 864e5);
const diaMes = (d) => +d.slice(8) + ' de ' + nomeMes(mk(d));
const maiusc = (t) => t[0].toUpperCase() + t.slice(1);
const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
/* [8, 9, 10] vira "8 a 10"; [2, 5] vira "2 e 5". */
const emLista = (n) => (n.length > 2 && n.every((x, i) => !i || x === n[i - 1] + 1) ? n[0] + ' a ' + n[n.length - 1] : [n.slice(0, -1).join(', '), n[n.length - 1]].filter((x) => x !== '').join(' e '));
const soma = (a, f) => a.reduce((t, x) => t + f(x), 0);

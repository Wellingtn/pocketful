'use strict';
/* Abre o Pocketful no Node, com uma página de mentira: só o que o app usa do navegador, sem instalar nada.
   Os arquivos carregados são os que o index.html manda carregar, na mesma ordem. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const INDICE = path.resolve(process.env.POCKETFUL_INDICE || path.join(__dirname, '../../index.html'));

/* ---------- Página ---------- */
const partes = (sel) => sel.trim().split(/\s+(?![^[]*\])/).map((p) => ({
  tag: (p.match(/^[a-z][\w-]*/i) || [''])[0].toUpperCase(), id: (p.match(/#([\w-]+)/) || [])[1], classes: [...p.matchAll(/\.([\w-]+)/g)].map((m) => m[1]),
  attrs: [...p.matchAll(/\[([\w-]+)(?:=["']?([^\]"']*)["']?)?\]/g)].map((m) => [m[1], m[2]])
}));
const bate = (el, p) => (!p.tag || el.tagName.toUpperCase() === p.tag) && (!p.id || el.id === p.id) && p.classes.every((c) => (el.getAttribute('class') || '').split(/\s+/).includes(c)) && p.attrs.every(([k, v]) => (v === undefined ? el.attrs.has(k) : el.getAttribute(k) === v));
const combina = (el, sel) => sel.split(',').some((s) => {
  const l = partes(s);
  if (!bate(el, l[l.length - 1])) return false;
  let i = l.length - 2;
  for (let p = el.parentNode; p && i >= 0; p = p.parentNode) if (p.attrs && bate(p, l[i])) i--;
  return i < 0;
});
class No {
  constructor() { this.childNodes = []; this.parentNode = null; }
  get firstChild() { return this.childNodes[0] || null; }
  get nextSibling() { const l = this.parentNode ? this.parentNode.childNodes : []; return l[l.indexOf(this) + 1] || null; }
  get isConnected() { let p = this; while (p.parentNode) p = p.parentNode; return !!p.raiz; }
  get parentElement() { return this.parentNode; }
  insertBefore(no, antes) { no.remove(); this.childNodes.splice(antes ? this.childNodes.indexOf(antes) : this.childNodes.length, 0, no); no.parentNode = this; return no; }
  append(no) { this.insertBefore(no, null); }
  remove() { if (!this.parentNode) return; const l = this.parentNode.childNodes; l.splice(l.indexOf(this), 1); this.parentNode = null; }
  get textContent() { return this.childNodes.map((n) => n.textContent).join(''); }
  set textContent(t) { [...this.childNodes].forEach((n) => n.remove()); this.insertBefore(new Texto(t), null); }
  todos(sel) { return this.childNodes.flatMap((n) => (n.attrs ? [...(combina(n, sel) ? [n] : []), ...n.todos(sel)] : [])); }
  querySelectorAll(sel) { return this.todos(sel); }
  querySelector(sel) { return this.todos(sel)[0] || null; }
}
class Texto extends No { constructor(t) { super(); this.data = String(t); } get textContent() { return this.data; } }
class Elemento extends No {
  constructor(tag) { super(); this.tagName = tag.toUpperCase(); this.attrs = new Map(); this.ouvintes = {}; this.style = {}; this.dataset = {}; this.value = ''; this.scrollLeft = 0; this.offsetLeft = 0; }
  get id() { return this.attrs.get('id') || ''; } get type() { return this.attrs.get('type') || ''; } set type(v) { this.attrs.set('type', v); } set className(v) { this.attrs.set('class', v); } get disabled() { return this.attrs.has('disabled'); }
  setAttribute(k, v) { this.attrs.set(k, String(v)); } getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; } removeAttribute(k) { this.attrs.delete(k); }
  addEventListener(t, f) { (this.ouvintes[t] = this.ouvintes[t] || []).push(f); }
  dispara(tipo, extra = {}) { for (let p = this; p; p = p.parentNode) ((p.ouvintes || {})[tipo] || []).forEach((f) => f({ target: this, currentTarget: p, preventDefault() {}, ...extra })); }
  closest(sel) { for (let p = this; p && p.attrs; p = p.parentNode) if (combina(p, sel)) return p; return null; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 600, height: 200 }; }
  focus() {} scrollIntoView() {} click() { if (!this.disabled) this.dispara('click'); }
}

/* ---------- Abrir ---------- */
/* Com tolerar, devolve a página mesmo quando o app para de propósito, com o motivo em falha. */
function abrir({ agora = '2026-12-30T10:00:00', guardado = {}, hash = '', cheio = false, tolerar = false } = {}) {
  const html = fs.readFileSync(INDICE, 'utf8'), pasta = path.dirname(INDICE), documento = new Elemento('html'), baixados = [], janela = {};
  documento.raiz = true;
  const novo = (tag, attrs = {}, pai = documento) => { const e = new Elemento(tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); pai.insertBefore(e, null); return e; };
  novo('meta', { name: 'theme-color', content: '#FFFFFF' }); novo('div', { id: 'vinheta' }); novo('div', { id: 'app' });
  documento.setAttribute('data-versao', (html.match(/<html[^>]*data-versao="([^"]*)"/) || [])[1] || '');
  documento.dataset.versao = documento.getAttribute('data-versao');
  let relogio = new Date(agora).getTime();
  class Data extends Date { constructor(...a) { if (a.length) super(...a); else super(relogio); } static now() { return ++relogio; } }
  const memoria = new Map(Object.entries(guardado).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const local = {
    hash, pathname: '/', reload() { local.recargas = (local.recargas || 0) + 1; }
  };
  const armazem = (mapa) => ({ getItem: (k) => (mapa.has(k) ? mapa.get(k) : null), setItem: (k, v) => { if (armazem.cheio) throw new Error('QuotaExceededError'); mapa.set(k, String(v)); }, removeItem: (k) => mapa.delete(k), clear: () => mapa.clear() });
  const criar = (tag) => { const e = new Elemento(tag); if (tag === 'a') e.click = () => baixados.push({ nome: e.download, conteudo: e.href }); return e; };
  const ctx = vm.createContext({
    console, Intl, Date: Data, URL: { createObjectURL: (b) => b.partes.join(''), revokeObjectURL() {} }, Blob: class { constructor(p) { this.partes = p; } }, AbortController, TextDecoder, Uint8Array,
    setTimeout: () => 0, clearTimeout() {}, scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), innerWidth: 1280, innerHeight: 900,
    localStorage: armazem(memoria), sessionStorage: armazem(new Map()), location: local, history: { replaceState: (a, b, h) => { local.hash = h; } }, navigator: { userAgent: 'testes', clipboard: { writeText: async (t) => { ctx.copiado = t; } } },
    fetch: async () => { throw new Error('sem rede nos testes'); }, addEventListener: (t, f) => (janela[t] = janela[t] || []).push(f),
    document: { documentElement: documento, activeElement: null, createElement: criar, createElementNS: (_, t) => criar(t), createTextNode: (t) => new Texto(t), querySelector: (s) => documento.querySelector(s), querySelectorAll: (s) => documento.todos(s), getElementById: (id) => documento.querySelector('#' + id), body: documento }
  });
  ctx.window = ctx.globalThis = ctx;
  armazem.cheio = cheio;
  for (const [, attrs, dentro] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const src = (attrs.match(/src="([^"?]*)/) || [])[1];
    if (/type="text\/plain"/.test(attrs)) { const m = novo('script', { id: (attrs.match(/id="([^"]*)"/) || [])[1] }); m.textContent = dentro; continue; }
    try { vm.runInContext(src ? fs.readFileSync(path.join(pasta, src), 'utf8') : dentro, ctx, { filename: src || 'index.html' }); }
    catch (e) { armazem.cheio = false; if (!tolerar) throw e; return { falha: e, ctx, documento, memoria, baixados, texto: (sel) => documento.querySelector(sel).textContent }; }
  }
  armazem.cheio = false;
  const do_ = (codigo) => vm.runInContext(codigo, ctx), app = do_('app');
  const p = { ctx, app, documento, memoria, baixados, janela, local, pegar: do_, armazem, ...ferramentas({ app, documento, do_ }) };
  /* As contas são sempre as dos dados de agora. Até a 2.4 elas ficavam no próprio app. */
  Object.defineProperty(p, 'contas', { get: () => app.calc || app });
  return p;
}

/* ---------- Usar a tela como uma pessoa ---------- */
function ferramentas({ app, documento, do_ }) {
  const limpo = (t) => t.replace(/[\u00a0\u202f]/g, ' '), raiz = () => documento.querySelector('[role=dialog]') || documento;
  const visivel = (e) => { for (let p = e; p && p.attrs; p = p.parentNode) if (p.attrs.has('inert')) return false; return true; };
  const botao = (texto) => { const b = raiz().todos('button').find((x) => visivel(x) && (limpo(x.textContent) + ' ' + limpo(x.getAttribute('aria-label') || '')).includes(texto)); if (!b) throw new Error('Não achei o botão "' + texto + '"'); return b; };
  return {
    limpo, botao, tocar: (texto) => botao(texto).click(),
    texto: (sel = 'main') => limpo((documento.querySelector(sel) || { textContent: '' }).textContent),
    campo(rotulo, valor) { const l = raiz().todos('label').find((x) => limpo(x.textContent).startsWith(rotulo)); if (!l) throw new Error('Não achei o campo "' + rotulo + '"'); const e = l.querySelector('input'); e.value = valor; e.dispara(e.type === 'file' ? 'change' : 'input'); },
    escolher(lista, opcao) { const l = documento.querySelector('[data-lista=' + lista + ']'), c = l.querySelector('.lista-campo'); if (c && c.getAttribute('aria-expanded') !== 'true') c.click(); const o = documento.querySelector('[data-lista=' + lista + ']').todos('[role=option]').find((x) => limpo(x.textContent).includes(opcao)); if (!o) throw new Error('Não achei a opção "' + opcao + '"'); o.click(); },
    ligar(rotulo, sim) { const b = raiz().todos('[role=switch]').find((x) => x.getAttribute('aria-label') === rotulo); if ((b.getAttribute('aria-checked') === 'true') !== sim) b.click(); },
    salvar() { const l = raiz().todos('.pe button'); l[l.length - 1].click(); },
    erro: () => limpo((documento.querySelector('[role=alert]') || { textContent: '' }).textContent),
    ir: (tela, sub) => app.ir(tela, sub)(),
    dados: () => JSON.parse(JSON.stringify(do_('soDados(app.state)'))),
    linha: (nome) => documento.todos('.com-sit').find((x) => limpo(x.textContent).includes(nome))
  };
}
const igual = (a) => JSON.parse(JSON.stringify(a === undefined ? null : a));
/* Compara valores vindos de dentro do app, que têm outro Array e outro Object. */
const mesmos = (a, b, onde) => require('node:assert/strict').deepEqual(igual(a), igual(b), onde);
module.exports = { abrir, igual, mesmos };

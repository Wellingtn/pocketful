'use strict';
/* ---------- Motor de telas ----------
   Lê o modelo HTML do <script id="modelo"> e atualiza só o que mudou na página.
   {{ caminho }} busca o valor devolvido por valores(); sc-if mostra ou esconde; sc-for repete. */
const VAZIAS = new Set(['input', 'br', 'img', 'path', 'rect']);
function lerModelo(texto) {
  const raiz = { c: [] }, pilha = [raiz];
  const re = /<(\/)?([a-z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*>|([^<]+)/gi;
  let m, id = 0;
  while ((m = re.exec(texto))) {
    const topo = pilha[pilha.length - 1];
    if (m[4] !== undefined) { if (/\S/.test(m[4]) || !m[4].includes('\n')) topo.c.push({ id: ++id, texto: m[4].replace(/&nbsp;/g, '\u00a0') }); continue; }
    if (m[1]) { if (!VAZIAS.has(m[2])) pilha.pop(); continue; }
    const no = { id: ++id, t: m[2], a: [...m[3].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map((x) => [x[1], x[2] === undefined ? '' : x[2]]), c: [] };
    topo.c.push(no);
    if (!VAZIAS.has(m[2])) pilha.push(no);
  }
  return raiz;
}
const buscar = (p, s) => p.trim().split('.').reduce((o, k) => (o === null || o === undefined ? undefined : o[k]), s);
const avaliar = (v, s) => {
  const inteiro = v.match(/^\{\{([^}]*)\}\}$/);
  if (inteiro) return buscar(inteiro[1], s);
  return v.replace(/\{\{([^}]*)\}\}/g, (_, p) => { const x = buscar(p, s); return x === undefined || x === null ? '' : x; });
};
function expandir(nos, s, ch, saida) {
  for (const n of nos) {
    const chave = n.id + ch;
    if (n.texto !== undefined) { saida.push({ chave, texto: String(avaliar(n.texto, s) ?? '') }); continue; }
    if (n.t === 'sc-if') { if (avaliar(n.a.find((x) => x[0] === 'value')[1], s)) expandir(n.c, s, ch, saida); continue; }
    if (n.t === 'sc-for') {
      const nome = n.a.find((x) => x[0] === 'as')[1];
      (avaliar(n.a.find((x) => x[0] === 'list')[1], s) || []).forEach((item, i) => expandir(n.c, { ...s, [nome]: item }, ch + '.' + i, saida));
      continue;
    }
    const a = {};
    n.a.forEach(([k, v]) => { a[k] = avaliar(v, s); });
    saida.push({ chave, t: n.t, a, f: expandir(n.c, s, ch, []) });
  }
  return saida;
}
const depois = [];
function atributos(el, a) {
  const antes = el._a || {};
  for (const k of new Set([...Object.keys(antes), ...Object.keys(a)])) {
    let v = a[k];
    if (/^on[A-Z]/.test(k)) {
      let ev = k.slice(2).toLowerCase();
      if (ev === 'change' && el.tagName === 'INPUT' && a.type !== 'file') ev = 'input';
      if (!antes[k]) el.addEventListener(ev, (e) => el._a[k](e));
      continue;
    }
    if (k === 'ref') { if (!antes.ref) depois.push(() => v(el)); continue; }
    if (k === 'value' && el.tagName !== 'OPTION') { depois.unshift(() => { if (el.value !== String(v ?? '')) el.value = v ?? ''; }); continue; }
    if (k.startsWith('aria-') && typeof v === 'boolean') v = String(v);
    if (v === antes[k]) continue;
    if (v === undefined || v === null || v === false) el.removeAttribute(k); else el.setAttribute(k, v === true ? '' : v);
  }
  el._a = a;
}
function encaixar(pai, novos, svg) {
  const velhos = new Map(), manter = new Set(novos.map((n) => n.chave));
  [...pai.childNodes].forEach((d) => { if (manter.has(d._k)) velhos.set(d._k, d); else d.remove(); });
  let cursor = pai.firstChild;
  for (const n of novos) {
    let d = velhos.get(n.chave);
    const dentroSvg = svg || n.t === 'svg';
    if (!d) {
      d = n.t === undefined ? document.createTextNode('') : dentroSvg ? document.createElementNS('http://www.w3.org/2000/svg', n.t) : document.createElement(n.t);
      d._k = n.chave;
      pai.insertBefore(d, cursor);
    } else cursor = d.nextSibling;
    if (n.t === undefined) { if (d.data !== n.texto) d.data = n.texto; continue; }
    atributos(d, n.a);
    encaixar(d, n.f, dentroSvg);
  }
}

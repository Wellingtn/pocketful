'use strict';
/* Extrato em CSV: lê o arquivo, descobre as colunas e devolve linhas com data, descrição e valor.
   Nada aqui conhece um banco pelo nome. Cada um exporta de um jeito e muda sem avisar, então a leitura olha para o conteúdo. */
const LIMITE_DO_EXTRATO = 5000;
/* Problemas que a pessoa pode resolver. Qualquer outro erro é defeito do app e não ganha uma mensagem que o esconda. */
class ErroDeExtrato extends Error {}
/* UTF-8 quando é UTF-8 de verdade; senão, o formato antigo do Windows, que muitos bancos ainda usam. */
async function lerTextoDoArquivo(arquivo) {
  const b = new Uint8Array(await arquivo.arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); }
}
/* Separa as células, respeitando aspas, e guarda em que linha do arquivo cada registro começa. */
function separarCsv(texto, sep) {
  const r = [];
  let celulas = [], c = '', aspas = false, linha = 1, comeco = 1;
  const fecha = () => { celulas.push(c.trim()); c = ''; }, acaba = () => { fecha(); if (celulas.some(Boolean)) r.push({ n: comeco, c: celulas }); celulas = []; };
  for (let k = 0; k < texto.length; k++) {
    const x = texto[k];
    if (x === '\n') linha++;
    if (aspas) { if (x !== '"') c += x; else if (texto[k + 1] === '"') { c += '"'; k++; } else aspas = false; } else if (x === '"' && !c.trim()) { aspas = true; c = ''; } else if (x === sep) fecha(); else if (x === '\n') { acaba(); comeco = linha; } else if (x !== '\r') c += x;
  }
  acaba();
  return r;
}

/* ---------- Datas ---------- */
const MES_CURTO = { jan: 1, feb: 2, fev: 2, mar: 3, apr: 4, abr: 4, may: 5, mai: 5, jun: 6, jul: 7, aug: 8, ago: 8, sep: 9, set: 9, oct: 10, out: 10, nov: 11, dec: 12, dez: 12 };
/* Devolve as partes de uma data escrita, ou null. a e b são o primeiro e o segundo número, porque a ordem depende do arquivo. */
function partesDaData(t) {
  let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ]\d{1,2}:\d{2}.*)?$/);
  if (m) return { ano: +m[1], mes: +m[2], dia: +m[3] };
  m = t.match(/^(\d{1,2})[-/. ](?:de )?([a-zç]{3})[a-zç]*\.?(?:[-/. ](?:de )?(\d{2}|\d{4}))?$/i);
  if (m && MES_CURTO[m[2].toLowerCase()]) return { ano: m[3] ? +m[3] : null, mes: MES_CURTO[m[2].toLowerCase()], dia: +m[1] };
  m = t.match(/^(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{4}|\d{2}))?(?:[T ,]+\d{1,2}:\d{2}.*)?$/);
  return m && (m[3] || t.includes('/')) && +m[1] <= 31 && +m[2] <= 31 ? { ano: m[3] ? +m[3] : null, a: +m[1], b: +m[2] } : null;
}
/* Sem ano, vale o mais recente que não fica no futuro. */
function lerData(t, mesPrimeiro) {
  const p = partesDaData(t);
  if (!p) return '';
  const mes = p.mes || (mesPrimeiro ? p.a : p.b), dia = p.dia || (mesPrimeiro ? p.b : p.a), com = (ano) => ano + '-' + String(mes).padStart(2, '0') + '-' + String(dia).padStart(2, '0'), ano = +hoje().slice(0, 4);
  const d = p.ano === null ? (com(ano) <= hoje() ? com(ano) : com(ano - 1)) : com(p.ano < 100 ? 2000 + p.ano : p.ano);
  return dataReal(d) ? d : '';
}

/* ---------- Valores ---------- */
const VALOR = /^[-+\u2212(]?\s*(?:[A-Z]{0,3}\s?[$€£¥]\s*)?[-+\u2212]?\s*(?:\d{1,3}(?:[.,\s\u00a0]\d{3})+|\d+)(?:[.,]\d{1,2})?\s*[)]?\s*[-+]?\s*[DC]?$/i;
const temCentavos = (t) => /[.,]\d{1,2}\)?\s*[-+]?\s*[DC]?$/i.test(t);
/* Milhar sempre tem três dígitos depois do ponto ou da vírgula, então um ou dois no fim só podem ser centavos. "1.234" é mil duzentos e trinta e quatro. */
function lerValorDoExtrato(t) {
  if (!VALOR.test(t)) return null;
  const menos = /^[-\u2212(]|[$€£¥]\s*[-\u2212]|-\s*[DC]?$|D$/i.test(t), corte = temCentavos(t) ? Math.max(t.lastIndexOf(','), t.lastIndexOf('.')) : -1, so = (x) => x.replace(/\D/g, ''), v = corte < 0 ? +so(t) : +(so(t.slice(0, corte)) + '.' + so(t.slice(corte)));
  return isFinite(v) ? cent(menos ? -v : v) : null;
}

/* ---------- Descobrir as colunas ---------- */
const ENTRA = /^(c|cr|cr[eé]ditos?|credit|entradas?|receitas?|rendas?)$/i, SAI = /^(d|db|d[eé]bitos?|debit|sa[ií]das?|despesas?)$/i;
/* Uma linha de verdade tem data, valor e mais alguma coisa escrita. */
const eDeDados = (c) => { const d = c.findIndex((t) => partesDaData(t)); return d >= 0 && c.some((t, k) => k !== d && VALOR.test(t)) && c.filter(Boolean).length > 2; };
function analisarExtrato(texto) {
  if (/<OFX>|OFXHEADER/i.test(texto.slice(0, 2000))) throw new ErroDeExtrato('Este arquivo é OFX. Exporte o extrato em CSV.');
  if (/^%PDF|^PK\u0003/.test(texto)) throw new ErroDeExtrato('Este arquivo é ' + (texto[0] === '%' ? 'um PDF' : 'uma planilha do Excel') + '. Exporte ou salve o extrato em CSV.');
  const jeitos = [';', ',', '\t', '|'].map((sep) => { const l = separarCsv(texto, sep); return { sep, l, bons: l.filter((x) => eDeDados(x.c)).length }; }), { l, bons } = jeitos.reduce((a, b) => (b.bons > a.bons ? b : a));
  if (!bons) throw new ErroDeExtrato('Não achei nenhuma linha com data, descrição e valor neste arquivo.');
  if (bons > LIMITE_DO_EXTRATO) throw new ErroDeExtrato('O arquivo tem ' + NUM.format(bons) + ' lançamentos. O limite é de ' + NUM.format(LIMITE_DO_EXTRATO) + ' por vez: exporte um período menor.');
  const primeira = l.findIndex((x) => eDeDados(x.c)), dados = l.filter((x) => eDeDados(x.c)), largura = Math.max(...dados.map((x) => x.c.length)), antes = l[primeira - 1], cab = antes && antes.c.filter(Boolean).length > 1 && !antes.c.some((t) => VALOR.test(t) || partesDaData(t)) ? antes.c : [];
  const cols = Array.from({ length: largura }, (_, k) => {
    const v = dados.map((x) => x.c[k] || ''), cheios = v.filter(Boolean), parte = (f) => cheios.filter(f).length / (cheios.length || 1);
    return { k, nome: cab[k] || 'Coluna ' + (k + 1), chave: semAcento(cab[k] || ''), exemplo: cheios[0] || '', vazia: !cheios.length, cheia: cheios.length / v.length, data: parte((t) => !!partesDaData(t)), valor: parte((t) => VALOR.test(t)), centavos: parte(temCentavos), sentido: parte((t) => ENTRA.test(t) || SAI.test(t)), letras: parte((t) => /[a-zà-ú]{2}/i.test(t)), tamanho: soma(cheios, (t) => t.length) / (cheios.length || 1), varia: new Set(cheios).size };
  });
  const melhor = (l2, nota) => l2.map((c) => [c, nota(c)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || a[0].k - b[0].k).map(([c]) => c.k)[0], livre = (...usados) => cols.filter((c) => !c.vazia && !usados.includes(c.k));
  const data = melhor(livre(), (c) => (c.data > 0.8 ? c.data + (/^(data|date)\b/.test(c.chave) ? 1 : 0) - (/balancete|vencimento|contabil/.test(c.chave) ? 1 : 0) : 0));
  /* Crédito e débito valem pelo nome, mesmo vazios: num mês só de saídas, a coluna do que entrou vem em branco. */
  const doNome = (f) => cols.find((c) => c.k !== data && f.test(c.chave) && (c.vazia || c.valor > 0.8)), entrada = doNome(/^(credito|entrada|receita)/), saida = doNome(/^(debito|saida|despesa)/), numeros = livre(data).filter((c) => c.valor > 0.8 && !/saldo|balance|document|docto|identific|numero|agencia|conta\b/.test(c.chave) && c !== entrada && c !== saida), eValor = numeros.some((c) => /^(valor|amount|quantia|montante|total)/.test(c.chave)), dois = !eValor && [entrada, saida].some((c) => c && !c.vazia);
  const valor = dois ? null : melhor(numeros, (c) => 0.1 + c.centavos + (/^(valor|amount|quantia|montante|total)/.test(c.chave) ? 2 : 0)) ?? null, usados = [data, valor, ...(dois ? [entrada, saida].filter(Boolean).map((c) => c.k) : [])];
  const tipo = melhor(livre(...usados), (c) => (c.sentido > 0.9 ? c.sentido : 0)) ?? null, cat = melhor(livre(...usados, tipo), (c) => (/^categor/.test(c.chave) ? 1 : 0)) ?? null;
  const desc = melhor(livre(...usados, tipo, cat).filter((c) => c.letras > 0.5), (c) => 0.1 + Math.min(1, c.varia / dados.length) + Math.min(0.5, c.tamanho / 80) + (/^(descri|title|estabelecimento|detalhe|memo|description)/.test(c.chave) ? 2 : /histor|lancamento/.test(c.chave) ? 1 : 0)) ?? null;
  /* 03/12 pode ser 3 de dezembro ou 12 de março. Um número maior que 12 resolve; sem ele, vale o jeito brasileiro, e a tela oferece a troca. */
  const datas = dados.map((x) => partesDaData(x.c[data] || '')).filter((p) => p && p.a), mesPrimeiro = datas.some((p) => p.b > 12) && !datas.some((p) => p.a > 12), duvida = datas.length > 0 && !datas.some((p) => p.a > 12 || p.b > 12);
  /* Entre a primeira linha boa e o fim, o que não pôde ser lido é mostrado, não escondido. */
  return { cols, dados, soltas: l.slice(primeira).filter((x) => !eDeDados(x.c)), mapa: { data, desc, valor, entrada: dois && entrada ? entrada.k : null, saida: dois && saida ? saida.k : null, tipo, cat }, mesPrimeiro, duvida };
}
/* Fatura de cartão costuma trazer a compra com valor positivo; extrato de conta, com negativo. */
function parteDePositivos(x, mapa) {
  if (mapa.valor === null || mapa.tipo !== null) return 0;
  const n = x.dados.map((l) => lerValorDoExtrato(l.c[mapa.valor] || '')).filter((q) => q);
  return n.length ? n.filter((q) => q > 0).length / n.length : 0;
}
/* As linhas prontas: valor positivo entra, negativo sai. O que não serve volta com o motivo. */
function linhasDoExtrato(x, { mapa, mesPrimeiro, positivoSai }) {
  const linhas = [], ruins = x.soltas.map((l) => ({ n: l.n, texto: l.c.filter(Boolean).join(' '), motivo: 'falta data, descrição ou valor' }));
  let saldos = 0;
  x.dados.forEach((l) => {
    const de = (k) => (mapa[k] === null ? '' : l.c[mapa[k]] || ''), num = (k) => lerValorDoExtrato(de(k)), data = lerData(de('data'), mesPrimeiro), bruto = de('desc').replace(/\s+/g, ' '), ruim = (motivo) => ruins.push({ n: l.n, texto: l.c.filter(Boolean).join(' '), motivo });
    let v = mapa.valor === null ? cent(Math.abs(num('entrada') || 0) - Math.abs(num('saida') || 0)) : num('valor');
    if (/^saldo\b|\bsaldo (do dia|anterior|final|inicial|total|disponivel)/.test(semAcento(bruto))) { saldos++; return; }
    if (!data) return ruim('data que não existe');
    if (v === null) return ruim('valor que não deu para ler');
    if (!v) return ruim('valor zero');
    if (de('tipo') && (ENTRA.test(de('tipo')) || SAI.test(de('tipo')))) v = ENTRA.test(de('tipo')) ? Math.abs(v) : -Math.abs(v); else if (positivoSai && mapa.valor !== null) v = -v;
    linhas.push({ n: l.n, data, bruto: bruto || 'Sem descrição', valor: v, cat: de('cat') });
  });
  return { linhas, ruins: ruins.sort((a, b) => a.n - b.n), saldos };
}
/* "Transferência enviada pelo Pix - MARIA SILVA - •••.123.456-•• - BANCO..." vira "Maria Silva".
   Documento, agência e conta de outras pessoas não precisam ficar guardados. */
function nomeDoExtrato(bruto) {
  let t = bruto.replace(/^(?:transfer[eê]ncia (?:enviada|recebida)(?: pelo pix)?|(?:pix|ted|doc) (?:enviad[oa]|recebid[oa])|pagamento (?:efetuado|via pix)|d[eé]b(?:ito)?\.? aut(?:om[aá]tico)?|compra (?:no|com|de)? ?(?:cart[aã]o(?: de)? ?)?(?:d[eé]bito|cr[eé]dito)?(?: (?:visa|master(?:card)?|elo))?)(?:\s*[-:\u2013]+\s*|(?<=aut|autom[aá]tico)\s+)/i, '');
  t = t.split(/\s[-\u2013]\s(?=[\u2022*\d]{2,}|.*(?:ag[eê]ncia|conta)\b)/i)[0].replace(/[\u2022*]{2,}[\d.\-/\u2022*]*|\d{3}\.\d{3}\.\d{3}-\d{2}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g, '').replace(/\s+/g, ' ').replace(/[\s\-:]+$/, '').trim() || bruto;
  if (t === t.toUpperCase() && /[A-ZÀ-Ú]{4}/.test(t)) t = t.toLowerCase().replace(/(^|[\s\-/*(])([a-zà-ú])/g, (_, a, b) => a + b.toUpperCase()).replace(/\s(De|Da|Do|Das|Dos|E|Em|Para)(?=\s)/g, (p) => p.toLowerCase());
  return t.slice(0, 80);
}

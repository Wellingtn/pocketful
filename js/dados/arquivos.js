'use strict';
/* Arquivos: backup, planilha e a foto do cartão. */
/* Reduz a imagem do cartão para caber com folga no espaço do navegador. */
async function reduzirImagem(arquivo) {
  const b = await createImageBitmap(arquivo), w = Math.min(640, b.width), h = Math.round(w / 1.586), c = document.createElement('canvas');
  c.width = w; c.height = h;
  const e = Math.max(w / b.width, h / b.height);
  c.getContext('2d').drawImage(b, (w - b.width * e) / 2, (h - b.height * e) / 2, b.width * e, b.height * e);
  const webp = c.toDataURL('image/webp', 0.86);
  return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.86);
}
function baixarArquivo(nome, tipo, conteudo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/* ---------- Backup ---------- */
const escreverBackup = (estado) => JSON.stringify({ app: CHAVE, versao: 4, criadoEm: new Date().toISOString(), ...soDados(estado), config: estado.config }, null, 1);
/* Dá erro quando o arquivo não é um backup, antes de qualquer dado ser trocado. */
function lerBackup(texto) {
  const d = JSON.parse(texto);
  return { dados: conferir(d), config: d.config ? conferirConfig(d.config) : null };
}

/* ---------- Planilha ---------- */
/* Uma linha por cobrança, do primeiro mês até o atual, no formato que o Excel e o Google Planilhas brasileiros abrem. */
function linhasDaPlanilha(calc) {
  const s = calc.dados, fim = mk(hoje()), ini = Math.min(fim, ...s.itens.map((i) => mk(i.data))), linhas = [['Data', 'Descrição', 'Tipo', 'Categoria', 'Pagamento', 'Banco', 'Frequência', 'Parcela', 'Situação', 'Origem do dinheiro', 'Valor (' + s.moeda + ')']];
  for (let m = ini; m <= fim; m++) calc.ocorr(m).sort((a, b) => a.dia - b.dia).forEach((x) => linhas.push([iso(m, x.dia).split('-').reverse().join('/'), x.i.nome, x.i.kind === 'renda' ? 'Renda' : 'Despesa', x.i.cat, x.i.kind === 'renda' ? '' : FORMAS.find((o) => o.id === x.i.forma).nome, x.i.banco ? (s.cartoes.find((o) => o.id === x.i.banco) || { nome: 'Banco removido' }).nome : '', x.g === 'fixa' ? 'Fixa' : 'De momento', x.g === 'parcela' ? calc.rotuloParcela(x).replace(/^Parcelas? /, '') : '', ...((p) => (x.i.kind === 'renda' ? ['', ''] : p.pago ? ['Pago', maiusc(calc.nomeOrigem(p.origem, p.nota))] : ['A pagar', '']))(x.i.kind === 'renda' ? {} : calc.situacaoDe(x)), escreve(x.valor)]));
  return linhas;
}
/* Um texto que começa com = ou + viraria fórmula na planilha, então ganha um apóstrofo. */
const escreverCsv = (linhas) => '\uFEFF' + linhas.map((l) => l.map((v) => { const t = String(v); return '"' + (/^[=+\-@\t]/.test(t) ? "'" + t : t).replace(/"/g, '""') + '"'; }).join(';')).join('\r\n');

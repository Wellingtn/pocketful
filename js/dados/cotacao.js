'use strict';
/* Só o código da moeda sai do aparelho; nenhum lançamento é enviado. */
async function buscarCotacao(de, para) {
  const parar = new AbortController(), t = setTimeout(() => parar.abort(), 8000);
  try {
    const r = await fetch('https://open.er-api.com/v6/latest/' + de, { signal: parar.signal }), d = await r.json();
    if (d.result !== 'success' || !(d.rates[para] > 0)) throw new Error('sem cotação');
    return { taxa: d.rates[para], data: new Date(d.time_last_update_unix * 1000).toLocaleDateString('pt-BR') };
  } finally { clearTimeout(t); }
}

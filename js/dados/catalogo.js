'use strict';
/* Listas fixas do app: ícones, cores, formas de pagamento e categorias de fábrica. */
const ICONES = {
  painel: 'M4 20V11M10 20V4M16 20v-7M21 20H3', lancamentos: 'M6 3h12v18l-3-2-3 2-3-2-3 2ZM9.500 8h5M9.500 12h5',
  investimentos: 'M4 9h16v11H4ZM4 9l3-5h10l3 5M12 12v5M9.500 14.700 12 17l2.500-2.300', cartoes: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M7 15h3',
  restaurar: 'M12 15V4M7.500 8.500 12 4l4.500 4.500M5 19.500h14', etiqueta: 'M4 4h8l8 8-8 8-8-8ZM8.500 8.500h.01',
  geral: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.800v4.400M9 14.800v4.400', aparencia: 'M12 3.500a8.500 8.500 0 0 0 0 17c1.500 0 2-1 1.600-2.200-.5-1.500.3-2.800 1.900-2.800h2.300a2.700 2.700 0 0 0 2.700-2.700C20.500 7.500 16.700 3.500 12 3.500ZM7.500 12h.01M9.500 8h.01M14.500 8h.01',
  dados: 'M5 6c0-3.500 14-3.500 14 0v12c0 3.500-14 3.500-14 0ZM5 6c0 3.500 14 3.500 14 0M5 12c0 3.500 14 3.500 14 0', sobre: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17ZM12 11v5.500M12 7.700h.01',
  olho: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 14.800a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600Z', olhoFechado: 'M4 4l16 16M9.900 5.700A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a16 16 0 0 1-3 3.700M6.200 7.700A15.500 15.500 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-.9M10.100 10.100a2.800 2.800 0 0 0 3.900 3.900',
  Mercado: 'M3 4h2l2.500 11h10L20 7.500H6M9 19.500h.01M16.500 19.500h.01', Moradia: 'M3.500 11 12 4l8.500 7M6 9.500V20h12V9.500M10 20v-5.500h4V20', Contas: 'M13 3 5 14h6l-1 7 8-11h-6Z',
  'Video game': 'M7.500 7.500h9a5 5 0 0 1 4.900 6l-.6 2.700a2.300 2.300 0 0 1-4.100.900L15 15H9l-1.700 2.100a2.300 2.300 0 0 1-4.100-.900l-.6-2.700a5 5 0 0 1 4.900-6ZM8.500 9.800v3M7 11.300h3M15.500 10.500h.01M17 12.500h.01',
  Assinaturas: 'm17 3 3 3-3 3M20 6H8a4 4 0 0 0-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 0 0 4-4v-1', Restaurante: 'M7 3v18M4.500 3v4.500a2.500 2.500 0 0 0 5 0V3M17 21v-7c-1.800 0-2.500-2-2.500-5s1-6 2.500-6Z',
  Transporte: 'M4 16.500v-4.500l2-5.500h12l2 5.500v4.500ZM4 12h16M6.500 16.500V19M17.500 16.500V19M7.500 14.300h.01M16.500 14.300h.01', 'Saúde': 'M12 20s-7.500-4.500-7.500-10.200A4.200 4.200 0 0 1 12 7.300a4.200 4.200 0 0 1 7.500 2.500C19.500 15.500 12 20 12 20Z',
  Presentes: 'M4 9h16v4H4ZM5.500 13v7h13v-7M12 9v11M12 9c-1.500-3-3-4.500-4.500-4.200C5.500 5.300 6 9 12 9ZM12 9c1.500-3 3-4.500 4.500-4.200C18.500 5.300 18 9 12 9Z', Lazer: 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4ZM14 7.500v1.500M14 11.300v1.500M14 15v1.500',
  Compras: 'M6 8h12l1 12H5ZM9 8V7a3 3 0 0 1 6 0v1', 'Salário': 'M3 7h18v10H3ZM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM6 10h.01M18 14h.01', Freela: 'M5 6h14v9H5ZM3 18.500h18',
  pix: 'M12 3.500 20.500 12 12 20.500 3.500 12ZM7.800 7.700 12 11.900l4.200-4.200M7.800 16.300 12 12.100l4.200 4.200', debito: 'M4 9.500 12 4.500l8 5ZM6 10v7M10 10v7M14 10v7M18 10v7M4 19.500h16',
  relogio: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM12 7.800V12l3 2',
  movimentos: 'M6 3h12v18l-3-2-3 2-3-2-3 2ZM9.500 8h5M9.500 12h5', planejar: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 12h.01', analises: 'M4 17.500l5-6 4 3 7-9M15 5.500h5v5', caixinhas: 'M4 9h16v11H4ZM4 9l3-5h10l3 5M12 12v5M9.500 14.700 12 17l2.500-2.300',
  simulacao: 'M4 17.500l5-6 4 3 7-9M15 5.500h5v5', antecipar: 'M5 6.500l5.500 5.500L5 17.500M12.500 6.500 18 12l-5.500 5.500',
  livro: 'M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500ZM12 6.500v13', pata: 'M12 12.500c-2.500 0-5 2.500-5 5 0 3 3 2 5 2s5 1 5-2c0-2.500-2.500-5-5-5ZM6 10.500h.01M9.500 6.500h.01M14.500 6.500h.01M18 10.500h.01',
  mala: 'M4 8h16v11H4ZM9 8V5h6v3M4 13h16', ferramenta: 'M14.500 6.500a4 4 0 0 1 5-1l-2.700 2.700 1 1.900 2 .9 1.700-2.500a4 4 0 0 1-5.500 4.700L8 20.500 4.500 17l7.500-7.500a4 4 0 0 1 2.500-3Z', camiseta: 'M8.500 4 3.500 7l2 4 2-1v10h9V10l2 1 2-4-5-3a3.500 3.500 0 0 1-7 0Z', celular: 'M7.500 3h9v18h-9ZM11 18h2'
};
ICONES.Presente = ICONES.Presentes;
const VISTO = 'm5 12.500 4.500 4.500L19 7.500';
const ICONES_CATEGORIA = ['Mercado', 'Moradia', 'Contas', 'Video game', 'Assinaturas', 'Restaurante', 'Transporte', 'Saúde', 'Presentes', 'Lazer', 'Compras', 'Salário', 'Freela', 'livro', 'pata', 'mala', 'ferramenta', 'camiseta', 'celular', 'etiqueta'];
const CORES = [['Roxo', '#6B2FA0'], ['Laranja', '#C2560C'], ['Grafite', '#33313A'], ['Azul-marinho', '#1C3D7A'], ['Vermelho', '#B3202E'], ['Verde', '#1E6B4A'], ['Amarelo-escuro', '#8A6A08'], ['Cinza', '#6A6773']];
const FORMAS = [
  { id: 'pix', nome: 'Pix', frase: 'no Pix', arte: '#8D87A0', ic: ICONES.pix }, { id: 'debito', nome: 'Débito', frase: 'no débito', arte: '#B7B1C6', ic: ICONES.debito },
  { id: 'dinheiro', nome: 'Dinheiro', frase: 'em dinheiro', arte: '#D8D4E2', ic: ICONES['Salário'] }, { id: 'credito', nome: 'Crédito', frase: 'no crédito', arte: '#6A50A8', ic: ICONES.cartoes }
];
const podeParcelar = (forma) => forma === 'pix' || forma === 'credito';
const temBanco = (forma) => forma !== 'dinheiro';
/* Até a versão 2.1 a forma guardava o cartão direto. Agora são dois campos: a forma (crédito) e o banco (o cartão). */
const conferirPagamento = ({ kind, forma, banco }) => {
  if (kind === 'renda') return { forma: 'pix', banco: '' };
  if (!FORMAS.some((x) => x.id === forma)) return { forma: 'credito', banco: forma };
  return { forma, banco: temBanco(forma) && typeof banco === 'string' ? banco : '' };
};
const CATS_PADRAO = [
  ...['Mercado', 'Moradia', 'Contas', 'Video game', 'Assinaturas', 'Restaurante', 'Transporte', 'Saúde', 'Presentes', 'Lazer', 'Compras'].map((nome) => ({ kind: 'despesa', nome, ic: nome })),
  { kind: 'renda', nome: 'Salário', ic: 'Salário' }, { kind: 'renda', nome: 'Presente', ic: 'Presentes' }, { kind: 'renda', nome: 'Freela', ic: 'Freela' }, { kind: 'renda', nome: 'Outros', ic: 'etiqueta' }
];

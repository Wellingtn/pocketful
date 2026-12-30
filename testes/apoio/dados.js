'use strict';
/* Dados inventados para os testes. O dia dos testes é 30 de dezembro de 2026. */
const DEZ = 2026 * 12 + 11, HOJE = '2026-12-30';
const item = (id, kind, tipo, nome, valor, data, forma = 'pix', parcelas = 1, mais = {}) => ({ id, kind, tipo, nome, valor, cat: kind === 'renda' ? 'Salário' : 'Moradia', data, forma, banco: kind === 'renda' || forma === 'dinheiro' ? '' : 'c1', parcelas, fim: null, ...mais });
const renda = (id, nome, valor, data, tipo = 'fixa') => item(id, 'renda', tipo, nome, valor, data);
const fixa = (id, nome, valor, data, forma, mais) => item(id, 'despesa', 'fixa', nome, valor, data, forma, 1, mais);
const compra = (id, nome, valor, data, forma, parcelas, mais) => item(id, 'despesa', 'momento', nome, valor, data, forma, parcelas, mais);
const cartao = (id = 'c1', nome = 'Banco Aurora', vence = 8) => ({ id, nome, cor: '#6B2FA0', img: '', vence });
const caixinha = (id = 'r', nome = 'Reserva', valor = 200, mais = {}) => ({ id, nome, valor, inicio: DEZ, ajustes: [], feitos: { [DEZ]: true }, ...mais });
const pago = (data = HOJE, origem = 'conta', em = 2e12) => ({ data, origem, nota: '', em });
/* Troca os dados do app aberto pelos do teste. Eles são escritos no formato 4, mais curto, e passam pela mesma migração de um backup antigo. */
function usar(p, dados, estado = {}) {
  const base = { pagoDesde: HOJE, moeda: 'BRL', saldo: { valor: 2000, data: HOJE, em: 1.7e12 }, cartoes: [cartao()], caixas: [caixinha()], itens: [], ...dados };
  p.ctx.entrada = JSON.stringify(base);
  p.app.setState({ ...p.pegar('conferir(JSON.parse(entrada))'), sim: { lista: [], diaADia: false, guardar: false }, mes: DEZ, simMes: 0, f: null, aviso: '', volta: null, tela: 'painel', sub: '', ...estado });
  return p;
}
module.exports = { DEZ, HOJE, item, renda, fixa, compra, cartao, caixinha, pago, usar };

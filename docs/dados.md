# Formato dos dados

Tudo fica no `localStorage` do navegador. Este é o formato 4, usado da versão 2.3 até a 2.5. Os formatos anteriores continuam sendo lidos.

## Chaves

| Chave | O que guarda |
| --- | --- |
| `controle-de-gastos` | Os dados. O nome é o antigo do app e não muda, para ninguém perder nada |
| `controle-de-gastos-config` | Preferências: tema, navegação, gráfico, tela inicial, lembrete |
| `controle-de-gastos-com-problema` | Cópia do que não pôde ser lido |

O backup é um arquivo JSON com os mesmos campos, mais `app`, `versao`, `criadoEm` e `config`.

## Campos

`itens`, `cartoes` e `caixas` são obrigatórios. Os outros têm valor padrão.

| Campo | Conteúdo |
| --- | --- |
| `itens` | Lançamentos: `id`, `kind` (`renda` ou `despesa`), `tipo` (`fixa` ou `momento`), `nome`, `valor`, `cat`, `data`, `forma`, `banco`, `parcelas`, `fim`, `criado`, `pagas`, `pagos` |
| `cartoes` | `id`, `nome`, `cor`, `img`, `vence` (0 quando não informado) |
| `caixas` | `id`, `nome`, `valor` por mês, `inicio`, `ajustes`, `feitos`, `retiradas` |
| `moeda`, `cats`, `saldo` | Moeda em uso, categorias e saldo informado (`valor`, `data`, `em`) |
| `pagoDesde` | O que venceu antes desta data e não tem marca conta como pago |
| `sim` | Hipóteses da simulação |

- **Mês** é um número só: ano × 12 + mês, com janeiro igual a 0. Dezembro de 2026 é 24323.
- **Valores** são números na moeda em uso, arredondados para os centavos dela.
- `pagas` guarda as parcelas antecipadas, pelo número da parcela.
- `pagos` guarda o que foi marcado como pago, pelo mês da cobrança, com data e origem do dinheiro.
- `feitos` guarda os depósitos feitos, pelo mês.

## Limite conhecido

`pagos` e `feitos` não guardam o valor. Se o lançamento ou o plano mudar depois, o passado muda junto. Os casos estão em `testes/conhecidos.test.js` e serão corrigidos na versão 2.6, com o formato 5.

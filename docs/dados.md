# Formato dos dados

Tudo fica no `localStorage` do navegador. Este é o **formato 7**, usado a partir da versão 3.3. Ele é o 5, das versões 2.6 e 3.0, mais o orçamento e as metas (6, da 3.1) e os saldos informados antes do atual. Os formatos anteriores continuam sendo lidos.

A ideia central: o **item** diz o que deve acontecer, e o **movimento** diz o que aconteceu. Mudar um item nunca muda um movimento.

## Chaves

| Chave | O que guarda |
| --- | --- |
| `pocketful` | Os dados, no formato 7 |
| `controle-de-gastos` | Os dados até a versão 2.5. O app só lê, na primeira abertura, e nunca altera |
| `controle-de-gastos-config` | Preferências: tema, navegação, gráfico, tela inicial, lembrete |
| `pocketful-antes-da-conversao` | Cópia de antes da última troca de moeda, para voltar com os centavos exatos |
| `...-com-problema` | Cópia do que não pôde ser lido |

O backup é um arquivo JSON com os mesmos campos de `pocketful`, mais `versao`, `criadoEm` e `config`.

## Convenções

- **Valores** são números inteiros na menor unidade da moeda: R$ 12,50 é `1250`.
- **Mês** é um número só: ano × 12 + mês, com janeiro igual a 0. Dezembro de 2026 é 24323.
- **Chave de uma cobrança** é o mês dela, como `"24323"`. Parcelas antecipadas juntas usam `"a"` mais o instante em que foram antecipadas.
- `em` é o instante do registro. Ele decide se algo do mesmo dia em que o saldo foi informado já estava nele.

## Campos

| Campo | Conteúdo |
| --- | --- |
| `formato`, `app` | `7` e `pocketful` |
| `itens` | O previsto: `id`, `kind` (`renda` ou `despesa`), `tipo` (`fixa` ou `momento`), `nome`, `valor`, `cat`, `data`, `forma`, `banco`, `parcelas`, `fim`, `criado`, `pagas` (parcelas antecipadas), `pendentes` ("ainda não paguei"), `pausas`. Opcionais: `arquivado`, `cancelada`, `segue` (o pedaço seguinte de uma conta fixa que mudou), `juros` |
| `movimentos` | O realizado, descrito abaixo |
| `cartoes` | `id`, `nome`, `cor`, `img`, `vence`, `fecha`, `arquivado` |
| `caixas` | `id`, `nome`, `valor` por mês, `inicio`, `ajustes` do plano, `meta` (`valor` e `prazo`, ou nada), `arquivada` |
| `orcamento` | Limites por categoria. Cada uma tem uma lista de `de`, `ate` e `valor`; vale o último que cobre o mês |
| `moeda`, `cats`, `saldo` | Moeda em uso, categorias e saldo informado (`valor`, `data`, `em`) |
| `saldosAntigos` | Os saldos informados antes do atual, um por dia, no mesmo formato. Só o patrimônio usa |
| `pagoDesde` | O que venceu antes desta data conta como pago |
| `sim` | Hipóteses da simulação |
| `separados` | Registros que não puderam ser lidos, com o motivo |

## Movimentos

Todos têm `id`, `tipo`, `data`, `valor`, `em` e `nota`.

| Tipo | Campos próprios | Efeito no saldo da conta |
| --- | --- | --- |
| `receita` | `item`, `chave` | Soma |
| `pagamento` | `item`, `chave`, `origem` | Subtrai, se `origem` é `conta` |
| `fatura` | `cartao`, `mes`, `origem`, e `alvos` com `quita`, ou `parcial` | Subtrai, se `origem` é `conta` |
| `deposito` | `caixa`, `mes`, e `extra` quando é fora do plano | Subtrai |
| `retirada` | `caixa`, `destino` | Soma, se `destino` é `conta` |
| `estorno` | `item`, `destino` | Soma, se `destino` é `conta` |

- `origem` é `conta`, `outros` ou `caixa:ID`.
- `previsto` aparece quando o valor pago foi diferente do planejado.
- `alvos` diz quais cobranças a fatura quitou e quanto coube a cada uma. `quita` lista os pagamentos parciais que entraram nessa conta.
- O que acontece sozinho, como o salário, é registrado no dia. O `id` sai da própria cobrança, então não se repete.

`lote` aparece em itens e movimentos que vieram de um extrato. É o instante da importação e serve para desfazer tudo de uma vez.

Em um item fixo, `pausas` é uma lista de `de` e `ate`. Pular um mês é uma pausa em que os dois são iguais; `ate` vazio é uma pausa em aberto.

## Do formato 5 para o 6 e o 7

Só há campos novos, então nada é convertido. Uma versão antiga que encontre um formato mais novo para e avisa, em vez de gravar por cima e perder esses campos.

## Do formato 4 para o 5

1. O app lê `controle-de-gastos` e separa registros com problema.
2. Cria os movimentos do que já tinha sido recebido, pago, depositado ou retirado, com o valor que o app mostrava.
3. Compara o antes e o depois: saldo, caixinhas, contas em aberto e cada mês, até dois anos à frente.
4. Só grava em `pocketful` se tudo bater. Se não bater ou não couber, para, explica e oferece os dados para baixar.

As regras antigas ficam em `js/dados/formato4.js`, usadas só para essa leitura.

# Como o código se organiza

O app é uma página estática. O `index.html` só lista os arquivos; a ordem importa, porque cada um usa o que veio antes.

| Camada | Pode usar | Não pode |
| --- | --- | --- |
| `js/dominio` | Só ela mesma | Tela, navegador, armazenamento |
| `js/dados` | Contas | Tela |
| `js/telas` | Contas e dados, por meio do app | Fazer conta por conta própria |
| `js/app.js` e `js/acoes.js` | Tudo | |

## Previsto e realizado

Cadastros são o que deve acontecer; movimentos são o que aconteceu, com valor e data próprios. O saldo soma movimentos. A previsão soma ao saldo o que ainda não tem movimento, e é a mesma no painel e na simulação. O formato está em [dados.md](dados.md).

O orçamento é uma terceira coisa: um limite para comparar com as despesas lançadas. Ele nunca entra no saldo nem na previsão. Uma meta não é um cadastro à parte: é uma caixinha com valor desejado e prazo, para o mesmo dinheiro não ser contado duas vezes.

Uma conta fixa que mudou de valor é guardada em pedaços, um para cada valor, para o passado não mudar. Só `js/dominio/recorrentes.js` lida com isso: `recorrentes()` devolve cada conta inteira, e pausar, pular, encerrar e retomar passam por ele. O calendário (`noMes`), a lista de contas e a previsão usam o mesmo `abertos()` e a mesma `diaDe()`, por isso mostram as mesmas datas e valores.

O patrimônio não é guardado: `js/dominio/patrimonio.js` refaz o valor de qualquer dia a partir dos movimentos. Cada saldo informado fica guardado e serve de ponto de partida para os dias seguintes. Antes do primeiro deles o resultado é uma estimativa, marcada como `estimado`, e a tela precisa dizer isso. Comparações de período ficam em `js/dominio/comparacoes.js` e só usam meses terminados.

## Importar extrato

1. `js/dados/extrato.js` transforma o texto em linhas com data, descrição e valor. Ele não conhece banco nenhum: descobre separador, cabeçalho e colunas pelo conteúdo. O que não consegue ler volta com o número da linha e o motivo.
2. `js/dominio/importacao.js` compara cada linha com o que já existe e dá a ela um destino: adicionar, marcar como paga ou deixar de fora. Cada coisa do app casa com uma linha só.
3. `js/telas/importar.js` mostra tudo e só grava no último botão. Até lá, o extrato fica em `state.imp`, na memória.

Para um arquivo que não é lido direito, comece por um teste novo em `testes/extrato.test.js`, com dados inventados no mesmo formato.

## O caminho de um toque

1. O botão chama uma ação de `js/acoes.js`, que confere o que foi digitado.
2. A ação chama `setState`, que guarda o estado novo e grava no navegador.
3. `valores()` pede à tela atual os nomes que ela mostra. Os números vêm de `app.calc`, um `Calculo` sobre os dados de agora.
4. `js/motor.js` compara com o que está na página e atualiza só o que mudou.

## Áreas e telas

`AREAS`, em `js/app.js`, é a lista de áreas e das telas de cada uma. O dock, a barra lateral e as abas saem dela. O endereço usa o nome da tela, como `#contas`; nomes antigos ficam em `NOMES_ANTIGOS` e continuam abrindo.

Para criar uma tela: acrescente-a em `AREAS`, escreva a função dela em `js/telas`, com o modelo no mesmo arquivo, e ligue os dois nomes em `valores()` e em `js/telas/casca.js`.

## Regras do visual

- O bloco roxo aparece uma vez por tela e traz a resposta principal.
- Roxo é gasto e ação, dourado é dinheiro guardado e vinho é atraso ou falta. Listrado é o que ainda não aconteceu.
- São sete tamanhos de letra (`--l1` a `--l7`) e três cantos (`--r-barra`, `--r-campo`, `--r-folha`), em `css/base.css`.

## Modelos de tela

Cada arquivo de `js/telas` tem a função que prepara os dados e, no fim, o modelo em HTML. No modelo, `{{ nome }}` busca o valor devolvido pela função, `sc-if` mostra ou esconde e `sc-for` repete. O texto entra sempre como texto, nunca como HTML.

## Por que não há `import`

O navegador bloqueia módulos quando a página é aberta direto do computador, e o app promete funcionar com dois cliques no `index.html`. Por isso são scripts comuns, em ordem. Um teste garante que todos os arquivos estão na lista.

## Ao publicar uma versão

1. Mude o número em `js/versao.js`, no `data-versao` do `index.html` e em todos os `?v=` dele.
2. Escreva o que mudou no `CHANGELOG.md`.
3. Rode `node testes/rodar.js`. Ele acusa se algum número ficou diferente.

O número evita que o navegador misture arquivos antigos e novos. Se isso acontecer, o app recarrega uma vez antes de tocar nos dados.

# Versões

O número segue o padrão `maior.menor.correção`. Os dados salvos em versões anteriores continuam sendo lidos.

## 3.4.0 (31 de dezembro de 2026)

- **Importar extrato em CSV**, da conta ou da fatura do cartão. O app descobre as colunas, mostra como leu e só salva depois da sua revisão. O arquivo não sai do navegador.
- Conta que o app já esperava, como o aluguel, é marcada como paga com o valor e o dia do extrato, em vez de ser criada de novo.
- O que talvez já esteja no app, pagamento de fatura e dinheiro guardado ficam de fora, com o motivo, e você decide.
- A categoria vem do que você já usou para o mesmo nome ou de pistas na descrição.
- Uma importação inteira pode ser desfeita depois, em Configurações, Dados e backup.

## 3.3.0 (31 de dezembro de 2026)

- **Patrimônio.** Quanto você tem somando a conta e as caixinhas, menos o que falta pagar no cartão, no fim de cada mês. O período anterior ao saldo que você informou aparece tracejado, como estimativa, e para onde os lançamentos deixam de explicar o saldo.
- Atualizar o saldo não descarta mais o anterior: ele fica guardado para o patrimônio ter um passado de verdade.
- **Ano contra ano.** Receitas, despesas, sobra e valor guardado nos mesmos meses de dois anos, mês a mês e por categoria.
- **Comparar um mês com qualquer outro**, e não só com o anterior, categoria por categoria.
- A Evolução diz qual foi o mês de maior economia, se os gastos estão subindo ou caindo e o que mais cresceu.
- Médias e tendências agora usam só meses terminados. Antes, o mês em andamento entrava na média e a melhorava.
- Corrigido: no celular, a Evolução de 12 meses fazia a página inteira rolar para o lado.

## 3.2.0 (30 de dezembro de 2026)

- **Calendário em Contas.** O mês inteiro com vencimentos, recebimentos, parcelas, faturas, depósitos e o que já foi pago, cada um no dia em que o dinheiro se move. Tocar em um dia mostra tudo dele e deixa pagar dali mesmo. A lista continua, e o app lembra qual você prefere.
- **Central de fixas.** Cada conta fixa tem uma tela com os próximos lançamentos, o que já foi pago mês a mês e os botões de pausar, encerrar e excluir. Dá para pular um mês só.
- Tocar em um mês de "Fixas e parcelas" mostra o que compõe o valor já comprometido.
- O app avisa antes de cadastrar a mesma conta fixa duas vezes.
- Corrigido: ao mudar o começo de uma conta fixa já paga para o mês seguinte, o mês pago sumia das despesas.
- Corrigido: com um valor novo marcado para o futuro, a tela de fixas pulava os meses antes dele, e pausar só valia depois da mudança.

## 3.1.0 (30 de dezembro de 2026)

- **Orçamento por categoria.** Um limite por mês, com o que já foi lançado, o que resta e a comparação com o mês anterior. O limite pode valer dali em diante ou só em um mês.
- O app avisa quando uma categoria chega a 80% do limite e quando passa dele, também ao lançar uma despesa.
- Para começar, ele sugere limites pela média dos últimos três meses.
- **Metas nas caixinhas.** Uma caixinha pode ter o valor desejado e um prazo. O app mostra quanto falta, em que mês você chega e quanto guardar para chegar a tempo.
- Depósitos a mais, fora do plano do mês, e caixinhas sem valor fixo.
- No painel, o orçamento e as metas aparecem juntos, e um traço marca o limite de cada categoria.

## 3.0.0 (30 de dezembro de 2026)

O app foi reorganizado em quatro áreas, cada uma com uma pergunta.

- **Painel:** como estou agora? Passou de dez blocos para cinco. O que já aconteceu aparece cheio, e o que falta, listrado.
- **Movimentos:** o que entrou, saiu e falta pagar? Reúne Lançamentos, Contas, Cartões e Fixas e parcelas.
- **Planejar:** o que quero fazer com o dinheiro? Reúne Caixinhas e Simulação.
- **Análises:** o que mudou com o tempo? Reúne Mês e Evolução.
- Tela nova de contas a pagar, a receber e a guardar, das atrasadas às dos próximos meses.
- Tela nova de contas fixas e parcelas, com o que já está comprometido em cada mês.
- A busca procura em todos os meses, também por categoria e banco.
- No cadastro, o valor vem primeiro.
- Letras em sete tamanhos e cantos em três, no lugar de dezessete e mais de vinte.

Nenhuma função saiu do app. Os endereços antigos das telas continuam abrindo.

## 2.6.0 (30 de dezembro de 2026)

O app passa a guardar o que aconteceu separado do que foi planejado.

- Editar ou excluir um lançamento, uma caixinha ou um cartão não muda mais o que já foi pago, recebido ou depositado.
- Ao marcar como pago ou recebido, dá para informar o valor de verdade. O salário continua entrando sozinho e aceita ajuste.
- A fatura pode ser paga em partes, com desconto ou com juros.
- O cartão ganha o dia de fechamento, que define em qual fatura cada compra cai.
- Contas fixas podem ser pausadas, retomadas e encerradas. Compras podem ser estornadas ou canceladas.
- Cada depósito das caixinhas guarda o valor e a data em que foi feito.
- O painel e a simulação mostram a mesma previsão. A média de gastos do dia a dia virou uma opção da simulação.
- Um registro com problema fica separado, em vez de impedir os outros de abrir.
- Backup de uma versão mais nova e datas que não existem são recusados.
- Desfazer volta só a última ação.
- Editar uma hipótese da simulação voltou a funcionar.

Na primeira abertura, os dados passam para um formato novo. Os antigos continuam guardados no navegador, sem alteração.

## 2.5.0 (30 de dezembro de 2026)

- O app foi separado em arquivos: contas, dados, telas e estilos. Na tela, nada muda.
- Testes automáticos das contas, dos dados e das telas, na pasta `testes`.
- A fonte das letras agora vem junto com o app, sem buscar no Google.
- Se o navegador misturar arquivos de versões diferentes, o app recarrega antes de abrir.

## 2.4.1 (30 de dezembro de 2026)

- Novo endereço: [wellingtn.github.io/pocketful](https://wellingtn.github.io/pocketful/). O antigo, `/controle-de-gastos/`, saiu do ar, mas os dados salvos no navegador continuam aparecendo no novo.
- README, licença e este histórico.

## 2.4.0 (30 de dezembro de 2026)

- Ao marcar uma compra parcelada como paga, dá para escolher só esta parcela, algumas ou todas.
- Parcelas dos próximos meses entram como antecipadas no mês do pagamento, com o desconto que tiver.
- "Ainda não paguei" devolve as parcelas adiantadas aos meses delas.

## 2.3.0 (30 de dezembro de 2026)

- Marcar despesas como pagas, dizendo de onde saiu o dinheiro.
- Contas a pagar no painel e fatura do cartão paga de uma vez.
- Retirada das caixinhas, de volta para o saldo em conta ou para outro destino.
- Simulação dos próximos meses, com entradas futuras, gastos novos e parcelas antecipadas.

## 2.2.0 (30 de dezembro de 2026)

- Pix, débito e crédito guardam o banco usado.
- Forma de pagamento e banco em listas que abrem.

## 2.1.0 (30 de dezembro de 2026)

- Compra parcelada só no Pix ou no crédito.
- Compra à vista também aceita crédito.

## 2.0.0 (29 de dezembro de 2026)

- O Controle de gastos passa a se chamar Pocketful, com logo e abertura próprios.
- Visual refeito, com tema escuro e barra lateral.
- Configurações com moeda, categorias, backup e informações do app.
- Saldo estimado, receitas no gráfico e gráfico em colunas.
- Antecipação de parcelas e busca nos carnês.
- Caixinhas e cartões em grade.

## 1.0.0 (29 de dezembro de 2026)

- Primeira versão: receitas, despesas, parcelas, cartões, caixinhas e painel com gráficos.

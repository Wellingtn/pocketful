<div align="center">

<img src="prints/logo.png" width="88" alt="">

# Pocketful

Controle de gastos pessoal que roda inteiro no navegador, sem conta e sem servidor.

[![Versão](https://img.shields.io/badge/dynamic/regex?url=https%3A%2F%2Fraw.githubusercontent.com%2FWellingtn%2Fpocketful%2Fmain%2Fjs%2Fversao.js&search=VERSAO%20%3D%20%27(%5B0-9.%5D%2B)%27&replace=%241&label=vers%C3%A3o&color=5B34A6)](CHANGELOG.md)
[![Site](https://img.shields.io/website?url=https%3A%2F%2Fwellingtn.github.io%2Fpocketful%2F&label=site&up_message=no%20ar&down_message=fora%20do%20ar&up_color=5B34A6)](https://wellingtn.github.io/pocketful/)
[![Dependências](https://img.shields.io/badge/depend%C3%AAncias-nenhuma-5B34A6)](#como-é-feito)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-C99A2E)](LICENSE)

**[Abrir o Pocketful](https://wellingtn.github.io/pocketful/)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="prints/painel-escuro.webp">
  <img src="prints/painel-claro.webp" alt="Painel de dezembro, com o saldo de hoje, a previsão, as receitas e despesas do mês e as próximas contas" width="100%">
</picture>

</div>

## O que dá para fazer

O app tem quatro áreas, e cada uma responde a uma pergunta.

**Painel: como estou agora?** Mostra o saldo, a previsão, as receitas e as despesas do mês. O que já aconteceu aparece cheio, e o que falta, listrado. Embaixo ficam as próximas contas, as categorias que mais pesaram, o orçamento e as metas.

**Movimentos: o que entrou, saiu e falta pagar?**

- **Lançamentos** fixos ou de momento, no Pix, débito, dinheiro ou crédito, à vista ou parcelados. A busca procura em todos os meses.
- **Importar extrato** em CSV, da conta ou da fatura do cartão. O arquivo é lido no navegador, sem ser enviado. O app descobre as colunas, sugere categorias, marca como paga a conta que já esperava e deixa de fora o que talvez já esteja lançado. Você revisa antes de salvar e pode desfazer a importação inteira depois.
- **Contas** a pagar, a receber e a guardar, das atrasadas às dos próximos meses. Ao marcar como paga, você diz quanto pagou e de onde saiu o dinheiro. A fatura pode ser paga em partes, e a compra parcelada, uma, algumas ou todas as parcelas. Dá para ver em lista ou em **calendário**, com cada valor no dia em que o dinheiro se move.
- **Cartões** só para organizar: nome, cor ou foto, vencimento e fechamento da fatura. Nunca é preciso informar o número.
- **Fixas e parcelas**, com o que já está comprometido em cada mês. Cada conta fixa tem a sua tela, com os próximos lançamentos e o que já foi pago. Dá para pular um mês, pausar, encerrar, antecipar e estornar.

**Planejar: o que quero fazer com o dinheiro?** O **orçamento** tem um limite por categoria e avisa quando você chega perto dele. Cada **caixinha** tem um valor por mês, os depósitos e as retiradas, e pode ter uma **meta** com prazo: o app diz em que mês você chega lá. A **simulação** responde se dá para pagar tudo neste mês e nos cinco seguintes, e mostra o que muda se entrar mais dinheiro, se surgir um gasto ou se você antecipar parcelas.

**Análises: o que mudou com o tempo?** Um mês comparado com qualquer outro, um **ano contra o anterior**, quanto sobrou em cada mês e o que mais cresceu. O **patrimônio** soma a conta e as caixinhas e desconta o que falta pagar no cartão. Médias e comparações de período usam só meses terminados.

Editar ou excluir algo não muda o que já foi pago: o histórico guarda o valor e a data de verdade.

<table>
  <tr>
    <td width="50%"><img src="prints/orcamento.webp" alt="Orçamento de dezembro, com o total disponível e o limite de cada categoria"><br>Orçamento, com o que ainda dá para gastar</td>
    <td width="50%"><img src="prints/metas.webp" alt="Duas caixinhas com meta, o progresso e o mês em que cada uma é alcançada"><br>Metas, com o mês em que você chega lá</td>
  </tr>
  <tr>
    <td><img src="prints/calendario.webp" alt="Calendário de janeiro, com salário, faturas e contas em cada dia"><br>Calendário, com o dia escolhido ao lado</td>
    <td><img src="prints/fixa.webp" alt="Aluguel, com os próximos lançamentos e os meses já pagos"><br>Uma conta fixa, do que vem ao que já foi pago</td>
  </tr>
  <tr>
    <td><img src="prints/contas.webp" alt="Contas a pagar, a receber e a guardar até o fim de janeiro"><br>Contas, das mais próximas às mais distantes</td>
    <td><img src="prints/fixas.webp" alt="Contas fixas e parcelas comprometidas nos próximos seis meses"><br>O que já está comprometido em cada mês</td>
  </tr>
  <tr>
    <td><img src="prints/parcelas.webp" alt="Janela de pagamento com duas parcelas de uma compra selecionadas"><br>Escolha de quais parcelas foram pagas</td>
    <td><img src="prints/evolucao.webp" alt="Quanto sobrou em cada mês e gastos por categoria, com a barra lateral"><br>Evolução, aqui com a barra lateral</td>
  </tr>
  <tr>
    <td><img src="prints/colunas.webp" alt="Arquivo do banco lido, com o resultado ao lado das colunas escolhidas"><br>Extrato: como o arquivo foi lido</td>
    <td><img src="prints/revisao.webp" alt="Revisão do extrato, com contas já esperadas e gastos novos"><br>Extrato: revisão antes de salvar</td>
  </tr>
  <tr>
    <td><img src="prints/patrimonio.webp" alt="Patrimônio no fim de cada mês, com a parte estimada tracejada"><br>Patrimônio, com a parte estimada tracejada</td>
    <td><img src="prints/anos.webp" alt="Receitas, despesas e sobra de 2026 ao lado das de 2025"><br>Um ano contra o anterior</td>
  </tr>
  <tr>
    <td><img src="prints/simulacao.webp" alt="Simulação de janeiro, com o saldo previsto para seis meses"><br>Simulação dos próximos meses</td>
    <td><img src="prints/cartoes.webp" alt="Cartões cadastrados, lado a lado"><br>Cartões, com os gastos de cada um</td>
  </tr>
</table>

No celular, com o tema escuro:

<img src="prints/celular.webp" alt="Painel, orçamento e metas em telas de celular, no tema escuro" width="100%">

<sub>Os valores, compras e bancos dos prints são inventados.</sub>

## Seus dados

Tudo o que você cadastra fica no armazenamento do seu navegador. Não existe servidor, conta nem conexão com banco.

- **Cada navegador tem os seus dados.** O que você cadastra no computador não aparece no celular. Para levar de um para o outro, use **Baixar backup** e **Restaurar backup**, em Configurações.
- **Limpar os dados do navegador apaga os lançamentos.** Baixe um backup de vez em quando.
- **Depois de aberto, o app só acessa a internet para uma coisa:** buscar a cotação quando você troca de moeda. Só o código da moeda é enviado, nunca os seus lançamentos.
- **O saldo é uma estimativa.** Ele parte do valor que você informa e acompanha o que é registrado no app.

Também dá para baixar os lançamentos em uma planilha CSV.

## Como usar

O jeito mais simples é abrir [wellingtn.github.io/pocketful](https://wellingtn.github.io/pocketful/).

Para usar uma cópia no seu computador, baixe o projeto e abra o `index.html` no navegador. Não precisa instalar nada.

```bash
git clone https://github.com/Wellingtn/pocketful.git
```

Para ter o seu próprio endereço, faça um fork e ative o GitHub Pages em **Settings > Pages**, com o branch `main` e a pasta `/ (root)`.

## Como é feito

HTML, CSS e JavaScript puro, sem bibliotecas e sem etapa de build. Para mudar algo, edite o arquivo e recarregue a página.

| Pasta | O que tem |
| --- | --- |
| [`js/dominio`](js/dominio) | As contas. Não conhecem a tela nem o armazenamento |
| [`js/dados`](js/dados) | Gravar, conferir, backup e planilha |
| [`js/telas`](js/telas) | O que cada tela mostra e como é desenhada |
| [`css`](css) e [`assets`](assets) | Estilos, fonte e imagens |
| [`testes`](testes) | Testes automáticos |
| [`docs`](docs) | [Como o código se organiza](docs/arquitetura.md) e [formato dos dados](docs/dados.md) |

Para rodar os testes, é preciso ter o [Node](https://nodejs.org) 18 ou mais novo. Nada mais precisa ser instalado.

```bash
node testes/rodar.js
```

O que mudou em cada versão está no [histórico](CHANGELOG.md).

Achou um erro ou tem uma ideia? [Abra uma issue](https://github.com/Wellingtn/pocketful/issues). Não inclua o seu backup, porque ele tem os seus lançamentos.

## Créditos

- Fonte [Archivo](https://github.com/Omnibus-Type/Archivo), da Omnibus-Type, sob a [licença OFL](assets/fontes/OFL.txt)
- Cotações da [ExchangeRate-API](https://www.exchangerate-api.com)

## Licença

[MIT](LICENSE). Você pode usar, copiar, mudar e distribuir, desde que mantenha o aviso de licença. A fonte tem a licença dela.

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
  <img src="prints/painel-claro.webp" alt="Painel de dezembro, com o resultado do mês, a divisão dos gastos e o saldo estimado" width="100%">
</picture>

</div>

## O que dá para fazer

**Registrar o que entra e o que sai.** Receitas e despesas podem ser fixas, que se repetem todo mês, ou de momento. Compras aceitam Pix, débito, dinheiro ou crédito, à vista ou parceladas no Pix e no crédito.

**Ver para onde o dinheiro vai.** O painel mostra se o mês está positivo, quanto foi para cada tipo de gasto e as categorias que mais pesam. O gráfico pode ser uma barra única ou colunas.

**Saber o que falta pagar.** As contas dos próximos 30 dias aparecem em uma lista. Ao marcar como paga, você diz quanto pagou e de onde saiu o dinheiro. A fatura do cartão pode ser paga em partes. Em compra parcelada, dá para marcar só uma, algumas ou todas as parcelas.

**Testar antes de decidir.** A simulação responde se dá para pagar as contas deste mês e dos cinco seguintes e mostra o que muda se entrar mais dinheiro, se surgir um gasto ou se você antecipar parcelas.

**Mudar de ideia sem bagunçar o passado.** Contas fixas podem ser pausadas ou encerradas, e compras podem ser estornadas. O que já foi pago continua no histórico, com o valor e a data de verdade.

**Guardar com um plano.** Cada caixinha tem um valor por mês, a marcação de depósito feito e as retiradas, com o destino do dinheiro.

**Lembrar qual cartão foi usado.** Os cartões servem só para organizar. Cadastre nome, cor ou foto, o vencimento e o fechamento da fatura. Nunca é preciso informar o número.

<table>
  <tr>
    <td width="50%"><img src="prints/lancamentos.webp" alt="Lista de lançamentos de dezembro, com o botão de marcar como pago em cada despesa"><br>Lançamentos do mês, com busca e filtros</td>
    <td width="50%"><img src="prints/parcelas.webp" alt="Janela de pagamento com as parcelas 2, 3 e 4 de uma compra selecionadas"><br>Escolha de quais parcelas foram pagas</td>
  </tr>
  <tr>
    <td><img src="prints/simulacao.webp" alt="Simulação de janeiro, com o saldo previsto para seis meses"><br>Simulação, aqui com a barra lateral</td>
    <td><img src="prints/cartoes.webp" alt="Cartões cadastrados, lado a lado"><br>Cartões, com os gastos de cada um</td>
  </tr>
</table>

No celular, com o tema escuro:

<img src="prints/celular.webp" alt="Painel, caixinhas e cartões em telas de celular, no tema escuro" width="100%">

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

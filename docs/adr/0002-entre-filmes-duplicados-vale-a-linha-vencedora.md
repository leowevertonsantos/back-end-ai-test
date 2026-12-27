# Entre linhas duplicadas de um filme, vale a que marca vencedor

Como duas vitórias no mesmo ano geram um intervalo de prêmios 0, importar duas vezes a linha de um mesmo vencedor criaria um intervalo 0 falso para os seus produtores. Decidimos que duas linhas são o mesmo filme só quando são iguais em tudo exceto no `winner` (mesmo ano, título, estúdios e produtores) e que só uma linha por filme é importada: a primeira que tem `winner = yes`; se nenhuma tiver, a primeira do arquivo. As demais viram linhas rejeitadas com o motivo de duplicidade.

Linhas com o mesmo ano e título, mas estúdios ou produtores diferentes, são filmes diferentes e são todas importadas. O CSV é a fonte de verdade: só tratamos como repetição o que o arquivo de fato repete, e não descartamos um crédito que ele declara.

A comparação é feita depois das regras por linha, com os estúdios e os produtores já separados e na ordem do crédito. Diferenças que essas regras já apagam, como espaços nas pontas e "A and B" contra "A, B", não separam duas linhas; a ordem dos nomes separa.

## Opções consideradas

- **Filme identificado só por ano + título**: era a decisão anterior. A linha escolhida valia por inteiro e os estúdios e produtores da preterida ficavam de fora. Abandonada porque descartava um crédito declarado no arquivo com base só no título.
- **Importar todas as linhas**: trata o CSV como verdade também na repetição, ao custo do intervalo 0 falso.
- **Unir os produtores das linhas de mesmo ano e título**: inventa um crédito que nenhuma linha do arquivo declara.

## Consequências

Dois vencedores com o mesmo ano e título e créditos diferentes são dois filmes. Um produtor creditado nos dois recebe duas vitórias no mesmo ano e, com isso, um intervalo de prêmios 0. `GET /movies` pode trazer dois filmes com o mesmo ano e título.

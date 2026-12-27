# Entre linhas duplicadas de um filme, vale a que marca vencedor

Como duas vitórias no mesmo ano geram um intervalo de prêmios 0, importar duas vezes a linha de um mesmo vencedor criaria um intervalo 0 falso para os seus produtores. Decidimos que um filme é identificado por ano + título exatos e que só uma linha por filme é importada: a que tem `winner = yes`; se nenhuma ou mais de uma tiver, a primeira do arquivo. As demais viram linhas rejeitadas com o motivo de duplicidade.

A linha escolhida vale por inteiro, inclusive estúdios e produtores: os dados das linhas preteridas não são combinados com os dela.

## Opções consideradas

- **Importar todas as linhas**: trata o CSV como verdade também na repetição, ao custo do intervalo 0 falso.
- **Manter a primeira linha e só aproveitar o `winner` da repetida**: misturaria os produtores de uma linha com a vitória de outra.
- **Unir os produtores das linhas**: inventa um crédito que nenhuma linha do arquivo declara.

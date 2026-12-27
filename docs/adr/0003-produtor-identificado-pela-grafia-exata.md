# Produtor é identificado pela grafia exata do nome

O arquivo fornecido tem a mesma pessoa com grafias diferentes: "Michael DeLuca" vence em 2008 e "Michael De Luca" em 2015. Decidimos comparar nomes de forma exata, removendo apenas espaços nas pontas e espaços repetidos, porque o CSV é a fonte de verdade e qualquer unificação seria um palpite nosso sobre os dados. Com isso, DeLuca e De Luca são dois produtores com uma vitória cada, e não um produtor com intervalo 7.

A separação dos produtores de um filme é sempre por vírgula e por " and ", sem lista de exceções. Limitação conhecida: "Sid and Marty Krofft" vira "Sid" e "Marty Krofft".

## Opções consideradas

- **Ignorar maiúsculas e espaços**: uniria DeLuca e De Luca, mas pode fundir pessoas diferentes em outros arquivos e obriga a escolher qual grafia devolver.
- **Semelhança aproximada**: uniria também Norm/Norman Golightly e Steve/Steven Perry, com risco alto de falso positivo.

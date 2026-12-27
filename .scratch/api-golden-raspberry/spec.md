# API do Golden Raspberry Awards — Pior Filme

Status: ready-for-agent

Esta spec descreve a API inteira pedida na avaliação de back-end. O repositório ainda não tem código: tem o enunciado em PDF, o arquivo CSV oficial, o `GLOSSARY.md` e cinco ADRs em `docs/adr/`. Os termos em negrito são os do glossário e devem ser usados com o mesmo sentido no código (em inglês) e na documentação (em português).

## Problem Statement

Quem avalia o teste precisa de uma API RESTful que leia de um arquivo CSV a lista de **Filmes** da categoria Pior Filme do Golden Raspberry Awards e responda qual **Produtor** teve o maior **Intervalo de prêmios** e qual obteve duas **Vitórias** mais rápido.

O avaliador vai trocar o arquivo oficial por outros conjuntos de dados, com cenários diferentes, e espera o resultado certo em todos. O enunciado não diz o que fazer com várias situações que esses arquivos podem trazer: mais de um **Vencedor** no mesmo ano, anos sem **Vencedor**, o mesmo **Produtor** escrito de duas formas, vários **Produtores** no mesmo campo, linhas com erro e **Filmes** repetidos. Sem uma regra explícita para cada uma, a resposta depende do acaso da implementação e o avaliador não tem como saber por que um número saiu diferente do que esperava.

Hoje não existe nada que rode: nem a aplicação, nem os testes, nem as instruções de execução.

## Solution

Uma aplicação Node que, ao iniciar, faz a **Importação** do CSV para um banco SQLite em memória e expõe três recursos de leitura em JSON:

- `GET /producers/award-intervals`: os **Intervalos de prêmios** mínimo e máximo, no formato do enunciado.
- `GET /movies`: a lista de **Filmes**, filtrável por ano e por **Vencedor**.
- `GET /rejected-rows`: as **Linhas rejeitadas** pela **Importação**, com número da linha, motivo e conteúdo original.

O avaliador troca o arquivo de dados por uma variável de ambiente, sem tocar no código. Cada situação que o enunciado deixa em aberto tem uma regra escrita nesta spec e nos ADRs, e um teste de integração que a demonstra. Quando a **Importação** deixa uma linha de fora, isso fica visível no log e em `GET /rejected-rows`, em vez de acontecer em silêncio.

O repositório traz também um README em português, documentação OpenAPI servida pela própria aplicação, verificação automática em CI e o registro das interações com o agente de IA.

## User Stories

### Intervalos de prêmios

1. Como avaliador, quero consultar `GET /producers/award-intervals`, para obter o **Produtor** com o maior **Intervalo de prêmios** e o que obteve duas **Vitórias** mais rápido.
2. Como avaliador, quero a resposta exatamente no formato do enunciado (`min` e `max`, cada item com `producer`, `interval`, `previousWin` e `followingWin`), para conferi-la de forma automática.
3. Como avaliador, quero que todos os **Produtores** empatados no menor intervalo apareçam em `min`, para que nenhum empate seja escondido.
4. Como avaliador, quero que todos os **Produtores** empatados no maior intervalo apareçam em `max`, para que nenhum empate seja escondido.
5. Como avaliador, quero que um **Produtor** com três ou mais **Vitórias** gere um **Intervalo de prêmios** para cada par de **Vitórias consecutivas**, para que o intervalo não seja medido entre a primeira e a última.
6. Como avaliador, quero que o mesmo **Produtor** possa aparecer mais de uma vez em `min` ou em `max`, para que dois intervalos iguais dele sejam ambos listados.
7. Como avaliador, quero que só **Vencedores** contem como **Vitória**, para que as indicações sem prêmio não alterem os intervalos.
8. Como avaliador, quero que cada **Produtor** creditado em um **Vencedor** receba a sua própria **Vitória**, para que a coautoria seja contada para todos.
9. Como avaliador, quero que duas **Vitórias** do mesmo **Produtor** no mesmo ano gerem um **Intervalo de prêmios** 0, para que anos com mais de um **Vencedor** sejam tratados de forma previsível.
10. Como avaliador, quero que anos sem nenhum **Vencedor** não quebrem o cálculo, para que o arquivo não precise ter um **Vencedor** por ano.
11. Como avaliador, quero o resultado correto mesmo quando as linhas do arquivo não estão em ordem de ano, para que a ordem do CSV não influencie a resposta.
12. Como avaliador, quero `min` e `max` vazios, com status 200, quando nenhum **Produtor** tem duas **Vitórias**, para distinguir "sem dados" de erro.
13. Como avaliador, quero que o único **Intervalo de prêmios** existente apareça em `min` e em `max`, para que a resposta siga a mesma regra com qualquer quantidade de dados.
14. Como consumidor da API, quero os itens de `min` e de `max` sempre na mesma ordem, para comparar respostas sem ordená-las.
15. Como avaliador, quero que nomes escritos de forma diferente sejam **Produtores** diferentes, para que a API não funda duas pessoas por palpite.
16. Como avaliador, quero que espaços nas pontas e espaços repetidos no nome não criem um **Produtor** novo, para que diferenças invisíveis não separem a mesma grafia.
17. Como avaliador, quero que o campo de produtores seja separado por vírgula e pela palavra "and", com qualquer combinação de maiúsculas e só quando ela é uma palavra inteira, para que cada **Produtor** de um **Filme** seja reconhecido individualmente sem partir nomes como "Wes Anderson".
18. Como avaliador, quero que um **Produtor** repetido no crédito do mesmo **Filme** conte uma vez só, para que a repetição não crie um **Intervalo de prêmios** 0 falso.

### Filmes

19. Como consumidor da API, quero consultar `GET /movies`, para ler a lista de **Filmes** com ano, título, **Estúdios**, **Produtores** e a marca de **Vencedor**.
20. Como consumidor da API, quero filtrar os **Filmes** por ano, para ver os concorrentes de uma edição.
21. Como consumidor da API, quero filtrar os **Filmes** por **Vencedor** (`true` ou `false`), para separar quem venceu de quem só foi indicado.
22. Como consumidor da API, quero combinar os filtros de ano e de **Vencedor**, para ver os **Vencedores** de um ano específico.
23. Como consumidor da API, quero uma lista vazia com status 200 quando nenhum **Filme** atende ao filtro, para distinguir "nenhum resultado" de erro.
24. Como consumidor da API, quero status 400 com mensagem em JSON quando o filtro é inválido, para saber que o problema está na minha requisição.
25. Como consumidor da API, quero os **Filmes** sempre na mesma ordem, para que duas consultas iguais devolvam a mesma lista.
26. Como consumidor da API, quero os **Produtores** de cada **Filme** na ordem em que aparecem no arquivo, para reconhecer o crédito original.
27. Como consumidor da API, quero os **Estúdios** de cada **Filme** como lista, para não ter de separar o texto por conta própria.

### Importação

28. Como avaliador, quero que a **Importação** aconteça ao iniciar a aplicação, para que a API responda com os dados do arquivo sem nenhum passo manual.
29. Como avaliador, quero indicar outro arquivo CSV por variável de ambiente, para testar outros conjuntos de dados sem editar o código.
30. Como avaliador, quero que a aplicação use o arquivo oficial quando eu não indicar nenhum, para rodar o projeto com um único comando.
31. Como avaliador, quero que a **Importação** pule uma linha com problema e continue com as demais, para que um erro de digitação não derrube a API.
32. Como avaliador, quero consultar `GET /rejected-rows`, para saber quais linhas ficaram de fora, em que posição do arquivo estavam e por quê.
33. Como avaliador, quero ver o conteúdo original de cada **Linha rejeitada**, para localizar o problema sem abrir o arquivo.
34. Como operador, quero cada **Linha rejeitada** registrada também no log, para perceber o problema ao iniciar a aplicação.
35. Como avaliador, quero que entre linhas repetidas do mesmo **Filme** valha a que marca **Vencedor**, para que a repetição não esconda uma **Vitória** nem crie uma falsa.
36. Como avaliador, quero que as linhas repetidas que não foram usadas apareçam como **Linhas rejeitadas**, para saber que o arquivo tinha repetição.
37. Como avaliador, quero que um **Filme** sem **Estúdio** seja importado normalmente, para que um campo não essencial não descarte a linha.
38. Como avaliador, quero que uma linha sem a coluna de **Vencedor**, ou com ela vazia, seja lida como não **Vencedor**, para que só `yes` marque uma **Vitória**.
39. Como avaliador, quero que campos entre aspas contendo ponto e vírgula sejam lidos corretamente, para que títulos com o separador não quebrem a linha.
40. Como avaliador, quero que linhas em branco sejam ignoradas sem virar **Linha rejeitada**, para que o registro traga só problemas reais.
41. Como operador, quero que a aplicação não suba quando o arquivo não existe, não pode ser lido ou não tem uma coluna obrigatória no cabeçalho, para não ficar no ar uma API vazia por engano.
42. Como operador, quero uma mensagem clara e código de saída diferente de zero nessa falha, para identificar a causa de imediato.
43. Como operador, quero ver no log um resumo da **Importação** (quantos **Filmes** importados e quantas **Linhas rejeitadas**), para confirmar que o arquivo certo foi lido.
44. Como avaliador, quero que a aplicação suba com um arquivo que só tem o cabeçalho, para que a ausência de dados seja tratada como um conjunto de dados válido.
45. Como avaliador, quero que um ponto e vírgula sobrando no fim das linhas não descarte nenhuma delas, para que um arquivo exportado com separador final seja importado por inteiro.
46. Como avaliador, quero que arquivos com quebras de linha LF, CRLF ou as duas misturadas, com ou sem BOM, sejam lidos da mesma forma, para que o sistema onde o arquivo foi editado não mude o resultado.
47. Como operador, quero um aviso no log quando o cabeçalho não tem a coluna `winner`, para entender por que nenhum **Filme** saiu como **Vencedor**.

### Convenções HTTP

48. Como consumidor da API, quero que cada recurso tenha a sua própria URI e responda a GET com o código de status adequado, para que a API esteja no nível 2 de maturidade de Richardson.
49. Como consumidor da API, quero status 404 em rotas inexistentes, para saber que o recurso não existe.
50. Como consumidor da API, quero status 405 com o cabeçalho `Allow` quando uso um verbo não suportado em um recurso existente, para saber quais verbos são aceitos.
51. Como consumidor da API, quero que todas as respostas de erro tenham o mesmo formato JSON, para tratá-las com um código só.
52. Como consumidor da API, quero uma documentação OpenAPI servida pela própria aplicação, para conhecer os recursos, os filtros e os formatos sem ler o código.

### Execução e entrega

53. Como avaliador, quero rodar o projeto sem instalar banco de dados nem compilar nada além de `npm install`, para avaliá-lo em qualquer máquina com Node 24.
54. Como avaliador, quero mudar a porta por variável de ambiente, para evitar conflito com outro serviço.
55. Como avaliador, quero um README com as instruções para rodar o projeto e os testes de integração, para não ter de descobri-las no código.
56. Como avaliador, quero que o README liste as limitações conhecidas, para entender resultados que pareçam estranhos.
57. Como avaliador, quero testes de integração que confirmem a resposta para o arquivo oficial, para ver que os dados obtidos batem com os fornecidos.
58. Como avaliador, quero testes de integração com arquivos de cenário, para ver que a precisão não depende do arquivo oficial.
59. Como revisor de código, quero que as regras de negócio estejam em um lugar só, para lê-las sem percorrer strings de SQL.
60. Como revisor de código, quero que lint, checagem de tipos e testes rodem em CI a cada envio, para confiar que o que está no repositório passa.
61. Como avaliador, quero encontrar no repositório o histórico das interações com o agente de IA e um resumo delas, para avaliar como a IA foi usada.
62. Como revisor de código, quero o código organizado em camadas conhecidas, com as dependências apontando para o domínio, para saber onde estão as regras, os casos de uso, o banco e o HTTP sem ler tudo.
63. Como revisor de código, quero que um import que quebre a regra de dependência entre camadas reprove o lint, para que a organização não dependa de disciplina.

## Implementation Decisions

### Base técnica

- Node 24 ou superior, com TypeScript executado direto pelo Node, sem etapa de build (ADR-0004). Isso restringe o código à sintaxe que o Node consegue apagar: sem `enum`, sem `namespace`, sem propriedades declaradas nos parâmetros do construtor, e com a extensão `.ts` escrita nos imports. A checagem de tipos roda à parte, sem emitir arquivos, com as opções do compilador que reprovam essa sintaxe.
- Módulos ES. A versão mínima do Node fica declarada no manifesto do pacote.
- Dependências de execução: Fastify (HTTP), `csv-parse` (leitura do CSV) e os plugins do Fastify para OpenAPI. O banco é o `node:sqlite`, que acompanha o Node.
- Dependências de desenvolvimento: TypeScript (só para checar tipos) e Biome (lint, formatação e a regra de dependência entre camadas). Os testes usam o executor embutido `node:test` com `node:assert`.
- Código, identificadores e contrato da API em inglês; README, ADRs, glossário e esta spec em português.

### Arquitetura em camadas (ADR-0005)

O código é organizado em quatro camadas, `domain`, `application`, `infrastructure` e `http`, mais uma raiz de composição fora delas. As dependências apontam para o domínio. O motivo é legibilidade para quem revisa, e ele serve de critério: só entra o que ajuda a leitura.

Quem pode importar quem:

| Camada | Importa | Não importa |
| --- | --- | --- |
| `domain` | nada | outras camadas, bibliotecas e módulos do Node |
| `application` | `domain` | `infrastructure`, `http` e bibliotecas de entrada e saída |
| `infrastructure` | `application` e `domain` | `http` |
| `http` | `application` e `domain` | `infrastructure` |
| raiz de composição | todas | — |

O que fica em cada uma:

- **`domain`**: tipos simples e imutáveis e funções puras.
  - Tipos: **Filme**, **Vitória**, **Intervalo de prêmios**, **Linha rejeitada** com os seis motivos, e a linha como foi lida do arquivo (os campos em texto, o número da linha e o conteúdo original).
  - Regras por linha: recebem uma linha lida e devolvem um **Filme** ou uma **Linha rejeitada** por `invalid_year`, `empty_title` ou `no_producers`. Incluem a separação de **Produtores** e de **Estúdios** e a leitura de `winner`.
  - Resolução de **Filmes** repetidos (ADR-0002): recebe os **Filmes** aceitos e devolve os que ficam e as **Linhas rejeitadas** por `duplicate_movie`.
  - Cálculo dos **Intervalos de prêmios**: recebe as **Vitórias** e devolve `min` e `max`.
- **`application`**: duas portas e dois casos de uso.
  - Porta do repositório: gravar o resultado da **Importação**, listar **Filmes** com filtros, listar **Vitórias** ordenadas e listar **Linhas rejeitadas**.
  - Porta do leitor de CSV: devolve as linhas lidas, as **Linhas rejeitadas** já na leitura e os avisos do arquivo (hoje um só, o do cabeçalho sem a coluna `winner`); lança erro na falha de arquivo.
  - Caso de uso de **Importação**: chama o leitor, aplica as regras por linha, resolve os repetidos, grava pelo repositório e devolve o resultado, com a quantidade de **Filmes**, as **Linhas rejeitadas** e os avisos.
  - Caso de uso dos **Intervalos de prêmios**: lista as **Vitórias** pelo repositório e aplica o cálculo.
  - As portas são tipos TypeScript, e os casos de uso são funções que recebem as portas por parâmetro.
- **`infrastructure`**: as duas implementações das portas.
  - Repositório em SQLite: único lugar com SQL (ADR-0004). Cria o esquema e atende às quatro operações da porta.
  - Leitor de CSV: único lugar que conhece o `csv-parse`. Faz tudo o que a seção "Leitura do arquivo" descreve, obtém o número da linha e o conteúdo original e rejeita por `malformed_row` e `column_mismatch`.
- **`http`**: as rotas do Fastify, os esquemas de entrada e de saída (que validam os filtros e geram o OpenAPI), os tratadores de erro e o 405.
  - A rota dos **Intervalos de prêmios** chama o caso de uso.
  - As rotas de **Filmes** e de **Linhas rejeitadas** chamam a porta do repositório diretamente, porque ali um caso de uso só repassaria a chamada.
  - As rotas recebem o caso de uso e a porta por parâmetro e não conhecem o SQLite.
- **Raiz de composição**: a fábrica da aplicação e o ponto de entrada.
  - Fábrica: recebe o caminho do CSV e as opções de log, cria o banco em memória, o repositório e o leitor, executa o caso de uso de **Importação**, registra as rotas e devolve a aplicação pronta, sem abrir porta. Falha (promessa rejeitada) na falha de arquivo. É o único ponto usado pelos testes.
  - Log: os casos de uso não escrevem no log. Onde esta spec diz que a **Importação** registra algo no log (cada **Linha rejeitada**, o resumo e o aviso da coluna `winner`), quem escreve é a fábrica, com o registrador do Fastify, a partir do resultado que o caso de uso devolve.
  - Ponto de entrada: lê as variáveis de ambiente, chama a fábrica e abre a porta. Em caso de falha, escreve a mensagem no log e encerra com código de saída diferente de zero. Fica mínimo porque não é coberto por teste automatizado.

O que fica de fora, por não ajudar a leitura: classes de entidade, objetos de valor, contêiner de injeção de dependência, conversores entre formatos iguais (a resposta de `GET /movies` tem o mesmo formato do **Filme** do domínio) e porta de log.

A regra de dependência é verificada pelo lint: o Biome reprova, por pasta, o import que a tabela acima proíbe, e o CI roda o lint. Não há teste de arquitetura, porque o enunciado pede somente testes de integração.

### Configuração

- `MOVIES_CSV_PATH`: caminho do arquivo CSV. Sem ela, vale o arquivo oficial que acompanha o repositório, localizado a partir da raiz do projeto e não do diretório de onde o comando foi chamado. Um caminho relativo informado na variável é resolvido a partir do diretório atual.
- `PORT`: porta HTTP, padrão 3000.

### Leitura do arquivo

- Separador `;`, codificação UTF-8 (marca BOM tolerada), campos entre aspas aceitos.
- Quebras de linha: LF, CRLF e a mistura das duas no mesmo arquivo. As duas são declaradas de forma explícita na opção `record_delimiter` do `csv-parse`, em vez de deixar a biblioteca detectar. A detecção automática adota a primeira quebra que encontra no arquivo e lê errado as demais: num arquivo misto, deixa um CR grudado no último campo ou junta duas linhas em um registro só. Um CR sozinho não é quebra de linha.
- Os registros são lidos como listas de campos, e o leitor de CSV associa cada campo à coluna pelo cabeçalho. O modo em que a biblioteca devolve objetos por nome de coluna não serve, porque ele descarta os campos que passam do fim do cabeçalho e a regra dos campos extras precisa vê-los.
- A primeira linha é o cabeçalho. As colunas são localizadas pelo nome, sem depender da ordem; a comparação dos nomes ignora maiúsculas e espaços nas pontas.
- Colunas obrigatórias: `year`, `title` e `producers`. `studios` e `winner` são opcionais.
- Cabeçalho sem a coluna `winner` não impede a aplicação de subir, mas a **Importação** registra um aviso no log, uma vez, dizendo que a coluna não foi encontrada e que nenhum **Filme** será **Vencedor**. Sem ela todas as listas de intervalos vêm vazias, e o aviso é o que diferencia um arquivo sem **Vencedores** de um cabeçalho com o nome da coluna errado.
- Uma coluna do cabeçalho com nome vazio não é uma coluna: é o que acontece quando o cabeçalho termina com um ponto e vírgula sobrando. Os campos que caem nela são campos extras (regra abaixo).
- Falha de arquivo, que impede a aplicação de subir (ADR-0001): arquivo inexistente, ilegível, vazio ou com cabeçalho sem alguma coluna obrigatória.
- Arquivo só com cabeçalho é válido: a aplicação sobe com zero **Filmes**.
- Linhas em branco são ignoradas e não viram **Linha rejeitada**, estejam no meio ou no fim do arquivo. É linha em branco a vazia e a que só tem espaços. Uma linha só com separadores (`;;;;`) não é linha em branco: passa pelas regras por linha e é rejeitada.
- O arquivo é lido inteiro de uma vez. Os arquivos deste domínio têm poucas centenas de linhas e a resolução de repetidos precisa de todas elas.

### Regras por linha

Todos os campos têm os espaços das pontas removidos antes de qualquer verificação.

- **Ano**: só dígitos, valor maior que zero e no máximo `Number.MAX_SAFE_INTEGER` (9007199254740991), verificado com `Number.isSafeInteger`. Acima desse limite o número deixa de guardar o valor exato escrito no arquivo, e o `node:sqlite` lança erro ao ler o inteiro de volta, o que fazia `GET /movies` responder 500 (ADR-0001).
- **Título**: não vazio. É comparado de forma exata, sem alterar maiúsculas nem espaços internos.
- **Produtores**: o campo é separado por vírgula e pela palavra `and` (ADR-0003).
  - O `and` separa sem diferenciar maiúsculas: `and`, `And` e `AND` valem igual.
  - Só separa como palavra inteira: precisa ter, de cada lado, um espaço em branco, uma vírgula ou a ponta do campo. A vírgula conta mesmo sem espaço depois dela.
  - "A and B", "A AND B", "A, and B" e "A,and B" viram A e B.
  - "Wes Anderson" e "Andy Sand" não são separados, porque o `and` está dentro de uma palavra. "Rock-and-Roll" também não, porque hífen não delimita.
  - Cada pedaço tem os espaços das pontas removidos e os espaços repetidos reduzidos a um; pedaços vazios são descartados (é o que resolve ", and " e ",and "). Não há lista de exceções.
  - Um nome repetido no mesmo campo conta uma vez, na primeira posição em que aparece. Depois disso precisa sobrar ao menos um **Produtor**.
- **Estúdios**: separados só por vírgula, com espaços das pontas removidos e pedaços vazios descartados. Campo vazio ou coluna ausente resulta em lista vazia.
- **Vencedor**: `yes`, sem diferenciar maiúsculas e ignorando espaços em volta, marca **Vencedor** (ADR-0001). Qualquer outro valor, campo vazio ou coluna ausente significa não **Vencedor**.

Uma linha vira **Linha rejeitada** pelo primeiro motivo que se aplicar, nesta ordem:

| Motivo (`reason`) | Quando |
| --- | --- |
| `malformed_row` | o leitor de CSV não consegue interpretar o registro |
| `column_mismatch` | a linha não tem campos suficientes para alcançar todas as colunas obrigatórias, ou tem algum campo extra com conteúdo |
| `invalid_year` | o ano não é um inteiro positivo, ou passa de `Number.MAX_SAFE_INTEGER` |
| `empty_title` | o título está vazio |
| `no_producers` | não sobra nenhum **Produtor** após a separação |
| `duplicate_movie` | a linha repete um **Filme** e foi preterida (regra abaixo) |

`malformed_row` cobre o registro que o `csv-parse` não consegue interpretar mesmo com a tolerância a aspas ligada. O caso conhecido é a aspa aberta no início de um campo e nunca fechada: a biblioteca consome dali até o fim do arquivo como um registro só. A **Importação** registra uma única **Linha rejeitada** na linha em que a aspa abre, com todo o texto restante do arquivo como conteúdo, e mantém os **Filmes** lidos antes dela. As linhas depois da aspa não são importadas. Isso é feito com as opções `skip_records_with_error` e `on_skip` do `csv-parse`, que entregam o trecho consumido em vez de derrubar a leitura; o número da linha e o conteúdo são obtidos do texto original, da mesma forma que os das demais **Linhas rejeitadas**.

Uma linha com menos campos do que o cabeçalho é aceita quando só faltam colunas opcionais no fim (por exemplo, sem o campo `winner`).

Campo extra é todo campo que não corresponde a uma coluna com nome no cabeçalho: os que passam do fim do cabeçalho e os que caem em uma coluna de nome vazio. Campos extras vazios (ou só com espaços) são ignorados, e a linha é importada normalmente; é o caso do ponto e vírgula sobrando no fim da linha. Basta um campo extra com conteúdo para a linha ser rejeitada com `column_mismatch`, porque nesse caso os campos podem estar deslocados e um **Estúdio** seria lido como **Produtor** (ADR-0001).

### Filmes repetidos (ADR-0002)

- Duas linhas são o mesmo **Filme** só quando são iguais em tudo exceto no `winner`: mesmo ano, mesmo título exato, mesmos **Estúdios** e mesmos **Produtores**. Só uma linha por **Filme** é importada.
- Linhas com o mesmo ano e título, mas **Estúdios** ou **Produtores** diferentes, são **Filmes** diferentes: todas são importadas e nenhuma vira **Linha rejeitada**.
- Só linhas que passaram nas regras acima participam da comparação, e ela é feita depois dessas regras: com o ano já lido como número e com os **Estúdios** e os **Produtores** já separados, na ordem do crédito. Diferenças que as regras por linha apagam (espaços nas pontas e repetidos, "A and B" e "A, B") não separam duas linhas; a ordem dos nomes separa.
- Entre as linhas do mesmo **Filme**, vale a primeira que marca **Vencedor**; se nenhuma marcar, vale a primeira do arquivo.
- As preteridas viram **Linhas rejeitadas** com o motivo `duplicate_movie`. A preterida pode vir antes da escolhida no arquivo.

### Linhas rejeitadas (ADR-0001)

- Cada **Linha rejeitada** guarda o número da linha no arquivo, o conteúdo original e o motivo.
- O número é o da linha física, contando o cabeçalho como linha 1 e contando as linhas em branco. Para um registro que ocupa várias linhas (campo entre aspas com quebra de linha), vale a linha em que ele começa.
- O conteúdo original é o texto do registro como está no arquivo, sem a quebra de linha final e sem nada das linhas em branco que vêm antes dele. Quebras de linha dentro de um campo entre aspas fazem parte do conteúdo e são mantidas.
- O `csv-parse` não entrega esses dois valores prontos. O leitor de CSV guarda o texto original do arquivo e obtém os dois a partir dele, para todas as linhas lidas e não só para as que ele mesmo rejeita, porque o domínio precisa deles para montar as **Linhas rejeitadas** pelas regras de negócio:
  - **Conteúdo**: o texto bruto do registro (`raw`) pode começar com restos das quebras das linhas em branco anteriores e terminar com a quebra do próprio registro, inteira ou só o CR. O conteúdo é esse texto sem os CR e LF do início e do fim.
  - **Número da linha**: o conteúdo é localizado no texto original, e o número é 1 + a quantidade de LF que existem antes do início do registro.
  - **Localização em sequência**: a busca de cada registro começa onde terminou o anterior, na ordem do arquivo. Entram na sequência todos os registros que a biblioteca entrega: os que viram **Filme**, os que serão rejeitados, as linhas só com espaços e os registros que ela pula por erro. É a sequência que dá o número certo quando o arquivo tem linhas idênticas, como as de um **Filme** repetido.
- O contador de linhas da biblioteca (`info.lines`, e o equivalente no erro de um registro pulado) não é usado para o número da linha. Ele erra em dois casos conferidos: com CRLF dentro de um campo entre aspas conta duas linhas por quebra, e o erro passa para todos os registros seguintes; e depois de uma aspa nunca fechada ele inclui as linhas em branco do fim do arquivo.
- O mesmo vale para o registro que a biblioteca não consegue interpretar e entrega pelo aviso de registro pulado.
- Cada uma é escrita no log em nível de aviso, com linha e motivo. Ao fim da **Importação**, o log traz um resumo com a quantidade de **Filmes** importados e de **Linhas rejeitadas**.

### Esquema do banco

Banco SQLite em memória, criado a cada inicialização.

- **Filmes**: identificador, ano, título, **Estúdios** (a lista serializada na própria linha) e a marca de **Vencedor**. Ano + título não é único: dois **Filmes** podem ter o mesmo ano e título com créditos diferentes (ADR-0002).
- **Produtores**: identificador e nome, com nome único.
- **Ligação Filme–Produtor**: um registro por crédito, com a posição do **Produtor** no crédito do **Filme**.
- **Linhas rejeitadas**: número da linha, conteúdo original e motivo.

A gravação da **Importação** acontece em uma única transação, com instruções preparadas. A consulta de **Vitórias** conta com índice que atenda à busca por **Vencedor**.

### Cálculo dos Intervalos de prêmios

- O repositório devolve as **Vitórias**: um registro por **Produtor** creditado em cada **Vencedor**, com o ano, ordenadas por **Produtor** e ano.
- A função de cálculo percorre a lista uma vez, forma um **Intervalo de prêmios** para cada par de **Vitórias consecutivas** do mesmo **Produtor** e devolve em `min` todos os que têm o menor valor e em `max` todos os que têm o maior.
- Duas **Vitórias** no mesmo ano geram intervalo 0. Três **Vitórias** no mesmo ano geram dois intervalos 0, que aparecem como dois itens iguais.
- Havendo um só intervalo, ele aparece em `min` e em `max`. Não havendo nenhum, as duas listas vêm vazias.
- Os itens de cada lista são ordenados por `previousWin`, depois por `producer`, depois por `followingWin`. A comparação de nomes é a ordem binária da string, sem regra de idioma, para que o resultado não dependa da máquina.
- O cálculo é feito a cada requisição. Os dados não mudam depois da **Importação**, mas o custo é linear na quantidade de **Vitórias** e não justifica um cache.

### Contrato da API

Os três recursos respondem só a GET (e a HEAD, que o Fastify oferece junto), com `application/json`.

**`GET /producers/award-intervals`** responde 200:

```json
{
  "min": [
    { "producer": "Joel Silver", "interval": 1, "previousWin": 1990, "followingWin": 1991 }
  ],
  "max": [
    { "producer": "Matthew Vaughn", "interval": 13, "previousWin": 2002, "followingWin": 2015 }
  ]
}
```

**`GET /movies`** responde 200 com a lista completa, sem paginação, ordenada por ano, depois por título e, entre **Filmes** de mesmo ano e título, pela ordem do arquivo:

```json
[
  {
    "year": 1980,
    "title": "Can't Stop the Music",
    "studios": ["Associated Film Distribution"],
    "producers": ["Allan Carr"],
    "winner": true
  }
]
```

- `year`: inteiro positivo. Devolve só os **Filmes** daquele ano.
- `winner`: `true` ou `false`. Devolve só **Vencedores** ou só não **Vencedores**.
- Os dois filtros podem ser combinados. Filtro com valor inválido responde 400. Parâmetros desconhecidos são ignorados.
- `producers` segue a ordem do crédito no arquivo.

**`GET /rejected-rows`** responde 200 com a lista ordenada por número de linha:

```json
[
  { "line": 12, "reason": "invalid_year", "content": "19x0;Some Title;Some Studio;Some Producer;yes" }
]
```

**Erros**: 400 para filtro inválido, 404 para rota inexistente e 405, com o cabeçalho `Allow: GET, HEAD`, para verbo não suportado em uma rota existente. O Fastify responde 404 nesse último caso por padrão, então o 405 precisa ser tratado de forma explícita.

Todos os erros têm o mesmo corpo, com exatamente três propriedades: `statusCode`, `error` e `message`.

```json
{ "statusCode": 400, "error": "Bad Request", "message": "..." }
```

- `statusCode` repete o status HTTP, `error` é o nome padrão desse status e `message` explica o problema.
- O formato não é o que o Fastify devolve por conta própria: nos erros de validação ele acrescenta a propriedade `code` (`FST_ERR_VALIDATION`). Por isso a aplicação registra um tratador de erros próprio, e um tratador de rota não encontrada, que montam o corpo com as três propriedades e nenhuma outra.
- A URL malformada (por exemplo `/%` ou `/movies%zz`) responde 400 com o mesmo corpo. O Fastify levanta esse erro antes do roteamento e não o entrega ao tratador de erros: ele responde por conta própria, com a propriedade `code` (`FST_ERR_BAD_URL`). Por isso o mesmo tratador é passado também na opção `frameworkErrors`, ao criar a aplicação.
- Um erro inesperado responde 500 com o mesmo corpo e uma mensagem genérica. O detalhe do erro vai para o log e não para a resposta; o tratador padrão do Fastify devolveria a mensagem interna.

**OpenAPI**: o documento é gerado a partir dos esquemas das rotas e servido em `/openapi.json`, com uma página navegável em `/docs`.

### Entrega

- README em português: pré-requisitos, como instalar, como rodar, como trocar o arquivo CSV e a porta, como rodar os testes de integração, os três recursos com exemplos, as limitações conhecidas e os links para o glossário, os ADRs, esta spec e o registro de IA.
- Scripts no manifesto do pacote para iniciar, testar, checar tipos e rodar o lint.
- CI no GitHub Actions rodando lint, checagem de tipos e testes em Node 24, a cada envio e a cada pull request. O lint inclui a regra de dependência entre camadas, de modo que um import proibido reprova o CI.
- Registro de IA em `docs/interacoes-chats/`, em duas partes com responsáveis diferentes:
  - o histórico completo das conversas é exportado pelo desenvolvedor, que coloca os arquivos nessa pasta. O agente não cria, não reconstrói e não edita esses arquivos;
  - o resumo é escrito pelo agente, na mesma pasta: as decisões tomadas, as skills usadas e em qual conversa exportada cada etapa está. Ele se baseia nas conversas que já estiverem na pasta, nesta spec e nos ADRs, e diz quais conversas ainda não tinham sido exportadas quando foi escrito.
- A pasta passa a ser um repositório git, com arquivo de exclusões para dependências instaladas. A pasta `.scratch/` é versionada, porque o README aponta para esta spec.

## Testing Decisions

### O que é um bom teste aqui

O enunciado pede somente testes de integração. Um bom teste parte de um arquivo CSV, monta a aplicação e verifica o que um cliente HTTP enxerga: status, cabeçalhos e corpo. Não inspeciona tabelas, não chama a função de cálculo nem a **Importação** diretamente e não verifica o log. Assim os testes continuam válidos se a estrutura interna mudar, e cada regra desta spec fica demonstrada por um comportamento observável.

### Ponto de teste

Há um único ponto de teste, confirmado com o desenvolvedor: a fábrica da aplicação. Cada teste chama a fábrica com o caminho de um CSV, faz requisições HTTP simuladas pelo próprio Fastify (sem abrir porta) e fecha a aplicação ao terminar. Cada teste tem o seu banco em memória, de modo que os testes não compartilham estado e podem rodar em paralelo.

As falhas de arquivo são verificadas no mesmo ponto: a fábrica rejeita.

A divisão em camadas não muda o ponto de teste. Os testes importam só a fábrica, na raiz de composição, e nunca uma camada diretamente: nem as funções do domínio, nem os casos de uso, nem o repositório. A regra de dependência é verificada pelo lint, e não por teste.

O que vai só para o log também fica sem teste automatizado: o aviso de cada **Linha rejeitada**, o resumo da **Importação** e o aviso de cabeçalho sem a coluna `winner`.

O ponto de entrada (leitura de `MOVIES_CSV_PATH` e `PORT`, abertura da porta, código de saída) não tem teste automatizado. Foi uma escolha consciente para manter um só ponto de teste; por isso ele deve conter o mínimo de lógica.

### Arquivos de teste

- O arquivo oficial é usado como está no repositório.
- Cada cenário usa um CSV pequeno, escrito para demonstrar uma regra, declarado junto do teste e gravado em arquivo temporário por um utilitário de teste. O conteúdo fica visível ao lado da verificação.

### O que os testes cobrem

Com o arquivo oficial:

- `GET /producers/award-intervals` devolve exatamente `min` = Joel Silver, intervalo 1, 1990 → 1991, e `max` = Matthew Vaughn, intervalo 13, 2002 → 2015.
- `GET /movies` devolve 206 **Filmes**; com `winner=true`, 42.
- `GET /movies?year=1986&winner=true` devolve dois **Vencedores**; `GET /movies?year=2007&winner=true` devolve lista vazia.
- `GET /rejected-rows` devolve lista vazia.

Com cenários, para os **Intervalos de prêmios**:

- empate em `min` e empate em `max`;
- **Produtor** com três **Vitórias** gera dois intervalos, e não um entre a primeira e a última;
- o mesmo **Produtor** duas vezes na mesma lista;
- duas **Vitórias** no mesmo ano geram intervalo 0;
- nenhum **Produtor** com duas **Vitórias**: listas vazias com 200;
- um só intervalo aparece em `min` e em `max`;
- indicações sem prêmio não contam;
- arquivo com os anos fora de ordem;
- grafias diferentes não são unificadas (o caso DeLuca / De Luca);
- espaços nas pontas e espaços repetidos não separam a mesma grafia;
- separação por vírgula, " and " e ", and ";
- "A,and B" (vírgula sem espaço) e "A AND B" (maiúsculas) viram os **Produtores** A e B;
- "Wes Anderson" e "Andy Sand" continuam um **Produtor** cada, com o nome inteiro;
- um **Produtor** escrito "A AND B" em um **Vencedor** e "A and B" em outro gera os **Intervalos de prêmios** de A e de B;
- **Produtor** repetido no crédito do mesmo **Filme** não gera intervalo 0;
- ordem dos itens por `previousWin` e depois por `producer`.

Com cenários, para a **Importação**:

- cada motivo de rejeição produz uma **Linha rejeitada** com o número da linha, o conteúdo original e o motivo certos, e as demais linhas são importadas;
- ano acima de `Number.MAX_SAFE_INTEGER` (19801980198019801 e 9007199254740992) vira **Linha rejeitada** com `invalid_year`, o ano 9007199254740991 é aceito e `GET /movies` responde 200;
- ano `0`, `0000`, `-1980`, `1980.5`, `1e3`, `0x7BC` e `+1980` vira **Linha rejeitada** com `invalid_year`, e `GET /movies` responde 200;
- campo extra só com espaços ou tabulação não rejeita a linha;
- 150 mil **Intervalos de prêmios** de um mesmo **Produtor** são respondidos com 200: o menor e o maior valor são achados em laço, porque `Math.min(...valores)` estoura a pilha de chamadas nessa quantidade;
- repetidos (linhas iguais exceto no `winner`): a linha que marca **Vencedor** vale, venha antes ou depois; com mais de uma marcando, vale a primeira das que marcam; com nenhuma, a primeira do arquivo; a preterida aparece em `GET /rejected-rows`;
- mesmo ano e título com **Estúdios** ou **Produtores** diferentes: os dois **Filmes** são importados e `GET /rejected-rows` vem vazio;
- linhas que só diferem por espaços ou pela forma de separar os **Produtores** ("A and B" e "A, B") são o mesmo **Filme**;
- um **Vencedor** repetido no arquivo não gera intervalo 0;
- `winner` com `Yes` e com ` YES ` (espaços nas pontas) marca **Vencedor**: os **Filmes** aparecem em `GET /movies?winner=true` e as **Vitórias** entram nos intervalos; um valor diferente, como `no` ou `yess`, não marca;
- aspa nunca fechada: num arquivo com linhas boas, depois uma linha com aspa aberta no início de um campo e mais linhas em seguida, os **Filmes** anteriores aparecem em `GET /movies`, e `GET /rejected-rows` traz uma única `malformed_row` com o número da linha em que a aspa abre e, no conteúdo, o texto dessa linha até o fim do arquivo; os **Filmes** das linhas seguintes não aparecem;
- campo entre aspas contendo ponto e vírgula;
- arquivo sem a coluna `winner` (a aplicação sobe, nenhum **Filme** é **Vencedor** e os intervalos vêm vazios), linha sem o campo `winner` e **Filme** sem **Estúdio**;
- colunas em outra ordem no cabeçalho;
- arquivo com um ponto e vírgula sobrando no fim de todas as linhas, em duas variantes (com e sem a sobra também no cabeçalho): todos os **Filmes** são importados, o resultado dos intervalos é o mesmo do arquivo sem a sobra e `GET /rejected-rows` vem vazio;
- linha com um campo extra com conteúdo vira **Linha rejeitada** com `column_mismatch`, e as demais são importadas;
- o mesmo conjunto de **Filmes** gravado em quatro formas dá a mesma resposta nos três recursos, com `GET /rejected-rows` vazio: com BOM, só com CRLF, com LF e CRLF misturados, e com linhas em branco no meio e no fim (vazias e só com espaços);
- nenhum valor devolvido pela API traz CR ou LF sobrando nessas quatro formas, em especial o último campo da linha e o primeiro nome de coluna depois do BOM;
- número da linha e conteúdo original: num arquivo com CRLF e linhas em branco antes de uma linha com problema, a **Linha rejeitada** traz o número da linha física e o conteúdo sem CR, sem LF e sem restos das linhas em branco;
- um registro com problema que ocupa duas linhas (campo entre aspas com quebra de linha) traz o número da linha em que começa e mantém a quebra interna no conteúdo;
- CRLF dentro de aspas: num arquivo com CRLF, um registro com campo entre aspas que ocupa três linhas, seguido de linhas com problema, deixa cada **Linha rejeitada** posterior com o número da sua linha física; se o próprio registro de três linhas for rejeitado, o número é o da linha em que ele começa;
- linhas em branco depois de uma aspa nunca fechada: com várias linhas em branco no fim do arquivo, a `malformed_row` traz o número da linha em que a aspa abre, e o conteúdo termina no último texto do arquivo, sem as quebras finais;
- linhas idênticas: três linhas iguais do mesmo **Filme**, separadas por outras linhas e por linhas em branco, geram duas **Linhas rejeitadas** `duplicate_movie`, cada uma com o número da sua própria linha;
- arquivo só com cabeçalho: a aplicação sobe e as listas vêm vazias;
- arquivo inexistente e cabeçalho sem coluna obrigatória: a fábrica rejeita.

Para as convenções HTTP:

- filtro inválido em `/movies` (`year=abc`, `winner=talvez`) responde 400;
- rota inexistente responde 404;
- POST em cada um dos três recursos responde 405 com o cabeçalho `Allow` valendo `GET, HEAD`;
- URL malformada (`/%`, `/movies%`, `/movies/%E0%A4%A` e POST em `/movies%zz`) responde 400;
- erro inesperado responde 500 com a mensagem genérica, sem a mensagem interna. Para provocá-lo, o teste monta a aplicação pela fábrica e depois faz o `node:sqlite` falhar, substituindo `prepare` e `all` pelo simulador do `node:test`. É o único teste com simulação, e ela fica na fronteira do sistema (o banco), não em código do projeto;
- nos casos de erro (400, 404, 405 e 500) o corpo tem exatamente as propriedades `statusCode`, `error` e `message`, sem `code` nem qualquer outra, e `statusCode` é igual ao status HTTP;
- as respostas têm `Content-Type` JSON;
- `/openapi.json` descreve os três recursos.

### Referências no código

Não há testes anteriores no repositório; este é o primeiro código do projeto. Os testes escritos para esta spec passam a ser a referência para os próximos.

## Out of Scope

- Qualquer escrita pela API: criar, alterar ou excluir **Filmes**, e reimportar o arquivo com a aplicação no ar. Para trocar os dados, reinicia-se a aplicação com outro arquivo.
- Paginação, ordenação configurável e outros filtros em `GET /movies` (por **Produtor**, **Estúdio** ou título).
- Recursos próprios para **Produtores** e **Estúdios**.
- Unificação de grafias parecidas de um **Produtor** e lista de exceções para nomes que contêm "and" (ADR-0003).
- Persistência em disco, migrações de esquema e qualquer banco externo.
- Autenticação, limite de requisições, CORS e HTTPS.
- Imagem Docker e implantação em qualquer ambiente.
- Testes unitários, por exigência do enunciado, e teste automatizado do ponto de entrada.
- Cache da resposta dos **Intervalos de prêmios**.
- Segunda implementação de qualquer porta, contêiner de injeção de dependência, classes de entidade, objetos de valor, porta de log e teste de arquitetura (ADR-0005).
- Criação do repositório público no GitHub e envio do código. O `gh` não está instalado na máquina e a conta é do desenvolvedor; é um passo manual dele, depois da implementação.
- Exportação das conversas com o agente para `docs/interacoes-chats/`. É feita pelo desenvolvedor; ao agente cabe só o resumo.

## Further Notes

### Decisões confirmadas pelo desenvolvedor

O levantamento (26 perguntas, registrado em `docs/interacoes-chats/`) definiu as regras de domínio, a stack e os recursos. Na revisão desta spec o desenvolvedor confirmou ou decidiu também:

- o ponto de teste único, na fábrica da aplicação, com requisições HTTP simuladas;
- `yes` vale sem diferenciar maiúsculas e com espaços nas pontas, com teste para `Yes` e ` YES ` (ADR-0001);
- um **Produtor** repetido no crédito do mesmo **Filme** conta uma vez;
- o ano que não passa em `Number.isSafeInteger` é rejeitado com `invalid_year` (ADR-0001, decidido na revisão da etapa 4, depois que uma linha com o ano 19801980198019801 fez `GET /movies` responder 500);
- só é repetição a linha igual a outra em tudo exceto no `winner`; mesmo ano e título com créditos diferentes são **Filmes** diferentes, e entre as repetidas vale a primeira que marca **Vencedor** (ADR-0002, decidido na implementação da etapa 2);
- campos extras vazios são ignorados, com rejeição por `column_mismatch` só quando algum campo extra tem conteúdo, e com teste do arquivo com `;` sobrando em todas as linhas (ADR-0001);
- quebras de linha LF, CRLF e mistas são aceitas com `record_delimiter` explícito, com testes de BOM, CRLF, mistura e linhas em branco no meio e no fim;
- o conteúdo original das **Linhas rejeitadas** vem do `raw` do `csv-parse`, sem os CR e LF das pontas;
- o número da linha das **Linhas rejeitadas** é 1 + a quantidade de LF no texto original antes do início do registro, com cada registro localizado em sequência, a partir do fim do anterior. O `info.lines` não é usado, e há testes para CRLF dentro de aspas e para linhas em branco depois de uma aspa nunca fechada;
- o `and` separa **Produtores** sem diferenciar maiúsculas, só como palavra inteira e também logo após uma vírgula sem espaço, com testes para "A,and B", "A AND B", "Wes Anderson" e "Andy Sand" (ADR-0003);
- palavra inteira quer dizer: delimitam o `and` o espaço em branco, a vírgula e a ponta do campo, e o hífen não delimita. Um campo "and B" vira só B, e "Rock-and-Roll" fica inteiro (ADR-0003);
- a aspa nunca fechada vira uma `malformed_row` na linha em que abre, com o texto restante como conteúdo, e os **Filmes** já lidos são mantidos;
- o corpo de erro tem exatamente `statusCode`, `error` e `message`, montado por um tratador de erros próprio;
- o cabeçalho `Allow` do 405 é `GET, HEAD`;
- a **Importação** registra um aviso no log quando o cabeçalho não tem a coluna `winner`;
- Clean Architecture leve em quatro camadas, `domain`, `application`, `infrastructure` e `http`, com as dependências apontando para o domínio, adotada pela legibilidade (ADR-0005). O questionamento fechou oito pontos:
  - o motivo é legibilidade para o revisor, e não teste isolado nem troca de banco;
  - a leitura do CSV fica em `infrastructure`, as regras por linha em `domain`, e um caso de uso em `application` liga leitor, regras e repositório;
  - há duas portas, o repositório e o leitor de CSV, declaradas em `application` como tipos TypeScript;
  - a fábrica e o ponto de entrada ficam numa raiz de composição fora das quatro camadas;
  - caso de uso só onde há orquestração; as rotas de listagem chamam a porta do repositório diretamente;
  - funções e tipos simples, com injeção por parâmetro, sem classes de entidade, objetos de valor nem contêiner;
  - a regra de dependência é verificada por uma regra de lint do Biome, no CI;
  - os casos de uso não escrevem no log: devolvem o resultado, e a raiz de composição registra;
- o README traz o link para esta spec;
- o desenvolvedor exporta as conversas com o agente, e o agente escreve só o resumo.

### Decisões tomadas nesta spec, sem pergunta ao desenvolvedor

Os pontos abaixo completam lacunas que nem o levantamento nem a revisão cobriram. Qualquer um pode ser revisto sem afetar os demais.

- **Cabeçalho com coluna de nome vazio.** O teste pedido, com ponto e vírgula sobrando em todas as linhas, inclui o cabeçalho. Esta spec trata a coluna sem nome como inexistente e os campos sob ela como campos extras, para que a regra seja uma só.
- **Linha só com espaços é linha em branco.** A opção do `csv-parse` que pula linhas vazias não pula a que só tem espaços, que viraria uma **Linha rejeitada** por `column_mismatch`; esta spec a trata como linha em branco.
- **Erro inesperado responde 500 com mensagem genérica.** O desenvolvedor definiu o formato do corpo; esconder a mensagem interna do erro é acréscimo desta spec, já que o tratador próprio passa a responder também por esse caso.
- **Códigos de motivo** `invalid_year`, `empty_title`, `no_producers` e `duplicate_movie`, e a ordem em que os motivos são verificados. Os códigos `column_mismatch` e `malformed_row` foram usados pelo desenvolvedor na revisão.
- **Formato de `GET /movies`**: lista simples, sem envelope e sem identificador, ordenada por ano e título.
- **Caminhos do OpenAPI** (`/openapi.json` e `/docs`).
- **Cabeçalho do CSV** comparado sem diferenciar maiúsculas e sem depender da ordem das colunas.
- **Caminho padrão do CSV** resolvido a partir da raiz do projeto.
- **Biome** para lint e formatação: foi apresentado ao fim do levantamento e não chegou a ser respondido.

### Limitações conhecidas, que o README deve trazer

- "Sid and Marty Krofft" vira dois **Produtores**, "Sid" e "Marty Krofft" (ADR-0003).
- "Brian Robbinsand Sharla Sumpter Bridgett", erro de digitação do arquivo oficial, fica como um **Produtor** só.
- "Michael DeLuca" (2008) e "Michael De Luca" (2015) são dois **Produtores** com uma **Vitória** cada (ADR-0003).
- Dois **Vencedores** com o mesmo ano e título e créditos diferentes são dois **Filmes**: um **Produtor** creditado nos dois recebe duas **Vitórias** no mesmo ano e um **Intervalo de prêmios** 0 (ADR-0002).
- Os intervalos podem ter sido calculados sem as **Linhas rejeitadas**; quem consome a API confere em `GET /rejected-rows` (ADR-0001).
- Uma aspa aberta no início de um campo e nunca fechada leva junto todas as linhas seguintes do arquivo, que aparecem em uma única **Linha rejeitada**.
- Se houver outra aspa mais adiante no arquivo, uma aspa aberta pode juntar linhas em um único **Filme**, sem gerar **Linha rejeitada**.

### Fatos do arquivo oficial, conferidos por script

- 206 **Filmes**, de 1980 a 2019; 42 **Vencedores**; 359 **Produtores** distintos, 94 deles com ao menos uma **Vitória**.
- Nenhuma linha rejeitável, nenhum **Filme** repetido e nenhum campo entre aspas.
- Anos com dois **Vencedores**: 1986, 1990 e 2015. Ano sem **Vencedor**: 2007.
- Quatro **Intervalos de prêmios** ao todo: Joel Silver 1 (1990 → 1991), Bo Derek 6 (1984 → 1990), Buzz Feitshans 9 (1985 → 1994) e Matthew Vaughn 13 (2002 → 2015).
- Os valores de `winner` são só `yes` e vazio.

### Comportamento do `csv-parse` conferido por script

Conferido na versão 7.0.3, com `record_delimiter` declarando CRLF e LF. Se a versão instalada for outra, vale repetir a conferência; os testes de integração acima acusam qualquer diferença.

- Arquivo misto é lido certo com `record_delimiter` explícito. Com a detecção automática, um arquivo que começa com LF deixa o CR no último campo das linhas com CRLF, e um que começa com CRLF junta as linhas com LF ao registro seguinte.
- `raw` de um registro precedido por duas linhas em branco veio com restos das quebras delas no início, e `raw` de um registro terminado em CRLF veio com o CR no fim e sem o LF.
- `raw` é fiel ao texto do arquivo dentro de um campo entre aspas, inclusive nas quebras CRLF internas, o que permite localizar o registro no texto original.
- `info.lines` aponta o fim do registro, e não o início: num arquivo com LF, um registro que ocupa as linhas 6 e 7 veio com 7.
- `info.lines` erra com CRLF dentro de aspas: um registro que ocupa as linhas 3 a 5 veio com 7, e o registro seguinte, de uma linha só, na linha 6, veio com 8.
- O contador do erro de um registro pulado inclui as linhas em branco do fim: com a aspa nunca fechada na linha 4 e o arquivo terminando na linha 8 depois de três linhas em branco, veio 8.
- A localização pelo texto original deu o número certo nos dois casos em que o contador erra (3 e 6 no primeiro, 4 no segundo) e num arquivo com três linhas idênticas separadas por linhas em branco e por uma linha só com espaços.
- Os avisos de registro lido (`on_record`) e de registro pulado (`on_skip`) chegam na ordem do arquivo, o que permite manter a sequência da localização entre os dois.
- A opção que pula linhas vazias não pula a linha só com espaços: ela chega como um registro de um campo.
- Com a leitura em listas de campos e a tolerância à quantidade de colunas ligada, os campos a mais e a menos chegam como estão. No modo de objetos por nome de coluna, os campos além do cabeçalho são descartados e não dá para saber se tinham conteúdo.
- Um cabeçalho terminado em `;` gera uma coluna de nome vazio.
- Com a tolerância a aspas ligada, aspas no meio de um campo e texto depois da aspa de fechamento são lidos como texto literal; sem ela, o primeiro caso derruba a leitura do arquivo inteiro.
- Uma aspa aberta no início de um campo e nunca fechada faz a biblioteca consumir o resto do arquivo como um registro só. Com `skip_records_with_error` e `on_skip`, os registros lidos antes são mantidos e o trecho consumido é entregue de uma vez, com o número da última linha do arquivo.
- Uma aspa aberta no início de um campo, com outra aspa mais adiante no arquivo, não gera erro: a biblioteca fecha o campo na segunda aspa. Num arquivo com a aspa aberta na linha 2 e outra aspa na linha 4, as linhas 2 a 4 vieram como um registro só, com o ano da linha 2, um título que atravessa as três linhas e os demais campos da linha 4.

### Comportamento do Fastify conferido por script

Conferido na versão 5.12.10, sem tratador de erros próprio.

- Filtro inválido responde 400 com `statusCode`, `code` (`FST_ERR_VALIDATION`), `error` e `message`.
- Rota inexistente responde 404 com `message`, `error` e `statusCode`, sem `code`.
- Verbo não suportado em rota existente responde 404, e não 405.
- Um erro lançado dentro da rota responde 500 com a mensagem interna do erro em `message`.
- Uma URL malformada responde 400 com `error`, `code` (`FST_ERR_BAD_URL`), `message` e `statusCode`, e não passa pelo tratador registrado com `setErrorHandler`; só a opção `frameworkErrors` alcança esse erro.

### Comportamento do Biome conferido por script

Conferido na versão 2.6.12, num projeto de teste com as quatro pastas.

- A regra `noRestrictedImports`, com padrões de caminho, aplicada por pasta na seção de exceções da configuração, reprovou um import de `infrastructure` feito a partir de `domain` e outro feito a partir de `application`, e deixou passar os imports permitidos.
- A mesma regra, com nomes de pacote e o prefixo `node:` nos padrões, reprovou imports de `node:fs`, `fastify` e `csv-parse/sync` dentro de `domain`, e deixou `http` importar `domain`, `application` e `fastify`.

### A confirmar na implementação

- O `node:sqlite` pode emitir um aviso de recurso experimental conforme a versão do Node. O aviso não deve ser suprimido de forma global; se aparecer, o README o menciona.

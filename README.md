# API do Golden Raspberry Awards — Pior Filme

API RESTful que lê de um arquivo CSV a lista de indicados e vencedores da categoria Pior Filme do Golden Raspberry Awards e responde qual produtor teve o maior intervalo entre dois prêmios consecutivos e qual obteve dois prêmios mais rápido.

Ao iniciar, a aplicação importa o CSV para um banco SQLite em memória. Não há nada para instalar além do Node e das dependências do projeto.

## Pré-requisitos

- Node.js 24 ou superior.

O banco é o `node:sqlite`, que acompanha o Node, e o TypeScript é executado direto pelo Node, sem etapa de build.

## Como rodar

```bash
npm install
npm start
```

A aplicação sobe em `http://localhost:3000` com o arquivo oficial, [Movielist.csv](Movielist.csv). O log mostra o resumo da importação: quantos filmes foram importados e quantas linhas foram rejeitadas.

Para conferir:

```bash
curl http://localhost:3000/producers/award-intervals
```

### Outro arquivo CSV e outra porta

Duas variáveis de ambiente, as duas opcionais:

| Variável | O que faz | Padrão |
| --- | --- | --- |
| `MOVIES_CSV_PATH` | Caminho do arquivo CSV. Um caminho relativo vale a partir do diretório atual. | o arquivo oficial do repositório |
| `PORT` | Porta HTTP. | `3000` |

Linux e macOS:

```bash
MOVIES_CSV_PATH=/caminho/para/outro.csv PORT=8080 npm start
```

Windows (PowerShell):

```powershell
$env:MOVIES_CSV_PATH = "C:\caminho\para\outro.csv"; $env:PORT = "8080"; npm start
```

Para trocar os dados, reinicie a aplicação com outro arquivo. Se o arquivo não existir, estiver vazio ou não tiver no cabeçalho uma das colunas `year`, `title` e `producers`, a aplicação não sobe: escreve a causa e encerra com código de saída 1.

## Como rodar os testes

```bash
npm test
```

São todos testes de integração. Cada um monta a aplicação inteira a partir de um CSV, faz requisições HTTP e confere status, cabeçalhos e corpo. Nenhuma porta é aberta e cada teste tem o seu próprio banco em memória.

- O arquivo oficial é testado como está no repositório: o resultado dos intervalos, os 206 filmes e os 42 vencedores.
- Cada regra tem um CSV pequeno, escrito junto do teste que a demonstra, em [test/](test/).

Outras verificações, as mesmas que o CI roda a cada envio:

```bash
npm run lint       # Biome: lint, formatação e a regra de dependência entre camadas
npm run typecheck  # TypeScript, só checagem de tipos
```

## Recursos

Os três recursos respondem a `GET` (e a `HEAD`) com JSON. A documentação OpenAPI é servida pela própria aplicação: o documento em `/openapi.json` e uma página navegável em `/docs`.

### `GET /producers/award-intervals`

Os produtores com o menor e com o maior intervalo entre duas vitórias consecutivas.

```bash
curl http://localhost:3000/producers/award-intervals
```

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

Todos os empates aparecem. Quando nenhum produtor tem duas vitórias, `min` e `max` vêm vazios, com status 200. Os itens de cada lista são ordenados por `previousWin` e depois por `producer`.

### `GET /movies`

A lista de filmes, ordenada por ano e depois por título.

| Filtro | Valores | Efeito |
| --- | --- | --- |
| `year` | inteiro positivo | só os filmes daquele ano |
| `winner` | `true` ou `false` | só vencedores, ou só os que não venceram |

Os filtros podem ser combinados. Um valor inválido responde 400, e parâmetros desconhecidos são ignorados.

```bash
curl "http://localhost:3000/movies?year=1986&winner=true"
```

```json
[
  {
    "year": 1986,
    "title": "Howard the Duck",
    "studios": ["Universal Studios"],
    "producers": ["Gloria Katz"],
    "winner": true
  },
  {
    "year": 1986,
    "title": "Under the Cherry Moon",
    "studios": ["Warner Bros."],
    "producers": ["Bob Cavallo", "Joe Ruffalo", "Steve Fargnoli"],
    "winner": true
  }
]
```

### `GET /rejected-rows`

As linhas do CSV que a importação deixou de fora, com o número da linha no arquivo, o motivo e o conteúdo original. Com o arquivo oficial a lista vem vazia.

```bash
curl http://localhost:3000/rejected-rows
```

```json
[
  { "line": 12, "reason": "invalid_year", "content": "19x0;Some Title;Some Studio;Some Producer;yes" }
]
```

| Motivo (`reason`) | Quando |
| --- | --- |
| `malformed_row` | o registro não pôde ser interpretado, como uma aspa aberta e nunca fechada |
| `column_mismatch` | faltam campos para as colunas obrigatórias, ou sobra um campo com conteúdo |
| `invalid_year` | o ano não é um inteiro positivo, ou passa do maior inteiro exato do JavaScript (9007199254740991) |
| `empty_title` | o título está vazio |
| `no_producers` | não sobra nenhum produtor depois da separação |
| `duplicate_movie` | a linha repete um filme e outra foi escolhida |

Cada linha rejeitada também é escrita no log, como aviso, ao iniciar a aplicação.

### Erros

Todo erro tem o mesmo corpo, com exatamente três propriedades:

```json
{ "statusCode": 400, "error": "Bad Request", "message": "querystring/year must be integer" }
```

| Status | Quando |
| --- | --- |
| 400 | filtro inválido em `/movies`, ou URL malformada |
| 404 | rota inexistente |
| 405 | verbo não suportado em uma rota existente, com o cabeçalho `Allow: GET, HEAD` |
| 500 | erro inesperado; a mensagem é genérica e o detalhe vai só para o log |

## Regras para o que o enunciado não define

O enunciado avisa que outros arquivos serão usados, e não diz o que fazer em várias situações que eles podem trazer. Cada uma tem uma regra escrita e um teste que a demonstra.

| Situação | Regra |
| --- | --- |
| Produtor com três ou mais vitórias | um intervalo para cada par de vitórias consecutivas, e não um entre a primeira e a última |
| Empate no menor ou no maior intervalo | todos os empatados são listados; o mesmo produtor pode aparecer duas vezes |
| Mais de um vencedor no mesmo ano | cada um conta; um produtor creditado em dois deles tem um intervalo 0 |
| Ano sem vencedor, ou linhas fora de ordem | não alteram o cálculo |
| Vários produtores no mesmo campo | separados por vírgula e pela palavra `and`, em qualquer combinação de maiúsculas; cada um recebe a sua vitória |
| `and` dentro de um nome | só separa como palavra inteira: "Wes Anderson" e "Rock-and-Roll" ficam inteiros |
| O mesmo nome com grafias diferentes | são produtores diferentes; só espaços nas pontas e espaços repetidos são ignorados |
| Coluna `winner` | só `yes` marca vencedor, sem diferenciar maiúsculas e ignorando espaços em volta |
| Linha com erro | é pulada e aparece em `GET /rejected-rows`; as demais são importadas |
| Linhas iguais em tudo exceto no `winner` | são o mesmo filme: vale a primeira que marca vencedor, ou a primeira do arquivo; as outras são rejeitadas |
| Mesmo ano e título, com estúdios ou produtores diferentes | são filmes diferentes, e todos são importados |
| Ponto e vírgula sobrando no fim das linhas | é ignorado; um campo a mais com conteúdo rejeita a linha |
| Quebras de linha e codificação | LF, CRLF ou as duas misturadas, com ou sem BOM; linhas em branco são ignoradas |
| Colunas do cabeçalho | localizadas pelo nome, em qualquer ordem; `studios` e `winner` são opcionais |

O motivo de cada decisão está nos [ADRs](docs/adr/), e a regra completa, na [spec](.scratch/api-golden-raspberry/spec.md).

## Limitações conhecidas

- **"Sid and Marty Krofft" vira dois produtores**, "Sid" e "Marty Krofft". A separação por `and` não tem lista de exceções.
- **"Brian Robbinsand Sharla Sumpter Bridgett" fica como um produtor só.** É um erro de digitação do arquivo oficial, e a API não o corrige.
- **"Michael DeLuca" (2008) e "Michael De Luca" (2015) são dois produtores**, com uma vitória cada. Unificar grafias seria um palpite sobre os dados.
- **Os intervalos podem ter sido calculados sem as linhas rejeitadas.** Quem consome a API confere em `GET /rejected-rows`.
- **Dois vencedores com o mesmo ano e título e créditos diferentes são dois filmes.** Um produtor creditado nos dois recebe duas vitórias no mesmo ano e um intervalo 0. A ordem dos nomes no crédito também distingue: "A, B" e "B, A" são filmes diferentes.
- **Uma aspa aberta no início de um campo e nunca fechada leva junto todas as linhas seguintes**, que aparecem em uma única linha rejeitada. Os filmes lidos antes dela são mantidos.
- **Se houver outra aspa mais adiante no arquivo, a aspa aberta pode juntar linhas em um único filme**, sem gerar linha rejeitada.
- **O filtro `year` aceita o que o Fastify consegue converter em inteiro**: `1986.0` e `1e3` valem como 1986 e 1000.
- **A aplicação escuta só em `localhost`.** Para expô-la em outra interface seria preciso alterar o ponto de entrada.

O `node:sqlite` não emitiu aviso de recurso experimental no Node 24.21, usado no desenvolvimento. Se uma versão anterior da linha 24 emitir, o aviso não afeta o funcionamento.

## Organização do código

Quatro camadas, com as dependências apontando para o domínio ([ADR-0005](docs/adr/0005-clean-architecture-leve-pela-legibilidade.md)):

| Pasta | O que tem |
| --- | --- |
| [src/domain/](src/domain/) | tipos e funções puras: regras por linha, filmes repetidos e cálculo dos intervalos |
| [src/application/](src/application/) | as duas portas (repositório e leitor de CSV) e os dois casos de uso |
| [src/infrastructure/](src/infrastructure/) | o repositório em SQLite, único lugar com SQL, e o leitor, único lugar com `csv-parse` |
| [src/http/](src/http/) | rotas do Fastify, esquemas, tratadores de erro e OpenAPI |
| [src/app.ts](src/app.ts) e [src/server.ts](src/server.ts) | a fábrica da aplicação e o ponto de entrada |

Um import que quebre a regra de dependência entre as camadas reprova o lint, e o lint roda no CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)).

## Documentação do projeto

- [GLOSSARY.md](GLOSSARY.md): os termos do domínio e os identificadores usados no código.
- [docs/adr/](docs/adr/): as decisões e os motivos.
- [.scratch/api-golden-raspberry/spec.md](.scratch/api-golden-raspberry/spec.md): a especificação completa.
- [docs/interacoes-chats/](docs/interacoes-chats/): o histórico das conversas com o agente de IA e o [resumo](docs/interacoes-chats/RESUMO.md) delas.

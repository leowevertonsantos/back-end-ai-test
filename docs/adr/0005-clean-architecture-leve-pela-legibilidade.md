# Clean Architecture leve em quatro camadas, adotada pela legibilidade

O projeto é pequeno: três recursos de leitura, uma importação e um cálculo. Decidimos mesmo assim organizá-lo em quatro camadas, `domain`, `application`, `infrastructure` e `http`, com as dependências apontando para o domínio. O motivo é legibilidade: quem revisa reconhece o mapa de imediato e lê as regras de negócio sem Fastify, SQL nem `csv-parse` por perto.

Os dois ganhos habituais dessa arquitetura não são motivo aqui. O enunciado só permite testes de integração, então o domínio não é testado isolado; e o banco é SQLite em memória por exigência, então nenhuma porta terá uma segunda implementação. Por isso "leve" tem um critério: só entra o que ajuda a leitura.

- `domain` tem tipos simples e funções puras: as regras por linha, a resolução de filmes repetidos e o cálculo dos intervalos de prêmios. Não importa outra camada, biblioteca nem módulo do Node.
- `application` declara duas portas como tipos TypeScript, o repositório e o leitor de linhas do CSV, e tem dois casos de uso: importar filmes e obter os intervalos de prêmios. Importa só `domain`.
- `infrastructure` implementa as portas: o repositório em SQLite e o leitor com `csv-parse`. `http` tem as rotas do Fastify. As duas importam `application` e `domain`, e não se importam entre si.
- A raiz de composição fica fora das quatro camadas. É a fábrica da aplicação e o ponto de entrada, e é o único código que importa todas as outras.

Caso de uso existe só onde há orquestração. As rotas de listagem de filmes e de linhas rejeitadas chamam a porta do repositório diretamente; um caso de uso ali seria uma função de uma linha.

Não há classes de entidade, objetos de valor, contêiner de injeção de dependência nem conversores entre formatos iguais: os casos de uso são funções que recebem as portas por parâmetro. Os casos de uso também não escrevem no log; devolvem o resultado, e a raiz de composição registra.

A regra de dependência é verificada pelo lint do Biome, que roda no CI, e não por convenção.

## Opções consideradas

- **Manter os módulos sem camadas**: as regras já ficariam em funções puras e o SQL em um módulo só, com menos pastas. Descartada porque o revisor teria de descobrir a organização em vez de reconhecê-la.
- **Portas como pontos de troca**: interfaces mais completas, pensadas para outro banco ou outra fonte de dados. Descartada por preparar um cenário que o enunciado exclui.
- **Portas declaradas no domínio**: o domínio passaria a ter interfaces de persistência ao lado das regras.
- **Um caso de uso por recurso**: todas as rotas seguiriam o mesmo caminho, ao custo de duas funções que só repassam a chamada.
- **Importação inteira em `infrastructure`**: as regras dos ADR-0001, 0002 e 0003 ficariam ao lado do `csv-parse`.
- **Porta de log**: uma terceira interface com uma única implementação.
- **Teste de arquitetura**: verificaria o mesmo que o lint, mas não é teste de integração.

## Consequências

Cada porta tem uma implementação só, e isso é esperado: elas existem para manter a direção das dependências, não para permitir troca.

Os motivos de rejeição de uma linha nascem em dois lugares. O leitor, em `infrastructure`, rejeita o que é problema de formato do arquivo (registro ilegível e quantidade de campos); o domínio rejeita o que é regra de negócio (ano, título, produtores e filme repetido).

Um recurso novo que só consulta o repositório não ganha caso de uso; um que combine consulta e regra ganha.

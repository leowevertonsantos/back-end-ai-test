# Resumo das interações com o agente de IA

Este resumo foi escrito pelo agente, ao fim da implementação. O histórico completo das conversas é exportado pelo desenvolvedor para esta pasta; o agente não cria nem edita esses arquivos.

O projeto foi feito com o Claude Code, em três conversas. O desenvolvedor conduziu cada uma, respondeu às perguntas de decisão e revisou o resultado antes de seguir.

## Conversas

| Conversa | Arquivo | O que foi feito |
| --- | --- | --- |
| 1. Levantamento de requisitos | [01-levantamento-requisitos.txt](01-levantamento-requisitos.txt) | configuração das skills, levantamento de requisitos a partir do enunciado e do CSV, questionamento das lacunas, glossário e ADRs 0001 a 0004 |
| 2. Especificação e arquitetura | [02-especificacao-arquitetura.txt](02-especificacao-arquitetura.txt) | redação da spec, sete rodadas de correção pedidas pelo desenvolvedor, questionamento da arquitetura e ADR-0005 |
| 3. Implementação | [03-implementacao-specs.txt](03-implementacao-specs.txt) | as cinco etapas de implementação, com testes primeiro, e as correções da revisão |

A conversa 3 foi exportada depois que este resumo foi escrito. O que ele diz sobre ela vem da própria conversa, da spec, dos ADRs e do histórico do git, e não da leitura do arquivo exportado.

## Skills usadas

| Skill | Conversa | Para quê |
| --- | --- | --- |
| `/setup-matt-pocock-skills` | 1 | definir onde ficam as specs (`.scratch/`), os rótulos de triagem e os documentos de domínio; gerou o `CLAUDE.md` e `docs/agents/` |
| `/grill-with-docs` (carrega `grilling` e `domain-modeling`) | 1 e 2 | questionar o desenvolvedor sobre as lacunas e registrar cada resposta no glossário e nos ADRs na hora |
| `/to-spec` | 2 | transformar o levantamento e os ADRs na spec |
| `/tdd` | 3 | implementar em ciclos de teste que falha e código que o faz passar, sempre pela fábrica da aplicação |
| `domain-modeling` | 3 | atualizar o glossário e o ADR-0002 quando a regra de filmes repetidos mudou |

## Conversa 1: levantamento de requisitos

O agente leu o enunciado em PDF e perfilou o CSV com um script. Separou o que o enunciado pede do que ele deixa em aberto, e o desenvolvedor pediu para ser questionado sobre as lacunas. Foram 26 perguntas, e as respostas definiram:

- **Linha com erro é pulada e registrada**, em vez de derrubar a aplicação ([ADR-0001](../adr/0001-linha-invalida-e-pulada-e-registrada.md)).
- **Entre linhas repetidas de um filme vale a que marca vencedor** ([ADR-0002](../adr/0002-entre-filmes-duplicados-vale-a-linha-vencedora.md)).
- **Produtor é identificado pela grafia exata**, e o campo é separado por vírgula e por "and" ([ADR-0003](../adr/0003-produtor-identificado-pela-grafia-exata.md)).
- **SQLite pelo módulo embutido do Node, com SQL direto e sem ORM** ([ADR-0004](../adr/0004-node-sqlite-com-sql-direto-sem-orm.md)).
- **Os três recursos** (`/producers/award-intervals`, `/movies` e `/rejected-rows`), a stack (Node 24, TypeScript sem build, Fastify) e os extras (CI e OpenAPI).

O [glossário](../../GLOSSARY.md) nasceu nessa conversa, com os termos em português e os identificadores em inglês.

## Conversa 2: especificação e arquitetura

O agente escreveu a [spec](../../.scratch/api-golden-raspberry/spec.md) e confirmou com o desenvolvedor o ponto de teste único: a fábrica da aplicação. O desenvolvedor então revisou a spec em sete rodadas e corrigiu ou decidiu:

- **`winner`**: `yes` vale sem diferenciar maiúsculas e com espaços em volta.
- **Campos a mais**: os vazios são ignorados; só um campo extra com conteúdo rejeita a linha.
- **Quebras de linha**: LF, CRLF e as duas misturadas, com `record_delimiter` explícito no `csv-parse`.
- **Número da linha e conteúdo original**: obtidos do texto do arquivo, e não do contador da biblioteca, que erra com CRLF dentro de aspas.
- **Corpo de erro**: exatamente `statusCode`, `error` e `message`, com tratador próprio.
- **Aspa nunca fechada**: uma única linha rejeitada, mantendo os filmes já lidos.
- **Separação por "and"**: só como palavra inteira, também logo após uma vírgula sem espaço.

Várias dessas correções vieram de comportamentos que o agente conferiu por script nas versões reais do `csv-parse`, do Fastify e do Biome; os resultados estão na seção "Further Notes" da spec.

Ao fim, o desenvolvedor propôs organizar o código em quatro camadas e pediu que a escolha fosse questionada. O questionamento fechou oito pontos e resultou no [ADR-0005](../adr/0005-clean-architecture-leve-pela-legibilidade.md): Clean Architecture leve, adotada pela legibilidade, com a regra de dependência verificada pelo lint.

## Conversa 3: implementação

O desenvolvedor pediu a implementação em cinco etapas, parando ao fim de cada uma para revisão, com lint, checagem de tipos e testes rodados em cada parada.

| Etapa | Commit | O que entrou |
| --- | --- | --- |
| 1 | `feat: 01 criacao da estrutura, Biome e CI` | manifesto, TypeScript sem build, Biome com a regra de camadas, CI e a fábrica mínima |
| 2 | `feat: 02 Importação do CSV e GET /rejected-rows` | leitor de CSV, regras por linha, filmes repetidos e as linhas rejeitadas |
| 3 | `feat: 03 criacao do endpoint para retornar as vitorias com base nos intervalos` | tabelas de filmes e produtores, consulta das vitórias e o cálculo dos intervalos |
| 4 | `feat: 04 GET /movies, erros padronizados e OpenAPI` | listagem com filtros, erros 400, 404, 405 e 500, e a documentação |
| Correções | `fix: correções da revisão da etapa 4` | os defeitos apontados pelo desenvolvedor na revisão |
| 5 | `docs: 05 README e resumo do registro de IA` | README e este resumo |

Os commits das etapas 1 a 3 foram feitos pelo desenvolvedor depois de revisar. Os da etapa 4 e das correções foram feitos pelo agente, a pedido dele.

### Decisões tomadas na implementação

- **O que é um filme repetido.** A spec dizia "vale a primeira do arquivo" quando mais de uma linha marca vencedor, o que tinha duas leituras. O agente perguntou, e o desenvolvedor decidiu duas coisas: vale a primeira entre as que marcam vencedor, e só é repetição a linha igual em tudo exceto no `winner`. Mesmo ano e título com créditos diferentes passaram a ser filmes diferentes. O glossário, o ADR-0002 e a spec foram atualizados.
- **Regra de camadas por lista de permissão.** Em `domain` e `application` o lint reprova todo import que não esteja na lista do que é permitido, em vez de listar o que é proibido.
- **A aplicação escuta só em `localhost`.** A spec não definia o host.
- **Erro inesperado testado pela fábrica.** O teste monta a aplicação e depois faz o `node:sqlite` falhar. É o único teste com simulação, e ela fica na fronteira com o banco.

### Defeitos encontrados na revisão do desenvolvedor

- **Ano acima do inteiro seguro.** Uma linha com o ano 19801980198019801 fazia `GET /movies` responder 500. O ano que não passa em `Number.isSafeInteger` agora é rejeitado com `invalid_year`, e a regra foi registrada no ADR-0001 e na spec.
- **Pilha estourada com muitos intervalos.** `Math.min` e `Math.max` com spread falhavam com cerca de 130 mil intervalos. O menor e o maior valor passaram a ser achados em laço.
- **URL malformada.** O teste pedido pelo desenvolvedor mostrou que o Fastify respondia esse erro fora do tratador da aplicação, com a propriedade `code`. O tratador passou a ser usado também em `frameworkErrors`.

O agente tinha considerado o limite do inteiro seguro na etapa 2 e o deixou de fora por não estar na spec, sem levantar a questão. Foi a revisão do desenvolvedor que o trouxe de volta.

### Como os testes foram verificados

Todos os testes são de integração e usam só a fábrica da aplicação. Parte deles passou na primeira execução, porque o código que atendiam já existia. Para esses, o agente quebrou o código de propósito, uma regra por vez, e conferiu que algum teste falhava. Duas vezes a conferência achou um teste fraco, que foi reforçado:

- o teste de LF e CRLF misturados não percebia a falta do `record_delimiter` explícito;
- o teste do ano não cobria a exigência de "só dígitos" (`1e3`, `0x7BC` e `+1980`).

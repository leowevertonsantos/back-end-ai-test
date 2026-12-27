# SQLite pelo módulo embutido do Node, com SQL direto e sem ORM

O enunciado pede banco em memória com SGBD embarcado e nenhuma instalação externa. Decidimos usar o módulo `node:sqlite`, que acompanha o Node, com SQL escrito à mão e concentrado em um único módulo de repositório. Assim não há addon nativo para compilar na máquina do avaliador nem geração de código para um modelo de poucas tabelas.

O banco apenas lista as vitórias ordenadas; o pareamento das vitórias consecutivas e a escolha de mínimo e máximo ficam em uma função pura em TypeScript, para que as regras de negócio sejam lidas em um lugar só.

## Opções consideradas

- **better-sqlite3**: consolidado e compatível com versões antigas do Node, mas é um addon nativo.
- **ORM (Drizzle ou Prisma)**: consultas tipadas, com dependências e geração de código desproporcionais ao modelo.
- **Cálculo inteiro em SQL com funções de janela**: menos dados trafegando, mas as regras ficariam dentro de uma string SQL.

## Consequências

O projeto exige Node 24 ou superior, tanto pelo `node:sqlite` quanto pela execução direta de TypeScript sem etapa de build.

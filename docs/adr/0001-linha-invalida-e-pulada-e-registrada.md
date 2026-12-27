# Linha inválida do CSV é pulada e registrada

O enunciado não diz se uma linha com erro deve interromper a importação. Decidimos que a importação pula a linha, continua com as demais e guarda uma linha rejeitada (número da linha, conteúdo original e motivo) no log e no banco, legível em `GET /rejected-rows`. Preferimos manter a aplicação no ar com os dados válidos a recusar um arquivo inteiro por causa de uma linha.

Uma linha é inválida quando o ano não é um inteiro positivo, o título está vazio, não sobra nenhum produtor após a separação ou faltam colunas. Estúdio vazio é aceito, e qualquer `winner` diferente de `yes` é lido como não vencedor.

Falha no arquivo inteiro é outro caso: arquivo ausente, ilegível ou sem uma coluna obrigatória no cabeçalho impede a aplicação de iniciar, porque não há linha a pular.

## Opções consideradas

- **Falhar na inicialização em qualquer linha inválida**: nunca responde com base incompleta, mas um único erro de digitação derruba a API. Descartada por ora.

## Consequências

O resultado dos intervalos pode ter sido calculado sem as linhas rejeitadas; quem consome a API precisa consultar `GET /rejected-rows` para saber. Esta decisão pode ser revista.

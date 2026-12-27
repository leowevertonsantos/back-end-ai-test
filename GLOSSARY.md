# Golden Raspberry Awards — Pior Filme

Lista de indicados e vencedores da categoria Pior Filme do Golden Raspberry Awards, lida de um arquivo CSV, e os intervalos entre as vitórias de cada produtor.

Cada termo traz entre parênteses o identificador em inglês usado no código e na API.

## Linguagem

### Premiação

**Filme** (`Movie`):
Uma obra indicada à categoria Pior Filme em um ano, identificada pelo ano, pelo título e pelos **Estúdios** e **Produtores** creditados. Mesmo ano e título com créditos diferentes são **Filmes** diferentes; todo **Filme** deste contexto é um indicado.
_Evitar_: Indicado, título, registro

**Vencedor** (`winner`):
Um **Filme** marcado como ganhador da categoria no seu ano. Um ano pode ter mais de um **Vencedor**, ou nenhum.
_Evitar_: Premiado, ganhador

**Produtor** (`Producer`):
Uma pessoa creditada na produção de um **Filme**, identificada pela grafia exata do nome. Grafias diferentes são **Produtores** diferentes.
_Evitar_: Produtora, realizador

**Estúdio** (`Studio`):
Uma empresa creditada como estúdio de um **Filme**.
_Evitar_: Produtora, distribuidora

**Vitória** (`Win`):
O crédito de um **Produtor** em um **Vencedor**, situado no ano desse **Filme**. Dois **Vencedores** do mesmo **Produtor** no mesmo ano são duas **Vitórias**. O enunciado chama isto de "prêmio".
_Evitar_: Premiação, troféu

**Vitórias consecutivas**:
Duas **Vitórias** do mesmo **Produtor** sem nenhuma outra **Vitória** dele entre elas, em ordem de ano.

**Intervalo de prêmios** (`Award interval`):
A diferença em anos entre duas **Vitórias consecutivas** de um **Produtor**, da vitória anterior (`previousWin`) à seguinte (`followingWin`). Vale 0 quando as duas ocorrem no mesmo ano.
_Evitar_: Gap, distância

### Importação

**Importação** (`Import`):
A leitura do arquivo CSV que povoa a lista de **Filmes**.
_Evitar_: Carga, seed

**Linha rejeitada** (`Rejected row`):
Uma linha do arquivo CSV que a **Importação** não transformou em **Filme**, guardada com o número da linha, o conteúdo original e o motivo.
_Evitar_: Erro de importação, linha inválida

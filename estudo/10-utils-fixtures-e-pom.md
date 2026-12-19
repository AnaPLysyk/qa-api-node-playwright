# Quando usar Utils, Fixtures e POM

| Peça | Quando | Exemplo daqui |
| --- | --- | --- |
| **Cliente da API** | toda chamada HTTP reutilizável | `agendamentos.client.ts` |
| **Utils** | função pura usada por vários lugares | `criarPedidoUnico()` em `tests/utils/dados.ts` |
| **Fixture** | preparar e **isolar** o que cada cenário usa | `tests/fixtures/contexto.ts` |
| **POM** | só se houver **tela**; guarda os seletores | não existe aqui, e isso é intencional |

Isolamento na prática: `criarPedidoUnico()` gera um profissional com nome aleatório, e a fixture entrega um pedido novo por cenário. Por isso dois cenários nunca disputam o mesmo horário, mesmo em paralelo contra o mesmo servidor. Rodei cada cenário 8 vezes em paralelo (`--repeat-each=8`) como prova.

A fixture também anexa ao relatório, depois de cada cenário, o arquivo `evidencia-http.json` com o que foi enviado e recebido. Essa é a evidência.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

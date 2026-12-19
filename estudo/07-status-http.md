# Status HTTP

O primeiro dígito diz quem errou: 2xx deu certo, 4xx o pedido é que estava errado, 5xx o servidor falhou.

| Status | Onde aparece | Por quê |
| --- | --- | --- |
| 201 | criar | algo novo foi criado (não é só 200) |
| 200 | consultar, cancelar | deu certo |
| 400 | corpo ou id inválido | o formato está errado (`DADOS_INVALIDOS`) |
| 404 | id inexistente | o recurso não existe |
| 409 | horário ocupado, cancelar de novo | o pedido é válido, mas **conflita** com o estado atual |
| 422 | horário no passado | o formato está certo, mas a regra de negócio recusa |

Diferença que cai em entrevista: **400** é "não entendi o que você mandou"; **409** é "entendi, mas o estado atual não permite"; **422** é "entendi, o formato está certo, mas o conteúdo não faz sentido para a regra".

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

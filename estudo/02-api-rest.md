# O que é uma API REST

É um combinado de como programas conversam por HTTP: cada coisa tem um endereço (recurso) e o **verbo** diz o que fazer com ela.

| Verbo e endereço | Significado aqui |
| --- | --- |
| `POST /api/v1/agendamentos` | criar um agendamento |
| `GET /api/v1/agendamentos/{id}` | ler um agendamento |
| `POST /api/v1/agendamentos/{id}/cancelamento` | cancelar |

Escolha de projeto que você pode defender: cancelar é `POST .../cancelamento` e não `DELETE`, porque o agendamento **não some**, ele continua consultável com `status: "cancelado"`. `DELETE` sugere remover.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

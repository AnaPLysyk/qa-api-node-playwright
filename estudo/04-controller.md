# A função do Controller

`agendamentos.controller.ts`:

```ts
criar(requisicao, resposta) {
  const agendamento = servico.criar(requisicao.body)
  return resposta.status(201).send(agendamento)
}
```

O controller faz três coisas e **só** elas: lê a entrada, chama o service, escolhe o status HTTP. Ele não sabe o que é um conflito de horário. Teste mental: se amanhã a regra mudar, o controller muda? Se a resposta for "não", ele está bem desenhado.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

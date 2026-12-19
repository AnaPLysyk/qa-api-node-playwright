# Como funciona o Repository

`agendamentos.repository.ts` é só guardar e buscar. Aqui, um `Map` em memória:

```ts
private readonly agendamentos = new Map<string, Agendamento>()
```

Ele não decide **se** pode agendar; só responde "existe algum confirmado neste horário?". Quem decide é o service.

Como cada `new RepositorioDeAgendamentos()` nasce vazio, reiniciar a API zera tudo, e é por isso que os testes não precisam de banco. Limite honesto para entrevista: com um banco de verdade, a proteção contra dois pedidos simultâneos deixa de ser "o Node é de fila única" e passa a ser um **índice único** no banco.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

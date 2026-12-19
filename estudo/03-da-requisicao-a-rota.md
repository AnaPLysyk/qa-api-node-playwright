# Como uma requisição chega à rota

Em `src/modulos/agendamentos/agendamentos.routes.ts`:

```ts
app.post('/api/v1/agendamentos', { schema: rotaCriarAgendamento }, controlador.criar)
```

Leia assim: "quando chegar um `POST` neste caminho, **primeiro valide** com este schema, **depois** chame `controlador.criar`". A validação acontece antes do seu código. O schema vem de `agendamentos.schema.ts`:

```ts
required: ['cliente', 'profissional', 'inicio'],
additionalProperties: false,
```

Se faltar `profissional`, o Fastify responde 400 sem o controller nem saber que houve requisição. É o cenário `@CT-004`.

Esse mesmo schema alimenta o Swagger em `/docs`. Uma definição, duas funções (validar e documentar).

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

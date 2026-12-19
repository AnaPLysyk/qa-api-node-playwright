# Como uma Feature se conecta aos Steps

A feature descreve o comportamento em português (`tests/agendamentos/features/agendamentos.feature`):

```gherkin
@CT-001
Cenário: Criar agendamento
  Dado que existe um horário disponível para um profissional
  Quando o cliente solicita um agendamento válido para esse horário
  Então a API responde com status 201
```

Cada frase tem uma função com **o mesmo texto** em `tests/agendamentos/steps/agendamentos.steps.ts`:

```ts
Quando('o cliente solicita um agendamento válido para esse horário', async ({ agendamentos, contexto }) => {
  contexto.resposta = await agendamentos.criar(contexto.pedido)
})

Entao('a API responde com status {int}', async ({ contexto }, status: number) => {
  expect(contexto.resposta!.status()).toBe(status)
})
```

`{int}` e `{string}` capturam valores da frase (o `201` vira o parâmetro `status`). O comando `bddgen` lê as features, liga cada frase ao seu passo e gera os arquivos em `.features-gen/` (não versionado). Se uma frase não tem passo, o `bddgen` avisa qual falta.

Repare que o passo **não** escreve URL nem verbo: ele pede `agendamentos.criar(...)` ao cliente da API.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

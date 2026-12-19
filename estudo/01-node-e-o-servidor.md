# O que é Node.js e como o servidor funciona

Node.js é o ambiente que executa JavaScript fora do navegador. Aqui ele roda o TypeScript (via `tsx`) e abre uma porta de rede para ouvir requisições.

O ponto de partida é `src/server.ts`:

```ts
const app = await criarApp()
await app.listen({ port: porta, host })
```

`criarApp()` (em `src/app.ts`) **monta** a aplicação; `listen` **abre a porta**. Separar as duas coisas é útil: o script `contrato-openapi.ts` monta a API só para ler a documentação, sem ocupar porta nenhuma.

Detalhe importante do Node: ele executa o seu código em uma fila única. Enquanto uma função síncrona roda, nada mais roda. Isso explica por que `repository.ts` pode "ver se o horário está livre e salvar" sem risco de duas requisições se misturarem no meio.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

# Por que existe um Service

`agendamentos.service.ts` guarda as **regras de negócio**:

```ts
if (this.repositorio.buscarConfirmadoNoHorario(profissional, inicio)) {
  throw new ErroDeNegocio(409, 'HORARIO_INDISPONIVEL', '...')
}
```

Note o que **não** aparece: `request`, `reply`, JSON. O service não conhece HTTP. Quando uma regra é violada, ele lança `ErroDeNegocio` com status e código. Quem transforma isso em resposta é o tratador de erros (`src/compartilhado/erros/erros.ts`), em um lugar só, para nenhuma rota repetir `try/catch`.

Outra regra que mora aqui, e tem teste (`@CT-007`): antes de comparar horários, ele converte tudo para UTC.

```ts
const inicio = new Date(entrada.inicio).toISOString()
```

`10:00-03:00` e `13:00Z` são o mesmo instante; sem essa linha os dois pedidos passariam como se fossem horários diferentes. Está comprovado: quando removi essa linha de propósito, o `@CT-007` falhou.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

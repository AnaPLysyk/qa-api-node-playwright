# Concorrência: o que o teste prova e o que não prova

## A regra

Um profissional não pode ter dois agendamentos confirmados no mesmo instante (RN-02). Duas requisições simultâneas são o ataque clássico a essa regra.

## Por que a regra se sustenta (num processo)

```ts
// agendamentos.service.ts
criar(entrada: NovoAgendamento): Agendamento {
  ...
  if (this.repositorio.buscarConfirmadoNoHorario(profissional, inicio)) {
    throw new ErroDeNegocio(409, 'HORARIO_INDISPONIVEL', ...)
  }
  return this.repositorio.salvar({ ... })
}
```

Não há `await` entre **checar** e **salvar**. O Node só atende outra requisição quando o trecho síncrono termina, então as duas operações são atômicas dentro de um processo.

## O teste HTTP: `@CT-008`

```ts
const respostas = await Promise.all(
  Array.from({ length: quantidade }, (_, i) => agendamentos.criar({ ...contexto.pedido, cliente: `Cliente ${i + 1}` })),
)
```

Dispara 20 requisições juntas. Esperado: 1 resposta `201`, 19 respostas `409 HORARIO_INDISPONIVEL`, e nenhuma segunda reserva confirmada.

## A descoberta que importa

Plantei uma pausa de **um ciclo do event loop** (`await new Promise(setImmediate)`) entre checar e salvar. O `@CT-008` **não detectou**, nem com 2, nem com 20 requisições (5 de 5 execuções passaram). Com pausa de pelo menos 1 ms (como uma ida ao banco) ele detectou.

Lição: um teste de concorrência por HTTP **pode passar em código com corrida**. Quem diz "testei concorrência, está seguro" sem conhecer essa limitação está exagerando.

## A guarda determinística: `@CT-010`

```ts
const primeiro = servico.criar(pedido)
expect(primeiro).not.toBeInstanceOf(Promise)
expect(() => servico.criar({ ...pedido, cliente: 'Outro cliente' })).toThrow(ErroDeNegocio)
```

Não depende de tempo: se alguém tornar `criar` assíncrono, o teste falha sempre (3 de 3 execuções com a mutação `setImmediate`). Ela prova a **propriedade que sustenta a segurança**, e não que a corrida inexiste.

## O que continua sem prova

- Várias instâncias da API.
- Banco de dados real. A proteção teria de estar no banco: `CREATE UNIQUE INDEX ... ON agendamentos (profissional, inicio) WHERE status = 'confirmado'`, e o código trataria o erro `23505` como `409`. **Não está implementado.**

## Como falar disso em entrevista

"Tenho um teste HTTP com 20 requisições e uma guarda estrutural. Descobri que o teste HTTP sozinho não pega uma lacuna curta, então a guarda cobre isso. Nenhum dos dois prova segurança com várias instâncias; para isso a proteção precisa estar no banco."

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

# Mutação dirigida: os testes realmente detectam defeitos?

Teste que nunca falhou não prova nada. Para saber se os cenários protegem as regras, quebrei o código de propósito, **uma mutação por vez**, rodei a suíte e restaurei o original. Nada disso foi publicado.

| Defeito injetado | Cenários que falharam |
|---|---|
| permitir conflito de horário | `@CT-002`, `@CT-007`, `@CT-008`, `@CT-010` |
| permitir cancelamento duplicado | `@CT-003` |
| não normalizar o fuso para UTC | `@CT-007` |
| cancelar não libera o horário | `@CT-002`, `@CT-003`, `@CT-008` |
| aceitar nome só com espaços | `@CT-004` (2 exemplos) |
| pausa de 1 ms ou mais entre checar e salvar | `@CT-008` (9 de 9 execuções) |
| pausa de um ciclo do event loop (`setImmediate`) | **`@CT-010`** (3 de 3); `@CT-008` não detectou |

A última linha é a mais valiosa: mostra uma lacuna real da suíte e o que a cobriu.

## Como repetir uma mutação

1. Edite o service (por exemplo, troque a condição do conflito por `if (false as boolean)`).
2. `npm test`: veja quais cenários falham e que o código de saída é `1`.
3. `git checkout -- src` e rode de novo: tudo verde, código de saída `0`.

## O que isto não é

É verificação **manual e dirigida**, não uma ferramenta de mutação automática como o Stryker. Cobre os riscos de maior prioridade, e não todo o código.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

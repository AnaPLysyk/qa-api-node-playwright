# Técnicas de teste aplicadas neste projeto

Cada técnica tem um caso real no código. A explicação completa, com riscos e matriz de rastreabilidade, está em [docs/estrategia-de-qualidade.md](../docs/estrategia-de-qualidade.md). Aqui, o essencial para explicar em voz alta.

## Partição de equivalência: `@CT-004`

Não dá para testar todo texto possível no campo `cliente`. Divido as entradas em **classes que a API trata do mesmo jeito** e testo um representante de cada:

```gherkin
| cliente ausente             |
| profissional ausente        |
| data mal formatada          |
| campo desconhecido          |
| cliente só com espaços      |
| fuso sem minutos            |
```

Em `tests/utils/dados.ts`, a função `criarPedidoInvalido` tem um `case` para cada linha, e cada `case` estraga exatamente uma coisa. Se amanhã surgir uma classe nova (por exemplo, nome com emoji), entra uma linha na tabela.

## Valor limite: `@CT-011`

O nome aceita de 2 a 80 caracteres (`agendamentos.schema.ts`). Defeitos de limite moram na borda, então testo a borda **e o vizinho de fora**:

| tamanho | esperado |
|---|---|
| 1 | 400 |
| 2 | 201 |
| 80 | 201 |
| 81 | 400 |

O passo que gera o nome é uma linha: `'A'.repeat(tamanho)`.

## Tabela de decisão e transição de estado

A criação depende de várias condições ao mesmo tempo (JSON válido, campos válidos, data interpretável, futuro, profissional livre). A tabela em [estrategia-de-qualidade.md, seção 4](../docs/estrategia-de-qualidade.md) mostra cada combinação e o CT que a cobre. Se uma linha ficar sem CT, há uma lacuna.

O ciclo de vida (`confirmado` → `cancelado`) é uma máquina de estados pequena. O `@CT-003` percorre a transição válida, a transição proibida (cancelar de novo, 409) e a consequência (o horário volta a ficar livre).

## Positivo e negativo

`@CT-001` e `@CT-003` provam que a API aceita o certo. `@CT-002`, `@CT-004`, `@CT-005`, `@CT-006` e `@CT-009` provam que ela recusa o errado, **com o código certo**. Sem os dois lados, um `return 201` fixo passaria nos positivos.

## Contrato

Todo cenário confere status, `codigo` do erro e o formato do corpo. Além disso, `npm run openapi:check` falha se `docs/openapi.json` divergir da API real.

## Exploratória e regressão

Os três defeitos reais desta revisão (500 com JSON malformado, `+03` sem minutos, nome só com espaços) foram achados explorando, não lendo a especificação. Cada um virou um exemplo do `@CT-004` ou o `@CT-009`: a exploração achou, a automação impede a volta.

## O que esta lista não é

Não é um catálogo para decorar. Numa entrevista, escolha uma técnica, abra o arquivo e mostre a linha.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

# Como o GitHub Actions executa a suíte

`.github/workflows/testes.yml` é uma receita executada em uma máquina Linux limpa. Cada `run:` é um comando que você roda local:

1. `npm ci` instala exatamente o que está no `package-lock.json`.
2. `npm run typecheck` verifica os tipos.
3. `npm run openapi:check` confere se `docs/openapi.json` bate com a API.
4. `npm test` roda `bddgen && playwright test`; o Playwright sobe a API, roda os cenários e a derruba.
5. `npm run resumo:ci` transforma o relatório real em `resumo-ci.json` (commit, data, resultado, cenários). Um segundo job, com permissão de escrita só ali, publica esse arquivo na branch `evidencias`, que o portfólio lê.
6. Os passos de resumo e de artefato têm `if: always()`: rodam **mesmo se os testes falharem**, que é quando o relatório mais importa.

Se qualquer passo termina com código diferente de zero, o workflow fica vermelho. Não há como "aprovar" sem os testes terem passado.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

# Como investigar um teste que falhou

Roteiro, nesta ordem:

1. **Leia a mensagem do Playwright.** Ela mostra `Expected` e `Received`. Ex.: esperado 409, recebido 201.
2. **Descubra em que passo parou.** O relatório HTML (`npm run test:relatorio`) mostra o cenário passo a passo.
3. **Abra o anexo `evidencia-http.json`.** Ele diz exatamente o que foi enviado e o que a API respondeu.
4. **Reproduza à mão** com `curl` no mesmo corpo. Se o `curl` também erra, o defeito está na API; se funciona, está no teste.
5. **Decida de quem é o erro**: a API quebrou uma regra (defeito) ou a regra mudou e o teste ficou velho?
6. **Nunca** esconda o problema com `retry` ou tempo maior; isso só adia a descoberta.

---

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

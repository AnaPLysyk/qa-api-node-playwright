# Como o Playwright faz testes de API

Sem navegador. O Playwright traz um cliente HTTP (`request`). Em `tests/agendamentos/api/agendamentos.client.ts`:

```ts
criar(corpo: unknown) {
  return this.registrar('POST /api/v1/agendamentos', this.request.post('/api/v1/agendamentos', { data: corpo }), corpo)
}
```

A URL base (`http://127.0.0.1:3100`) vem de `playwright.config.ts`, que também **sobe a API sozinha** antes dos testes (`webServer`) e a derruba no fim. O teste chama a API **de verdade**, sem mock: se o service tiver um bug, o teste enxerga.

Provar que o teste funciona também faz parte do trabalho (veja os capítulos [13](13-defeitos-corrigidos.md) e [16](16-mutacao.md)): quebrei a API de propósito, um defeito por vez, e conferi quais cenários falharam.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

# Exercícios práticos

**Exercício 1: nova regra no service (API + teste).** Um profissional não pode ter mais de 3 agendamentos confirmados no mesmo dia. Implemente em `agendamentos.service.ts` (o repository precisará de um método para contar) e responda `409` com o código `LIMITE_DIARIO_ATINGIDO`. Escreva o cenário `@CT-012` na feature, com o passo novo. Dica: use `criarPedidoUnico` e o mesmo profissional em horários diferentes.

**Exercício 2: novo endpoint.** Crie `GET /api/v1/agendamentos?profissional=...` que lista os agendamentos confirmados de um profissional. Passe pelas cinco camadas: schema (com a documentação), rota, controller, service e repository. Depois rode `npm run openapi:gerar` e veja o diff de `docs/openapi.json`. Adicione o método ao cliente da API dos testes e um cenário `@CT-013`.

**Exercício 3: encontre um defeito de propósito.** Em uma cópia local do service, quebre uma regra (por exemplo, troque `<=` por `<` na checagem de horário no passado) e rode `npm test`. Responda: qual cenário falhou? Ele realmente cobre o limite? Se nenhum falhou, **você achou uma lacuna de teste**: escreva o cenário que faltava, confirme que ele falha com o defeito e passa sem ele.

**Exercício 4: mais um valor limite.** O nome do profissional também tem limites (2 a 80), mas só o do cliente tem cenário. Escreva `@CT-014`, confirme que passa e depois quebre `maxLength` do profissional no schema: o cenário precisa falhar.

**Exercício 5: provar a guarda.** Torne `criar` assíncrono (`async`, com `await` no controller) e rode `npm test`. Qual cenário falha? Depois acrescente `await new Promise(setImmediate)` entre checar e salvar: o `@CT-008` falha? E o `@CT-010`? Explique a diferença.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

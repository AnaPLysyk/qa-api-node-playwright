# qa-api-node-playwright

API REST **fictícia** de agendamentos (Node.js, TypeScript, Fastify) testada com **Playwright + Gherkin** (`playwright-bdd`). Projeto de demonstração, com dados inventados e persistência em memória, feito para mostrar duas coisas: como construo uma API em camadas e como a testo de ponta a ponta.

Portfólio interativo: <https://anaplysyk.github.io/AnaPLysyk/> · Guia para aprender o projeto: [APRENDENDO-API-E-TESTES.md](APRENDENDO-API-E-TESTES.md) · Arquitetura com diagramas: [docs/arquitetura.md](docs/arquitetura.md) · Central de aprendizado (29 capítulos) no portfólio: <https://anaplysyk.github.io/AnaPLysyk/aprendizado.html>

## Que problema resolve

Uma clínica fictícia precisa reservar horários sem marcar dois clientes com o mesmo profissional no mesmo instante. A API cria, consulta e cancela agendamentos, e recusa conflitos.

| Método e caminho | O que faz | Respostas |
| --- | --- | --- |
| `POST /api/v1/agendamentos` | cria um agendamento | `201`, `400` dados inválidos, `409` horário ocupado, `422` horário no passado |
| `GET /api/v1/agendamentos/{id}` | consulta por identificador | `200`, `400` id inválido, `404` |
| `POST /api/v1/agendamentos/{id}/cancelamento` | cancela | `200`, `400`, `404`, `409` já cancelado |
| `GET /api/v1/saude` | confirma que a API está no ar | `200` |

Sem autenticação, pagamento ou integração externa nesta versão.

## Como rodar

Precisa de Node.js 22 ou superior.

```bash
npm install
npm start            # API em http://127.0.0.1:3000
```

Swagger (OpenAPI): <http://127.0.0.1:3000/docs>. O contrato versionado está em [docs/openapi.json](docs/openapi.json).

Exemplo:

```bash
curl -X POST http://127.0.0.1:3000/api/v1/agendamentos \
  -H "content-type: application/json" \
  -d '{"cliente":"Maria Souza","profissional":"Dra. Helena Prado","inicio":"2031-05-10T13:00:00.000Z"}'
```
```json
{ "id": "3ce2678c-aa1d-4490-a77f-19c199a138b2", "cliente": "Maria Souza", "profissional": "Dra. Helena Prado",
  "inicio": "2031-05-10T13:00:00.000Z", "status": "confirmado", "criadoEm": "2026-12-18T23:25:53.637Z" }
```
Repetindo o mesmo pedido: `409` com `{ "codigo": "HORARIO_INDISPONIVEL", "mensagem": "..." }`.

## Como rodar os testes

```bash
npm test                   # gera os specs a partir das features, sobe a API e roda tudo
npm run test:relatorio     # abre o relatório HTML
npm run typecheck          # TypeScript sem gerar arquivos
npm run openapi:check      # falha se docs/openapi.json não bate com a API
npm run rastreabilidade    # confere a matriz de rastreabilidade contra os testes
```

## Como as pastas se relacionam

```mermaid
flowchart LR
  F["Feature (.feature)<br/>cenário em português"] --> S["Steps (.steps.ts)<br/>uma função por frase"]
  S --> C["Cliente da API<br/>monta a requisição HTTP"]
  C --> A["API (Fastify)<br/>routes → controller → service → repository"]
  A --> R["Resposta HTTP"]
  R --> V["Asserção (expect)"]
  V --> E["Evidência<br/>anexo no relatório HTML"]
```

```text
src/
  app.ts, server.ts                       monta a API / abre a porta
  modulos/agendamentos/
    agendamentos.routes.ts                caminhos e schemas
    agendamentos.controller.ts            entrada e saída HTTP
    agendamentos.service.ts               regras de negócio
    agendamentos.repository.ts            armazenamento em memória
    agendamentos.schema.ts                validação + documentação
  compartilhado/erros/                    formato único de erro
tests/
  agendamentos/features/                  cenários Gherkin (@CT-001...)
  agendamentos/steps/                     código de cada frase
  agendamentos/api/                       cliente HTTP da API (usado só pelos testes)
  fixtures/contexto.ts                    prepara e isola dados de cada cenário
  utils/                                  dados e validações compartilhados
scripts/contrato-openapi.ts               gera e confere o contrato
.github/workflows/testes.yml              pipeline
```

Não há pasta `pom/`: Page Object serve só para testes de interface, e esta API não tem interface.

## Cenários

| ID | O que prova |
| --- | --- |
| `@CT-001` | criar devolve `201`, identificador e dados iguais ao pedido; o registro pode ser consultado |
| `@CT-002` | segundo pedido para o mesmo horário e profissional devolve `409`; o primeiro continua intacto; o segundo não foi criado (provado por comportamento: depois de cancelar o primeiro, o horário fica livre) |
| `@CT-003` | cancelar devolve `200` e `status: cancelado`; a consulta confirma; cancelar de novo devolve `409`; o horário volta a ficar disponível |
| `@CT-004` a `@CT-007` | extras: dados inválidos (`400`), consulta inexistente (`404`), horário no passado (`422`) e conflito com horário escrito em outro fuso |
| `@CT-008` | 20 solicitações simultâneas para o mesmo horário: uma `201`, as outras 19 `409`. Vale para esta API em memória, num processo; não prova segurança com várias instâncias nem com banco real |
| `@CT-009` | corpo que não é JSON válido (`400`) ou sem `Content-Type` (`415`), em vez de `500` |
| `@CT-010` | guarda determinística da atomicidade: `criar` é síncrono e a segunda chamada já enxerga a primeira (teste de unidade, sem HTTP) |
| `@CT-011` | valor limite do nome do cliente: 1 e 81 caracteres recusados (`400`), 2 e 80 aceitos (`201`) |
| `@CT-100` / `@CT-101` | contrato: toda operação e status documentados no OpenAPI são exercitados, e as respostas reais são validadas contra os schemas (Ajv) |

Estratégia, riscos, técnicas, limitação da concorrência e matriz de rastreabilidade: [docs/estrategia-de-qualidade.md](docs/estrategia-de-qualidade.md) (`npm run rastreabilidade` confere a matriz contra o código).

## Como ler o resultado

- No terminal, cada cenário aparece com ✓ ou ✘. Em caso de falha o Playwright mostra o valor esperado e o recebido.
- O relatório HTML (`playwright-report/`) mostra cada cenário passo a passo e o anexo `evidencia-http.json`: o que foi enviado e o que a API respondeu.
- `test-results/resultado.json` guarda os totais que o pipeline usa no resumo.

## GitHub Actions

O workflow [testes.yml](.github/workflows/testes.yml) roda a cada push na `main`, em pull request e manualmente: instala as dependências (sem rodar scripts de instalação), verifica os tipos, confere o contrato e a matriz de rastreabilidade, executa os cenários (inclusive a conformidade com o contrato), consulta o Quality Gate do SonarCloud, guarda o relatório como artefato e, em push na `main`, publica o resumo da execução (commit, data, resultado) na branch `evidencias`, que o [portfólio](https://anaplysyk.github.io/AnaPLysyk/) lê. O status vem da execução real; qualquer falha deixa o workflow vermelho.

# Arquitetura da API

API REST fictícia de agendamentos (Fastify + TypeScript), organizada por domínio e em camadas, testada com Playwright + Gherkin via `APIRequestContext` (sem navegador).

## 1. Estrutura de pastas

```mermaid
flowchart TD
  R["qa-api-node-playwright/"] --> S["src/"]
  R --> T["tests/"]
  R --> SC["scripts/ (contrato, rastreabilidade, resumo do CI, gate do Sonar)"]
  R --> DC["docs/ (openapi.json, estrategia-de-qualidade.md, arquitetura.md)"]
  R --> ES["estudo/ (14 guias)"]
  S --> M["modulos/agendamentos (routes, controller, service, repository, schema)"]
  S --> C["compartilhado/erros (formato único de erro)"]
  T --> TF["agendamentos/features (Gherkin @CT-NNN)"]
  T --> TS["agendamentos/steps"]
  T --> TA["agendamentos/api (cliente HTTP, só dos testes)"]
  T --> TU["agendamentos/unit e contrato"]
```

## 2. Fluxo de uma requisição

```mermaid
sequenceDiagram
  participant C as Cliente
  participant R as routes (schema)
  participant K as controller
  participant V as service (regras)
  participant P as repository (memória)
  C->>R: POST /api/v1/agendamentos
  R->>R: valida corpo pelo schema (400 / 415)
  R->>K: dados válidos
  K->>V: criar(dados)
  V->>V: regras (horário no futuro: 422)
  V->>P: existe conflito? (409)
  P-->>V: grava e devolve
  V-->>K: agendamento
  K-->>C: 201 + corpo
```

Erros têm sempre o formato `{ codigo, mensagem }`. `criar` é síncrono de propósito: no Node, a segunda chamada já enxerga a primeira, o que sustenta o cenário concorrente (CT-008/CT-010). Isso vale para uma instância em memória, não para várias instâncias ou banco real.

## 3. Fluxo dos testes

```mermaid
flowchart LR
  F[".feature"] --> B["bddgen"] --> ST["steps"] --> CL["cliente da API"] --> API["API sob teste (webServer)"]
  API --> AS["expect"] --> EV["evidencia-http.json no relatório"]
  CT["contrato.spec.ts"] --> API
  CT --> OA["docs/openapi.json (Ajv valida respostas reais)"]
  UN["unit"] --> SV["service direto"]
```

Três projetos Playwright: cenários Gherkin, unidade e contrato. A suíte tem 37 testes. Não há Page Object: ele serve a testes de interface, e esta API não tem interface.

## 4. Contrato e rastreabilidade

```mermaid
flowchart LR
  CODE["schemas no código"] -->|"npm run openapi:gerar"| OA["docs/openapi.json"]
  OA -->|"openapi:check no CI"| OK["falha se divergir"]
  OA --> UI["/docs (Swagger UI) e portfólio"]
  MAT["matriz em estrategia-de-qualidade.md"] -->|"npm run rastreabilidade"| CTS["CT-NNN nos testes"]
```

## 5. CI/CD

```mermaid
flowchart LR
  E["push main / PR"] --> T["testes: tipos, contrato, rastreabilidade, cenários"]
  E --> Q["qualitygate (SonarCloud)"]
  T -->|"push na main"| PB["publicar-resumo"] --> EV["branch evidencias"]
```

A branch `evidencias` recebe o resumo da execução real, que o portfólio lê. O `npm ci` roda com `--ignore-scripts`.

## 6. Variáveis de ambiente

| Variável | Para quê |
| --- | --- |
| `PORT`, `HOST` | porta e endereço da API (padrão 3000 em 127.0.0.1) |
| `PORTA_DE_TESTE` | porta da API que o Playwright sobe |
| `SEM_LOG` | silencia o log durante os testes |
| `COMMIT`, `PULL_REQUEST`, `SONAR_PROJETO`, `SONAR_PRAZO_MIN` | gate do SonarCloud |

Nenhum segredo é necessário.

## 7. Limitações conhecidas

- Persistência só em memória; sem autenticação.
- A garantia de concorrência vale para um processo.
- O contrato publicado no portfólio é lido do GitHub (`raw`): o site mostra a versão da `main`.

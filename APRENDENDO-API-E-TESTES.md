# Aprendendo API e testes com este projeto

Guia para entender, passo a passo, o que existe neste repositório e conseguir explicar cada parte em uma entrevista. Todos os exemplos vêm do código daqui: abra o arquivo citado ao lado de cada trecho.

Caminho de uma requisição, que o guia segue:

```text
curl → Fastify (rota + validação) → controller → service → repository → service → controller → resposta
```

## Ordem de estudo recomendada

**Bloco 1: construir a API** (1 sessão)

| Capítulo | Para quê |
|---|---|
| [1. Node.js e o servidor](estudo/01-node-e-o-servidor.md) | O que roda quando você faz `npm start` |
| [2. API REST](estudo/02-api-rest.md) | Verbos, rotas, JSON |
| [3. Da requisição à rota](estudo/03-da-requisicao-a-rota.md) | Onde a validação acontece |
| [4. Controller](estudo/04-controller.md) | Tradução entre HTTP e regra |
| [5. Service e regras de negócio](estudo/05-service-e-regras-de-negocio.md) | Onde as regras moram |
| [6. Repository](estudo/06-repository.md) | Onde os dados ficam |
| [7. Status HTTP](estudo/07-status-http.md) | 2xx, 4xx, 5xx e por que importa |

**Bloco 2: testar a API** (1 sessão)

| Capítulo | Para quê |
|---|---|
| [8. Playwright para API](estudo/08-playwright-para-api.md) | `request`, asserções |
| [9. Feature e Steps](estudo/09-feature-e-steps.md) | Como Gherkin vira código |
| [10. Utils, Fixtures e POM](estudo/10-utils-fixtures-e-pom.md) | Onde cada coisa vai (e por que não há POM na API) |
| [14. Técnicas de teste](estudo/14-tecnicas-de-teste.md) | Partição, limite, decisão, estado, contrato |

**Bloco 3: confiar nos testes** (1 sessão)

| Capítulo | Para quê |
|---|---|
| [11. GitHub Actions](estudo/11-github-actions.md) | O que roda a cada push |
| [12. Investigar uma falha](estudo/12-investigar-falha.md) | Do vermelho à causa |
| [13. Defeitos corrigidos](estudo/13-defeitos-corrigidos.md) | Achados reais e como prová-los |
| [15. Concorrência](estudo/15-concorrencia.md) | O que o teste prova e o que não prova |
| [16. Mutação dirigida](estudo/16-mutacao.md) | Os testes detectam defeitos? |

**Bloco 4: praticar e falar** (1 sessão)

| Capítulo | Para quê |
|---|---|
| [17. Exercícios](estudo/17-exercicios.md) | Mexer no código |
| [18. Roteiro de entrevista](estudo/18-roteiro-de-entrevista.md) | Perguntas e respostas ancoradas no código |

Depois, a [estratégia de qualidade](docs/estrategia-de-qualidade.md) (riscos, técnicas, matriz de rastreabilidade). A interface (portfólio, Page Object Model, testes de frontend) está no [repositório do portfólio](https://github.com/AnaPLysyk/AnaPLysyk).

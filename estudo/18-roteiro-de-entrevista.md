# Roteiro de entrevista técnica

Perguntas que um entrevistador de QA/automação pode fazer sobre este projeto, com respostas ancoradas no código. **Abra o arquivo ao responder**: mostrar a linha vale mais do que descrever. Se não souber algo, diga o que verificou e o que não verificou, como o projeto faz.

## 1. Explique o caminho de uma requisição.

`POST /api/v1/agendamentos` entra no Fastify, que **valida o corpo pelo schema** (`agendamentos.schema.ts`); se inválido, já responde 400. Depois a rota chama o **controller** (`agendamentos.controller.ts`), que traduz HTTP: pega o corpo, chama o service e devolve `201`. O **service** (`agendamentos.service.ts`) aplica as regras de negócio e fala com o **repository** (`agendamentos.repository.ts`), que guarda em memória. Se uma regra falha, o service lança `ErroDeNegocio` e o tratador de erros (`compartilhado/erros/erros.ts`) monta a resposta.

## 2. Por que separar controller e service?

O service não conhece `request`, `reply` nem status HTTP: só recebe dados e devolve resultado ou lança erro de negócio. Isso permite testar a regra sem HTTP (o `@CT-010` chama o service direto) e trocar a entrada (outra rota, uma fila) sem mexer na regra. Não criei camadas extras além dessas: cada uma tem uma razão de existir.

## 3. Como a API impede dois clientes no mesmo horário?

No service, `criar` checa `buscarConfirmadoNoHorario` e, se livre, `salvar`. Os dois passos são **síncronos**, sem `await` entre eles, então no Node, dentro de **um processo**, são atômicos. O horário é normalizado para UTC antes da comparação, para `10:00-03:00` e `13:00Z` conflitarem (`@CT-007`).

**Limite que eu declaro:** isso vale para uma instância e persistência em memória. Com várias instâncias ou PostgreSQL, a proteção precisaria estar no banco (índice único parcial em `(profissional, inicio) WHERE status = 'confirmado'`, tratando `23505` como 409). Isso **não está implementado**.

## 4. Como você testou concorrência? Isso prova que não há corrida?

**Não prova.** O `@CT-008` dispara 20 requisições com `Promise.all` e espera 1 resposta 201 e 19 respostas 409. Mas plantei uma lacuna de um ciclo do event loop (`setImmediate`) entre checar e salvar, e o `@CT-008` **não detectou**, nem com 20 requisições. Por isso existe o `@CT-010`: uma guarda **determinística** que exige que `criar` seja síncrono, e que detectou a mutação 3 de 3. Detalhes no [capítulo 15](15-concorrencia.md).

## 5. Qual a diferença entre Feature e Steps?

A **feature** (`agendamentos.feature`) descreve o comportamento em português, para qualquer pessoa ler. Cada frase é ligada por texto a **um step** (`agendamentos.steps.ts`), que é código. O `bddgen` (playwright-bdd) gera os specs a partir das duas. Se uma frase não tem step, o `npm test` avisa qual falta. O step não conhece URL nem verbo HTTP: pede ao cliente `criar`, `consultar`, `cancelar`.

## 6. Você usa Page Object Model na API?

Não. POM modela **telas** (elementos, ações do usuário). A API não tem tela. O que cumpre papel parecido é o cliente de API (`tests/agendamentos/api/agendamentos.client.ts`): o único lugar que sabe montar requisições. No portfólio (repositório de perfil) há POM de verdade, em `tests/portfolio/paginas/`, porque lá existe interface.

## 7. Que técnicas de teste você aplicou, e onde?

Partição de equivalência (`@CT-004`, uma classe por exemplo), valor limite (`@CT-011`: nome com 1, 2, 80 e 81 caracteres), tabela de decisão e transição de estado (documentadas em `docs/estrategia-de-qualidade.md`, cada linha ligada a um CT), positivo/negativo, contrato (status, código de erro e `openapi:check`), concorrência, regressão e mutação dirigida. A matriz regra → risco → técnica → teste → evidência está no mesmo documento e `npm run rastreabilidade` confere contra o código.

## 8. Como você sabe que seus testes detectam defeitos?

Plantei defeitos, um por vez, e vi qual cenário falhou: permitir conflito (`@CT-002`, `@CT-007`, `@CT-008`), cancelamento duplicado (`@CT-003`), sem normalizar fuso (`@CT-007`), cancelar sem liberar horário (`@CT-002`, `@CT-003`, `@CT-008`), nome só com espaços (`@CT-004`). A mutação que a suíte **não** pegou me levou a criar o `@CT-010`. É verificação manual e dirigida, não uma ferramenta de mutação automática.

## 9. Qual foi o defeito mais interessante que você achou?

Corpo JSON malformado e datas como `2031-01-01T10:00:00+03` respondiam **500**. O validador do Fastify aceitava a data, mas o `Date` do JavaScript não a entende, e `toISOString()` lançava `RangeError`. 5xx significa "culpa do servidor"; aqui a culpa era do cliente. Corrigi o tratador de erros e o service, e cobri com `@CT-009` e dois exemplos do `@CT-004`. Para escrever o `@CT-009`, descobri que o Playwright reserializa uma string como JSON; precisei enviar `Buffer.from(texto)` para chegar ao servidor um corpo realmente malformado.

## 10. Como você garante que os testes não interferem entre si?

Cada cenário recebe um profissional com nome único (`criarPedidoUnico`, em `tests/utils/dados.ts`) e um contexto novo (`tests/fixtures/contexto.ts`). A API é em memória e compartilhada pelos cenários em paralelo, então o isolamento vem do dado: dois cenários nunca disputam o mesmo profissional.

## 11. O que acontece no CI quando um teste falha?

O passo `npm test` sai com código 1 e o workflow fica vermelho (`.github/workflows/testes.yml`). O relatório é guardado como artefato mesmo em falha. Só em push na `main` (nunca em pull request) um segundo job publica o resumo (`resumo-ci.json`) na branch `evidencias`, que o portfólio lê. Ele publica a execução real, **passando ou falhando**: um resultado vermelho aparece como vermelho no portfólio, e nunca fica um verde antigo no lugar. O job que publica tem permissão de escrita; o que roda os testes tem só leitura. Não há retry: teste instável é defeito a corrigir.

## 12. Se amanhã trocar memória por PostgreSQL, o que muda?

O repository ganha o acesso ao banco, e a garantia contra dupla reserva passa a depender de um índice único parcial e de transação, não do fato de `criar` ser síncrono. O `@CT-010` perde o sentido nessa forma e o `@CT-008` passa a ser o teste importante, agora contra um banco real. Eu não implementei isso; só sei descrever o caminho.

## 13. O que este projeto NÃO cobre?

Autenticação, autorização, paginação, limite de requisições, vários processos, banco real, desempenho. Os dados somem ao reiniciar. Os testes mostram que passou naquele commit, não ausência de defeitos.

## 14. E o Prumo QA e o Prumo G3?

Estão **em desenvolvimento**: funcionalidades e arquitetura em evolução. A API deste repositório é um **projeto demonstrativo**, reproduzível por qualquer pessoa, feito para mostrar backend, regras de negócio, testes e CI. Não apresento os projetos privados como produtos concluídos.

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

# Aprendendo API e testes com este projeto

Guia para entender, passo a passo, o que existe neste repositório e conseguir explicar cada parte em uma entrevista. Todos os exemplos vêm do código daqui. Dica de estudo: abra o arquivo citado ao lado de cada seção.

Caminho de uma requisição, que o guia segue:

```text
curl → Fastify (rota + validação) → controller → service → repository → service → controller → resposta
```

---

## 1. O que é Node.js e como o servidor funciona

Node.js é o ambiente que executa JavaScript fora do navegador. Aqui ele roda o TypeScript (via `tsx`) e abre uma porta de rede para ouvir requisições.

O ponto de partida é `src/server.ts`:

```ts
const app = await criarApp()
await app.listen({ port: porta, host })
```

`criarApp()` (em `src/app.ts`) **monta** a aplicação; `listen` **abre a porta**. Separar as duas coisas é útil: o script `contrato-openapi.ts` monta a API só para ler a documentação, sem ocupar porta nenhuma.

Detalhe importante do Node: ele executa o seu código em uma fila única. Enquanto uma função síncrona roda, nada mais roda. Isso explica por que `repository.ts` pode "ver se o horário está livre e salvar" sem risco de duas requisições se misturarem no meio.

## 2. O que é uma API REST

É um combinado de como programas conversam por HTTP: cada coisa tem um endereço (recurso) e o **verbo** diz o que fazer com ela.

| Verbo e endereço | Significado aqui |
| --- | --- |
| `POST /api/v1/agendamentos` | criar um agendamento |
| `GET /api/v1/agendamentos/{id}` | ler um agendamento |
| `POST /api/v1/agendamentos/{id}/cancelamento` | cancelar |

Escolha de projeto que você pode defender: cancelar é `POST .../cancelamento` e não `DELETE`, porque o agendamento **não some**, ele continua consultável com `status: "cancelado"`. `DELETE` sugere remover.

## 3. Como uma requisição chega à rota

Em `src/modulos/agendamentos/agendamentos.routes.ts`:

```ts
app.post('/api/v1/agendamentos', { schema: rotaCriarAgendamento }, controlador.criar)
```

Leia assim: "quando chegar um `POST` neste caminho, **primeiro valide** com este schema, **depois** chame `controlador.criar`". A validação acontece antes do seu código. O schema vem de `agendamentos.schema.ts`:

```ts
required: ['cliente', 'profissional', 'inicio'],
additionalProperties: false,
```

Se faltar `profissional`, o Fastify responde 400 sem o controller nem saber que houve requisição. É o cenário `@CT-004`.

Esse mesmo schema alimenta o Swagger em `/docs`. Uma definição, duas funções (validar e documentar).

## 4. A função do Controller

`agendamentos.controller.ts`:

```ts
criar(requisicao, resposta) {
  const agendamento = servico.criar(requisicao.body)
  return resposta.status(201).send(agendamento)
}
```

O controller faz três coisas e **só** elas: lê a entrada, chama o service, escolhe o status HTTP. Ele não sabe o que é um conflito de horário. Teste mental: se amanhã a regra mudar, o controller muda? Se a resposta for "não", ele está bem desenhado.

## 5. Por que existe um Service

`agendamentos.service.ts` guarda as **regras de negócio**:

```ts
if (this.repositorio.buscarConfirmadoNoHorario(profissional, inicio)) {
  throw new ErroDeNegocio(409, 'HORARIO_INDISPONIVEL', '...')
}
```

Note o que **não** aparece: `request`, `reply`, JSON. O service não conhece HTTP. Quando uma regra é violada, ele lança `ErroDeNegocio` com status e código. Quem transforma isso em resposta é o tratador de erros (`src/compartilhado/erros/erros.ts`), em um lugar só, para nenhuma rota repetir `try/catch`.

Outra regra que mora aqui, e tem teste (`@CT-007`): antes de comparar horários, ele converte tudo para UTC.

```ts
const inicio = new Date(entrada.inicio).toISOString()
```

`10:00-03:00` e `13:00Z` são o mesmo instante; sem essa linha os dois pedidos passariam como se fossem horários diferentes. Está comprovado: quando removi essa linha de propósito, o `@CT-007` falhou.

## 6. Como funciona o Repository

`agendamentos.repository.ts` é só guardar e buscar. Aqui, um `Map` em memória:

```ts
private readonly agendamentos = new Map<string, Agendamento>()
```

Ele não decide **se** pode agendar; só responde "existe algum confirmado neste horário?". Quem decide é o service.

Como cada `new RepositorioDeAgendamentos()` nasce vazio, reiniciar a API zera tudo, e é por isso que os testes não precisam de banco. Limite honesto para entrevista: com um banco de verdade, a proteção contra dois pedidos simultâneos deixa de ser "o Node é de fila única" e passa a ser um **índice único** no banco.

## 7. Status HTTP

O primeiro dígito diz quem errou: 2xx deu certo, 4xx o pedido é que estava errado, 5xx o servidor falhou.

| Status | Onde aparece | Por quê |
| --- | --- | --- |
| 201 | criar | algo novo foi criado (não é só 200) |
| 200 | consultar, cancelar | deu certo |
| 400 | corpo ou id inválido | o formato está errado (`DADOS_INVALIDOS`) |
| 404 | id inexistente | o recurso não existe |
| 409 | horário ocupado, cancelar de novo | o pedido é válido, mas **conflita** com o estado atual |
| 422 | horário no passado | o formato está certo, mas a regra de negócio recusa |

Diferença que cai em entrevista: **400** é "não entendi o que você mandou"; **409** é "entendi, mas o estado atual não permite"; **422** é "entendi, o formato está certo, mas o conteúdo não faz sentido para a regra".

## 8. Como o Playwright faz testes de API

Sem navegador. O Playwright traz um cliente HTTP (`request`). Em `tests/agendamentos/api/agendamentos.client.ts`:

```ts
criar(corpo: unknown) {
  return this.registrar('POST /api/v1/agendamentos', this.request.post('/api/v1/agendamentos', { data: corpo }), corpo)
}
```

A URL base (`http://127.0.0.1:3100`) vem de `playwright.config.ts`, que também **sobe a API sozinha** antes dos testes (`webServer`) e a derruba no fim. O teste chama a API **de verdade**, sem mock: se o service tiver um bug, o teste enxerga.

Provar que o teste funciona também faz parte do trabalho (veja a seção 13): quebrei a API de propósito, um defeito por vez, e conferi quais cenários falharam.

## 9. Como uma Feature se conecta aos Steps

A feature descreve o comportamento em português (`tests/agendamentos/features/agendamentos.feature`):

```gherkin
@CT-001
Cenário: Criar agendamento
  Dado que existe um horário disponível para um profissional
  Quando o cliente solicita um agendamento válido para esse horário
  Então a API responde com status 201
```

Cada frase tem uma função com **o mesmo texto** em `tests/agendamentos/steps/agendamentos.steps.ts`:

```ts
Quando('o cliente solicita um agendamento válido para esse horário', async ({ agendamentos, contexto }) => {
  contexto.resposta = await agendamentos.criar(contexto.pedido)
})

Entao('a API responde com status {int}', async ({ contexto }, status: number) => {
  expect(contexto.resposta!.status()).toBe(status)
})
```

`{int}` e `{string}` capturam valores da frase (o `201` vira o parâmetro `status`). O comando `bddgen` lê as features, liga cada frase ao seu passo e gera os arquivos em `.features-gen/` (não versionado). Se uma frase não tem passo, o `bddgen` avisa qual falta.

Repare que o passo **não** escreve URL nem verbo: ele pede `agendamentos.criar(...)` ao cliente da API.

## 10. Quando usar Utils, Fixtures e POM

| Peça | Quando | Exemplo daqui |
| --- | --- | --- |
| **Cliente da API** | toda chamada HTTP reutilizável | `agendamentos.client.ts` |
| **Utils** | função pura usada por vários lugares | `criarPedidoUnico()` em `tests/utils/dados.ts` |
| **Fixture** | preparar e **isolar** o que cada cenário usa | `tests/fixtures/contexto.ts` |
| **POM** | só se houver **tela**; guarda os seletores | não existe aqui, e isso é intencional |

Isolamento na prática: `criarPedidoUnico()` gera um profissional com nome aleatório, e a fixture entrega um pedido novo por cenário. Por isso dois cenários nunca disputam o mesmo horário, mesmo em paralelo contra o mesmo servidor. Rodei cada cenário 8 vezes em paralelo (`--repeat-each=8`) como prova.

A fixture também anexa ao relatório, depois de cada cenário, o arquivo `evidencia-http.json` com o que foi enviado e recebido. Essa é a evidência.

## 11. Como o GitHub Actions executa a suíte

`.github/workflows/testes.yml` é uma receita executada em uma máquina Linux limpa. Cada `run:` é um comando que você roda local:

1. `npm ci` instala exatamente o que está no `package-lock.json`.
2. `npm run typecheck` verifica os tipos.
3. `npm run openapi:check` confere se `docs/openapi.json` bate com a API.
4. `npm test` roda `bddgen && playwright test`; o Playwright sobe a API, roda os cenários e a derruba.
5. `npm run resumo:ci` transforma o relatório real em `resumo-ci.json` (commit, data, resultado, cenários). Um segundo job, com permissão de escrita só ali, publica esse arquivo na branch `evidencias`, que o portfólio lê.
6. Os passos de resumo e de artefato têm `if: always()`: rodam **mesmo se os testes falharem**, que é quando o relatório mais importa.

Se qualquer passo termina com código diferente de zero, o workflow fica vermelho. Não há como "aprovar" sem os testes terem passado.

## 12. Como investigar um teste que falhou

Roteiro, nesta ordem:

1. **Leia a mensagem do Playwright.** Ela mostra `Expected` e `Received`. Ex.: esperado 409, recebido 201.
2. **Descubra em que passo parou.** O relatório HTML (`npm run test:relatorio`) mostra o cenário passo a passo.
3. **Abra o anexo `evidencia-http.json`.** Ele diz exatamente o que foi enviado e o que a API respondeu.
4. **Reproduza à mão** com `curl` no mesmo corpo. Se o `curl` também erra, o defeito está na API; se funciona, está no teste.
5. **Decida de quem é o erro**: a API quebrou uma regra (defeito) ou a regra mudou e o teste ficou velho?
6. **Nunca** esconda o problema com `retry` ou tempo maior; isso só adia a descoberta.

---

## 13. O que foi corrigido na revisão final (e como provar)

Cada item segue o mesmo roteiro: problema, por quê, como funciona agora, qual teste prova, como reproduzir.

### 13.1 JSON malformado e datas estranhas devolviam 500

- **Problema.** `curl -X POST .../agendamentos -d '{bad'` respondia `500 ERRO_INTERNO`. O mesmo acontecia com `"inicio": "2031-01-01T10:00:00+03"` e `"23:59:60Z"`: o validador do Fastify aceita esses textos, mas o `Date` do JavaScript não os entende, e `toISOString()` lançava `RangeError`.
- **Por quê.** `5xx` quer dizer "a culpa é do servidor". Aqui a culpa é de quem enviou, então o certo é `4xx`. Um `500` falso também polui o monitoramento.
- **Como funciona.** O tratador de erros agora devolve o `4xx` que o próprio Fastify já calculou (`400` JSON inválido, `415` tipo de conteúdo), e o service recusa data que o `Date` não entende:

```ts
const instante = new Date(entrada.inicio)
if (Number.isNaN(instante.getTime())) {
  throw new ErroDeNegocio(400, 'DADOS_INVALIDOS', 'O campo inicio não é uma data e hora válida.')
}
```

- **Teste.** `@CT-009` (corpo cru) e as linhas "fuso sem minutos" e "segundo bissexto" do `@CT-004`.
- **Reproduzir.** `npm test`. Para ver o defeito antigo, troque o `if` acima por `if (false)` e rode: o `@CT-004` falha.

### 13.2 Nome só com espaços era gravado vazio

- **Problema.** `{"cliente":"   ","profissional":"  "}` passava no `minLength: 2` e o service gravava `""` depois do `trim()`.
- **Por quê.** O contrato dizia "pelo menos 2 caracteres", mas aceitava zero caracteres úteis.
- **Como funciona.** O schema exige 2 caracteres visíveis: `pattern: '^\\s*\\S.*\\S\\s*$'`.
- **Teste.** `@CT-004`, exemplos "cliente só com espaços" e "profissional só com espaços".

### 13.3 OpenAPI descrevia respostas erradas

- **Problema.** Todos os erros herdavam o exemplo de conflito: o `404` mostrava `HORARIO_INDISPONIVEL`.
- **Como funciona.** `esquemaDeErro(codigo, mensagem)` gera um exemplo por resposta. `npm run openapi:check` falha se `docs/openapi.json` ficar diferente do código.
- **Reproduzir.** `npm run openapi:gerar` e abra `docs/openapi.json`.

### 13.4 CT-003 agora prova que o horário foi liberado

O cancelamento já provava status e persistência. Faltava a parte da regra "cancelar libera o horário": o passo `o horário do profissional volta a ficar disponível` cria outra reserva no mesmo horário e espera `201`.

### 13.5 CT-002: o que dá (e o que não dá) para provar

A API não tem listagem, e não criei um endpoint só para os testes. Então "a segunda reserva não foi criada" é provado por **comportamento**: se a segunda existisse, cancelar a primeira não liberaria o horário. Receber `201` na nova tentativa prova que havia exatamente uma reserva ativa. É uma prova indireta, mas válida; o limite dela é não enxergar reservas com outro profissional ou outro horário, o que não é o objeto do teste.

### 13.6 Concorrência (`@CT-008`)

```ts
const respostas = await Promise.all([
  agendamentos.criar({ ...contexto.pedido, cliente: 'Cliente A' }),
  agendamentos.criar({ ...contexto.pedido, cliente: 'Cliente B' }),
])
```

Resultado esperado: um `201`, um `409 HORARIO_INDISPONIVEL`, e nenhuma segunda reserva confirmada.

**O que isto garante.** Na implementação atual (memória, um único processo Node), verificar o horário e salvar acontecem sem nenhuma pausa entre os dois (`criar` é síncrono). O Node só atende outra requisição quando a atual termina, então duas requisições nunca se intercalam no meio.

**O que isto NÃO garante.** Não prova segurança com várias instâncias da API nem com um banco real. Com PostgreSQL, "consultar e depois inserir" passa a ter uma pausa no meio (a ida ao banco) e duas instâncias podem passar pela checagem juntas. A proteção teria de estar no banco: um índice único parcial, por exemplo `CREATE UNIQUE INDEX ... ON agendamentos (profissional, inicio) WHERE status = 'confirmado'`, e o código tratar a violação (`23505`) como `409`. Isso não está implementado aqui e não foi testado.

### 13.7 Mutação: os testes realmente detectam defeitos?

Quebrei o código de propósito, uma mutação por vez, rodei a suíte e restaurei o original (nada disso foi publicado):

| Defeito injetado | Cenários que falharam |
| --- | --- |
| permitir conflito de horário | `@CT-002`, `@CT-007`, `@CT-008` |
| permitir cancelamento duplicado | `@CT-003` |
| não normalizar o fuso para UTC | `@CT-007` |
| cancelar não libera o horário | `@CT-002`, `@CT-003`, `@CT-008` |
| aceitar nome só com espaços | `@CT-004` (2 exemplos) |
| verificar e salvar separados por uma pausa de 1 ms ou mais (corrida) | `@CT-008` (9 de 9 execuções) |

Um limite honesto: com uma pausa mínima (`setImmediate`, sem tempo real) o `@CT-008` **não** detectou a corrida, porque a primeira requisição terminava antes da segunda chegar ao servidor. O teste detecta janelas de corrida a partir de cerca de 1 ms, que é o caso de uma consulta a banco. Ele não é uma prova de ausência de corridas.

Como repetir uma mutação: edite o service (por exemplo, troque a condição do conflito por `if (false as boolean)`), rode `npm test`, veja quais cenários falham e volte com `git checkout -- src`.

## Exercícios

**Exercício 1: nova regra no service (API + teste).** Um profissional não pode ter mais de 3 agendamentos confirmados no mesmo dia. Implemente em `agendamentos.service.ts` (o repository precisará de um método para contar) e responda `409` com o código `LIMITE_DIARIO_ATINGIDO`. Escreva o cenário `@CT-008` na feature, com o passo novo. Dica: use `criarPedidoUnico` e o mesmo profissional em horários diferentes.

**Exercício 2: novo endpoint.** Crie `GET /api/v1/agendamentos?profissional=...` que lista os agendamentos confirmados de um profissional. Passe pelas cinco camadas: schema (com a documentação), rota, controller, service e repository. Depois rode `npm run openapi:gerar` e veja o diff de `docs/openapi.json`. Adicione o método ao cliente da API dos testes e um cenário `@CT-009`.

**Exercício 3: encontre um defeito de propósito.** Em uma cópia local do service, quebre uma regra (por exemplo, troque `<=` por `<` na checagem de horário no passado) e rode `npm test`. Responda: qual cenário falhou? Ele realmente cobre o limite? Se nenhum falhou, **você achou uma lacuna de teste**: escreva o cenário que faltava, confirme que ele falha com o defeito e passa sem ele.

# Defeitos corrigidos na revisão e como prová-los

Cada item segue o mesmo roteiro: problema, por quê, como funciona agora, qual teste prova, como reproduzir.

### 1 JSON malformado e datas estranhas devolviam 500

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

### 2 Nome só com espaços era gravado vazio

- **Problema.** `{"cliente":"   ","profissional":"  "}` passava no `minLength: 2` e o service gravava `""` depois do `trim()`.
- **Por quê.** O contrato dizia "pelo menos 2 caracteres", mas aceitava zero caracteres úteis.
- **Como funciona.** O schema exige 2 caracteres visíveis: `pattern: '^\\s*\\S.*\\S\\s*$'`.
- **Teste.** `@CT-004`, exemplos "cliente só com espaços" e "profissional só com espaços".

### 3 OpenAPI descrevia respostas erradas

- **Problema.** Todos os erros herdavam o exemplo de conflito: o `404` mostrava `HORARIO_INDISPONIVEL`.
- **Como funciona.** `esquemaDeErro(codigo, mensagem)` gera um exemplo por resposta. `npm run openapi:check` falha se `docs/openapi.json` ficar diferente do código.
- **Reproduzir.** `npm run openapi:gerar` e abra `docs/openapi.json`.

### 4 CT-003 agora prova que o horário foi liberado

O cancelamento já provava status e persistência. Faltava a parte da regra "cancelar libera o horário": o passo `o horário do profissional volta a ficar disponível` cria outra reserva no mesmo horário e espera `201`.

### 5 CT-002: o que dá (e o que não dá) para provar

A API não tem listagem, e não criei um endpoint só para os testes. Então "a segunda reserva não foi criada" é provado por **comportamento**: se a segunda existisse, cancelar a primeira não liberaria o horário. Receber `201` na nova tentativa prova que havia exatamente uma reserva ativa. É uma prova indireta, mas válida; o limite dela é não enxergar reservas com outro profissional ou outro horário, o que não é o objeto do teste.

A concorrência e a mutação, que também fazem parte da revisão, têm capítulos próprios: [15](15-concorrencia.md) e [16](16-mutacao.md).

---
[← Índice do guia](../APRENDENDO-API-E-TESTES.md)

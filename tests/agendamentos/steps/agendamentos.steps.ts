import { expect } from '@playwright/test'
import { Dado, Entao, Quando } from '../../fixtures/contexto.js'
import { criarPedidoInvalido, escreverNoFusoBrasil, type ProblemaDoPedido } from '../../utils/dados.js'
import { esperarErro, esperarFormatoDeAgendamento } from '../../utils/validacoes.js'

// ---------- Dado ----------

Dado('que existe um horário disponível para um profissional', async () => {
  // Nada a criar: o pedido único da fixture já é um horário que ninguém reservou.
})

Dado('que existe um agendamento confirmado para um profissional', async ({ agendamentos, contexto }) => {
  const resposta = await agendamentos.criar(contexto.pedido)
  expect(resposta.status(), 'a preparação do cenário precisa criar o agendamento').toBe(201)
  contexto.primeiro = await resposta.json()
})

// ---------- Quando ----------

Quando('o cliente solicita um agendamento válido para esse horário', async ({ agendamentos, contexto }) => {
  contexto.resposta = await agendamentos.criar(contexto.pedido)
  contexto.corpo = await contexto.resposta.json()
})

Quando('outro cliente tenta reservar o mesmo horário e o mesmo profissional', async ({ agendamentos, contexto }) => {
  contexto.resposta = await agendamentos.criar({ ...contexto.pedido, cliente: 'João Pereira' })
  contexto.corpo = await contexto.resposta.json()
})

Quando('o cliente solicita o cancelamento', async ({ agendamentos, contexto }) => {
  contexto.resposta = await agendamentos.cancelar(contexto.primeiro!.id)
  contexto.corpo = await contexto.resposta.json()
})

Quando('o cliente solicita o cancelamento novamente', async ({ agendamentos, contexto }) => {
  contexto.resposta = await agendamentos.cancelar(contexto.primeiro!.id)
  contexto.corpo = await contexto.resposta.json()
})

Quando('o cliente envia um agendamento com o problema {string}', async ({ agendamentos, contexto }, problema: string) => {
  contexto.resposta = await agendamentos.criar(criarPedidoInvalido(contexto.pedido, problema as ProblemaDoPedido))
})

Quando('outro cliente tenta reservar o mesmo instante escrito no fuso -03:00', async ({ agendamentos, contexto }) => {
  contexto.resposta = await agendamentos.criar({ ...contexto.pedido, cliente: 'João Pereira', inicio: escreverNoFusoBrasil(contexto.pedido.inicio) })
})

Quando('o cliente consulta um identificador que nunca foi criado', async ({ agendamentos, contexto }) => {
  contexto.resposta = await agendamentos.consultar('3f1c2a9e-6b1d-4a8e-9f0a-2d7c5b8e1a44')
})

Quando('o cliente solicita um agendamento para um horário que já passou', async ({ agendamentos, contexto }) => {
  contexto.resposta = await agendamentos.criar({ ...contexto.pedido, inicio: '2020-01-01T10:00:00.000Z' })
})

// ---------- Então ----------

Entao('a API responde com status {int}', async ({ contexto }, status: number) => {
  expect(contexto.resposta!.status()).toBe(status)
})

Entao('a API responde com status {int} e o código {string}', async ({ contexto }, status: number, codigo: string) => {
  await esperarErro(contexto.resposta!, status, codigo)
})

Entao('o agendamento recebe um identificador', async ({ contexto }) => {
  esperarFormatoDeAgendamento(contexto.corpo)
})

Entao('os dados retornados correspondem à solicitação', async ({ contexto }) => {
  expect(contexto.corpo).toMatchObject({ ...contexto.pedido, status: 'confirmado' })
})

Entao('o agendamento pode ser consultado depois', async ({ agendamentos, contexto }) => {
  const consulta = await agendamentos.consultar(contexto.corpo.id)
  expect(consulta.status()).toBe(200)
  expect(await consulta.json()).toEqual(contexto.corpo)
})

Entao('o primeiro agendamento permanece íntegro', async ({ agendamentos, contexto }) => {
  const consulta = await agendamentos.consultar(contexto.primeiro!.id)
  expect(consulta.status()).toBe(200)
  expect(await consulta.json()).toEqual(contexto.primeiro)
})

// A API não tem listagem. A prova de que nada foi criado é indireta: se a segunda reserva
// existisse, o horário continuaria ocupado depois de cancelar a primeira.
Entao('a segunda reserva não foi criada', async ({ agendamentos, contexto }) => {
  const cancelamento = await agendamentos.cancelar(contexto.primeiro!.id)
  expect(cancelamento.status()).toBe(200)
  const novaTentativa = await agendamentos.criar({ ...contexto.pedido, cliente: 'Ana Lima' })
  expect(novaTentativa.status(), 'horário deveria estar livre: só havia um agendamento ativo').toBe(201)
})

Entao('o status do agendamento é {string}', async ({ contexto }, status: string) => {
  expect(contexto.corpo.status).toBe(status)
  expect(typeof contexto.corpo.canceladoEm).toBe('string')
})

Entao('a consulta posterior confirma o cancelamento', async ({ agendamentos, contexto }) => {
  const consulta = await agendamentos.consultar(contexto.primeiro!.id)
  expect((await consulta.json()).status).toBe('cancelado')
})

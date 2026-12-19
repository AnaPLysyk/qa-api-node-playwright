import { expect } from '@playwright/test'
import type { AgendamentoRecebido, ClienteDeAgendamentos } from '../api/agendamentos.client.js'
import { Dado, Entao, Quando, type Contexto } from '../../fixtures/contexto.js'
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

Quando('o cliente envia um agendamento com nome de {int} caracteres', async ({ agendamentos, contexto }, tamanho: number) => {
  contexto.resposta = await agendamentos.criar({ ...contexto.pedido, cliente: 'A'.repeat(tamanho) })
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
  const consulta = await agendamentos.consultar(contexto.corpo!.id as string)
  expect(consulta.status()).toBe(200)
  expect(await consulta.json()).toEqual(contexto.corpo)
})

Entao('o primeiro agendamento permanece íntegro', async ({ agendamentos, contexto }) => {
  const consulta = await agendamentos.consultar(contexto.primeiro!.id)
  expect(consulta.status()).toBe(200)
  expect(await consulta.json()).toEqual(contexto.primeiro)
})

// A API não tem listagem (e não criamos uma só para os testes). Por isso a prova é por
// comportamento observável: se a segunda reserva tivesse sido criada, o horário continuaria
// ocupado depois de cancelar a primeira. Horário livre = havia exatamente uma reserva ativa.
Entao('a segunda reserva não foi criada', async ({ agendamentos, contexto }) => {
  await esperarHorarioLivreAposCancelar(agendamentos, contexto)
})

Entao('o status do agendamento é {string}', async ({ contexto }, status: string) => {
  expect(contexto.corpo!.status).toBe(status)
  expect(contexto.corpo!.canceladoEm, 'cancelado precisa informar quando').toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  expect(contexto.corpo!.id).toBe(contexto.primeiro!.id)
})

Entao('a consulta posterior confirma o cancelamento', async ({ agendamentos, contexto }) => {
  const consulta = await agendamentos.consultar(contexto.primeiro!.id)
  expect(consulta.status()).toBe(200)
  const persistido = (await consulta.json()) as Record<string, unknown>
  expect(persistido).toEqual(contexto.corpo)
  expect(persistido.status).toBe('cancelado')
})

// Cancelar libera o horário: o mesmo profissional e o mesmo instante podem ser reservados de novo.
Entao('o horário do profissional volta a ficar disponível', async ({ agendamentos, contexto }) => {
  const nova = await agendamentos.criar({ ...contexto.pedido, cliente: 'Ana Lima' })
  expect(nova.status(), 'o horário deveria estar livre depois do cancelamento').toBe(201)
  expect(((await nova.json()) as AgendamentoRecebido).id).not.toBe(contexto.primeiro!.id)
})

// ---------- Concorrência ----------

// Promise.all dispara todas as requisições juntas; as N estão "em voo" ao mesmo tempo no servidor.
// N=20 (e não 2) aumenta a chance de uma janela de corrida entre "checar" e "salvar" ser atravessada.
Quando('{int} clientes solicitam ao mesmo tempo o mesmo horário e o mesmo profissional', async ({ agendamentos, contexto }, quantidade: number) => {
  const respostas = await Promise.all(
    Array.from({ length: quantidade }, (_, i) => agendamentos.criar({ ...contexto.pedido, cliente: `Cliente ${i + 1}` })),
  )
  contexto.simultaneas = await Promise.all(
    respostas.map(async (r) => ({ status: r.status(), corpo: (await r.json()) as Record<string, unknown> })),
  )
})

Entao('apenas uma solicitação é aceita com status 201', async ({ contexto }) => {
  const aceitas = contexto.simultaneas!.filter((r) => r.status === 201)
  expect(aceitas, 'exatamente uma solicitação deve ser aceita').toHaveLength(1)
  esperarFormatoDeAgendamento(aceitas[0].corpo)
  contexto.primeiro = aceitas[0].corpo as AgendamentoRecebido
})

Entao('as outras {int} solicitações recebem status 409 e o código {string}', async ({ contexto }, quantidade: number, codigo: string) => {
  const recusadas = contexto.simultaneas!.filter((r) => r.status !== 201)
  expect(recusadas, 'todas as demais devem ser recusadas').toHaveLength(quantidade)
  for (const recusada of recusadas) {
    expect(recusada.status).toBe(409)
    expect(recusada.corpo.codigo).toBe(codigo)
    expect(recusada.corpo.id, 'a recusada não pode devolver agendamento').toBeUndefined()
  }
})

// Mesma prova indireta do CT-002: se duas reservas tivessem ficado confirmadas, cancelar a aceita
// não liberaria o horário.
Entao('não existem duas reservas confirmadas para esse horário', async ({ agendamentos, contexto }) => {
  await esperarHorarioLivreAposCancelar(agendamentos, contexto)
})

// ---------- Corpo cru ----------

Quando('o cliente envia o corpo {string} com o tipo de conteúdo {string}', async ({ agendamentos, contexto }, corpo: string, tipo: string) => {
  contexto.resposta = await agendamentos.criarComCorpoBruto(corpo, tipo || undefined)
})

// ---------- Apoio ----------

// Cancela a reserva aceita e prova que o horário ficou livre: se houvesse outra confirmada, o POST daria 409.
async function esperarHorarioLivreAposCancelar(agendamentos: ClienteDeAgendamentos, contexto: Contexto) {
  const cancelamento = await agendamentos.cancelar(contexto.primeiro!.id)
  expect(cancelamento.status()).toBe(200)
  const novaTentativa = await agendamentos.criar({ ...contexto.pedido, cliente: 'Ana Lima' })
  expect(novaTentativa.status(), 'horário deveria estar livre: só havia um agendamento ativo').toBe(201)
}

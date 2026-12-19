import type { APIResponse } from '@playwright/test'
import { createBdd, test as base } from 'playwright-bdd'
import { ClienteDeAgendamentos, type AgendamentoRecebido, type PedidoDeAgendamento } from '../agendamentos/api/agendamentos.client.js'
import { criarPedidoUnico } from '../utils/dados.js'

// "Memória" de um cenário: o que um passo guarda para o passo seguinte conferir.
// Cada cenário ganha a sua, vazia, então nada vaza de um cenário para outro.
export type Contexto = {
  pedido: PedidoDeAgendamento
  primeiro?: AgendamentoRecebido   // agendamento criado na preparação ("Dado que existe...")
  resposta?: APIResponse           // última resposta recebida
  corpo?: Record<string, unknown>  // corpo JSON dessa resposta
  simultaneas?: Array<{ status: number; corpo: Record<string, unknown> }>  // respostas do cenário de concorrência
}

type Fixtures = { agendamentos: ClienteDeAgendamentos; contexto: Contexto }

export const test = base.extend<Fixtures>({
  agendamentos: async ({ request }, use) => {
    const cliente = new ClienteDeAgendamentos(request)
    await use(cliente)
    // Depois do cenário (passou ou falhou), anexa ao relatório tudo que foi enviado e recebido.
    await test.info().attach('evidencia-http.json', {
      body: JSON.stringify(cliente.registro, null, 2),
      contentType: 'application/json',
    })
  },
  contexto: async ({}, use) => { await use({ pedido: criarPedidoUnico() }) },
})

// Os passos usam estes nomes em português.
export const { Given: Dado, When: Quando, Then: Entao } = createBdd(test)

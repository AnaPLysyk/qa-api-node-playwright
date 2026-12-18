import type { APIRequestContext, APIResponse } from '@playwright/test'

export type PedidoDeAgendamento = { cliente: string; profissional: string; inicio: string }

// O que cada chamada enviou e recebeu. Vira anexo do relatório (a "evidência" do cenário).
export type RegistroHttp = { chamada: string; enviado?: unknown; status: number; recebido: unknown }

// Único lugar dos testes que sabe montar requisições HTTP para esta API.
// Os steps pedem "criar", "consultar", "cancelar" e não conhecem URL nem verbo.
export class ClienteDeAgendamentos {
  readonly registro: RegistroHttp[] = []

  constructor(private readonly request: APIRequestContext) {}

  // `corpo` aceita qualquer coisa de propósito: os cenários negativos mandam dados inválidos.
  criar(corpo: unknown) {
    return this.registrar('POST /api/v1/agendamentos', this.request.post('/api/v1/agendamentos', { data: corpo as object }), corpo)
  }

  consultar(id: string) {
    return this.registrar(`GET /api/v1/agendamentos/${id}`, this.request.get(`/api/v1/agendamentos/${id}`))
  }

  cancelar(id: string) {
    return this.registrar(`POST /api/v1/agendamentos/${id}/cancelamento`, this.request.post(`/api/v1/agendamentos/${id}/cancelamento`))
  }

  private async registrar(chamada: string, pendente: Promise<APIResponse>, enviado?: unknown) {
    const resposta = await pendente
    const texto = await resposta.text()
    this.registro.push({ chamada, enviado, status: resposta.status(), recebido: texto ? JSON.parse(texto) : null })
    return resposta
  }
}

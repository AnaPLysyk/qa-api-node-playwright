import type { APIRequestContext, APIResponse } from '@playwright/test'

export type PedidoDeAgendamento = { cliente: string; profissional: string; inicio: string }

// Contrato de resposta de um agendamento, escrito aqui de propósito (e não importado de src/):
// o teste confere a API de fora, como um consumidor faria.
export type AgendamentoRecebido = {
  id: string
  cliente: string
  profissional: string
  inicio: string
  status: 'confirmado' | 'cancelado'
  criadoEm: string
  canceladoEm?: string
}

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

  // Envia o corpo exatamente como está (texto cru, em Buffer: com string o Playwright reserializa como JSON), para os cenários de JSON malformado
  // e de Content-Type errado, que o `criar` não consegue produzir porque serializa objetos.
  criarComCorpoBruto(texto: string, contentType?: string) {
    const headers = contentType ? { 'content-type': contentType } : undefined
    return this.registrar('POST /api/v1/agendamentos (corpo cru)', this.request.post('/api/v1/agendamentos', { data: Buffer.from(texto), headers }), texto)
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
    this.registro.push({ chamada, enviado, status: resposta.status(), recebido: texto ? (JSON.parse(texto) as unknown) : null })
    return resposta
  }
}

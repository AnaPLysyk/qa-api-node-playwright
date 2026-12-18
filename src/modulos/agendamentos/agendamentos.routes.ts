import type { FastifyInstance } from 'fastify'
import { criarControladorDeAgendamentos } from './agendamentos.controller.js'
import { rotaCancelarAgendamento, rotaConsultarAgendamento, rotaCriarAgendamento } from './agendamentos.schema.js'
import type { ServicoDeAgendamentos } from './agendamentos.service.js'

// Só o mapa do módulo: método + caminho + schema + quem atende. É o primeiro arquivo para ler
// quando se quer saber "que endpoints existem?".
export function registrarRotasDeAgendamentos(app: FastifyInstance, servico: ServicoDeAgendamentos) {
  const controlador = criarControladorDeAgendamentos(servico)

  app.post('/api/v1/agendamentos', { schema: rotaCriarAgendamento }, controlador.criar)
  app.get('/api/v1/agendamentos/:id', { schema: rotaConsultarAgendamento }, controlador.consultar)
  app.post('/api/v1/agendamentos/:id/cancelamento', { schema: rotaCancelarAgendamento }, controlador.cancelar)
}

import type { FastifyReply, FastifyRequest } from 'fastify'
import type { NovoAgendamento } from './agendamentos.repository.js'
import type { ServicoDeAgendamentos } from './agendamentos.service.js'

// O controller é a ponta HTTP: lê a requisição, chama o service e escolhe o status da resposta.
// Quando o service lança ErroDeNegocio, o tratador de erros (compartilhado/erros) monta a resposta.
export function criarControladorDeAgendamentos(servico: ServicoDeAgendamentos) {
  return {
    criar(requisicao: FastifyRequest<{ Body: NovoAgendamento }>, resposta: FastifyReply) {
      const agendamento = servico.criar(requisicao.body)
      return resposta.status(201).send(agendamento)
    },

    consultar(requisicao: FastifyRequest<{ Params: { id: string } }>, resposta: FastifyReply) {
      return resposta.status(200).send(servico.consultar(requisicao.params.id))
    },

    cancelar(requisicao: FastifyRequest<{ Params: { id: string } }>, resposta: FastifyReply) {
      return resposta.status(200).send(servico.cancelar(requisicao.params.id))
    },
  }
}

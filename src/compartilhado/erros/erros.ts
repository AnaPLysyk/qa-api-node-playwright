import type { FastifyInstance } from 'fastify'

// Erro que o serviço lança quando uma regra de negócio é violada.
// Ele carrega o status HTTP e um código estável, que os testes e o cliente da API podem conferir
// sem depender do texto da mensagem.
export class ErroDeNegocio extends Error {
  constructor(
    public readonly status: number,
    public readonly codigo: string,
    mensagem: string,
  ) {
    super(mensagem)
  }
}

// Formato único de erro da API. Reaproveitado no Swagger de todas as rotas.
export const esquemaDeErro = {
  type: 'object',
  required: ['codigo', 'mensagem'],
  properties: {
    codigo: { type: 'string', examples: ['HORARIO_INDISPONIVEL'] },
    mensagem: { type: 'string', examples: ['O profissional já tem um agendamento confirmado nesse horário.'] },
    detalhes: { type: 'array', items: { type: 'string' } },
  },
} as const

// Traduz qualquer erro em uma resposta no formato acima.
// Fica aqui, em um lugar só, para as rotas não repetirem try/catch.
export function registrarTratadorDeErros(app: FastifyInstance) {
  app.setErrorHandler((erro: any, _requisicao, resposta) => {
    if (erro instanceof ErroDeNegocio) {
      return resposta.status(erro.status).send({ codigo: erro.codigo, mensagem: erro.message })
    }
    if (erro.validation) {
      // O Fastify já validou o corpo/parâmetros contra o schema da rota antes de chamar o controller.
      return resposta.status(400).send({
        codigo: 'DADOS_INVALIDOS',
        mensagem: 'Os dados enviados não são válidos.',
        detalhes: erro.validation.map((v: any) => `${v.instancePath || '/'} ${v.message}`.trim()),
      })
    }
    app.log.error(erro)
    return resposta.status(500).send({ codigo: 'ERRO_INTERNO', mensagem: 'Erro inesperado no servidor.' })
  })

  app.setNotFoundHandler((_requisicao, resposta) => {
    resposta.status(404).send({ codigo: 'ROTA_NAO_ENCONTRADA', mensagem: 'Essa rota não existe.' })
  })
}

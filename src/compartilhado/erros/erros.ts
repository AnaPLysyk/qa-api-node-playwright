import type { FastifyError, FastifyInstance } from 'fastify'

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

// Formato único de erro da API. Cada rota documenta o código e a mensagem que de fato devolve
// (antes, todas herdavam o exemplo de conflito, e o Swagger descrevia respostas que não existem).
export function esquemaDeErro(codigo: string, mensagem: string) {
  return {
    type: 'object',
    required: ['codigo', 'mensagem'],
    properties: {
      codigo: { type: 'string', examples: [codigo] },
      mensagem: { type: 'string', examples: [mensagem] },
      detalhes: { type: 'array', items: { type: 'string' } },
    },
  } as const
}

// Erros 4xx que o próprio Fastify gera antes de chegar à rota (JSON malformado, corpo vazio,
// Content-Type não suportado). Sem este mapa eles caíam no 500, que significaria "falha do servidor".
const CODIGO_POR_STATUS: Record<number, string> = {
  400: 'REQUISICAO_INVALIDA',
  413: 'CORPO_MUITO_GRANDE',
  415: 'TIPO_DE_CONTEUDO_NAO_SUPORTADO',
}

// Traduz qualquer erro em uma resposta no formato acima.
// Fica aqui, em um lugar só, para as rotas não repetirem try/catch.
export function registrarTratadorDeErros(app: FastifyInstance) {
  app.setErrorHandler((erro: FastifyError | ErroDeNegocio, _requisicao, resposta) => {
    if (erro instanceof ErroDeNegocio) {
      return resposta.status(erro.status).send({ codigo: erro.codigo, mensagem: erro.message })
    }
    if ('validation' in erro && erro.validation) {
      // O Fastify já validou o corpo/parâmetros contra o schema da rota antes de chamar o controller.
      return resposta.status(400).send({
        codigo: 'DADOS_INVALIDOS',
        mensagem: 'Os dados enviados não são válidos.',
        detalhes: erro.validation.map((v) => `${v.instancePath || '/'} ${v.message}`.trim()),
      })
    }
    const status = 'statusCode' in erro ? erro.statusCode : undefined
    if (status && status >= 400 && status < 500) {
      return resposta.status(status).send({ codigo: CODIGO_POR_STATUS[status] ?? 'REQUISICAO_INVALIDA', mensagem: 'A requisição não pôde ser processada.' })
    }
    app.log.error(erro)
    return resposta.status(500).send({ codigo: 'ERRO_INTERNO', mensagem: 'Erro inesperado no servidor.' })
  })

  app.setNotFoundHandler((_requisicao, resposta) => {
    resposta.status(404).send({ codigo: 'ROTA_NAO_ENCONTRADA', mensagem: 'Essa rota não existe.' })
  })
}

import { esquemaDeErro } from '../../compartilhado/erros/erros.js'

// Os schemas têm dois papéis: o Fastify os usa para VALIDAR a entrada (400 automático)
// e o plugin do Swagger os usa para DOCUMENTAR a rota. Uma definição só, sem divergência.

// Nome com pelo menos 2 caracteres visíveis; "   " passava no minLength e era gravado vazio.
const nome = { type: 'string', minLength: 2, maxLength: 80, pattern: String.raw`^\s*\S.*\S\s*$` } as const

const exemploDeAgendamento = {
  id: '3f1c2a9e-6b1d-4a8e-9f0a-2d7c5b8e1a44',
  cliente: 'Maria Souza',
  profissional: 'Dra. Helena Prado',
  inicio: '2030-05-10T13:00:00.000Z',
  status: 'confirmado',
  criadoEm: '2030-05-01T12:00:00.000Z',
}

export const esquemaDeAgendamento = {
  type: 'object',
  required: ['id', 'cliente', 'profissional', 'inicio', 'status', 'criadoEm'],
  properties: {
    id: { type: 'string', format: 'uuid' },
    cliente: { type: 'string' },
    profissional: { type: 'string' },
    inicio: { type: 'string', format: 'date-time', description: 'Início do atendimento em UTC.' },
    status: { type: 'string', enum: ['confirmado', 'cancelado'] },
    criadoEm: { type: 'string', format: 'date-time' },
    canceladoEm: { type: 'string', format: 'date-time', description: 'Só existe depois do cancelamento.' },
  },
  examples: [exemploDeAgendamento],
} as const

export const rotaCriarAgendamento = {
  tags: ['Agendamentos'],
  summary: 'Cria um agendamento',
  description:
    'Reserva um horário para um profissional. Não exige autenticação (esta versão não tem login). ' +
    'Falha com 409 se o profissional já tem um agendamento confirmado exatamente nesse horário.',
  body: {
    type: 'object',
    required: ['cliente', 'profissional', 'inicio'],
    additionalProperties: false,
    properties: {
      cliente: nome,
      profissional: nome,
      inicio: { type: 'string', format: 'date-time', description: 'Data e hora no formato ISO 8601. Precisa estar no futuro.' },
    },
    examples: [{ cliente: 'Maria Souza', profissional: 'Dra. Helena Prado', inicio: '2030-05-10T13:00:00.000Z' }],
  },
  response: {
    201: { description: 'Agendamento criado.', ...esquemaDeAgendamento },
    400: { description: 'Dados inválidos (campo ausente, vazio ou data mal formatada) ou corpo que não é JSON.', ...esquemaDeErro('DADOS_INVALIDOS', 'Os dados enviados não são válidos.') },
    415: { description: 'Corpo enviado sem Content-Type. Com um Content-Type não JSON que o servidor aceita ler (por exemplo text/plain), a resposta é 400 DADOS_INVALIDOS.', ...esquemaDeErro('TIPO_DE_CONTEUDO_NAO_SUPORTADO', 'A requisição não pôde ser processada.') },
    409: { description: 'Horário já ocupado para esse profissional.', ...esquemaDeErro('HORARIO_INDISPONIVEL', 'O profissional já tem um agendamento confirmado nesse horário.') },
    422: { description: 'Horário no passado.', ...esquemaDeErro('HORARIO_NO_PASSADO', 'O horário precisa estar no futuro.') },
  },
} as const

const parametroId = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'string', format: 'uuid', description: 'Identificador devolvido na criação.' } },
} as const

export const rotaConsultarAgendamento = {
  tags: ['Agendamentos'],
  summary: 'Consulta um agendamento pelo identificador',
  description: 'Não exige autenticação.',
  params: parametroId,
  response: {
    200: { description: 'Agendamento encontrado.', ...esquemaDeAgendamento },
    400: { description: 'Identificador que não é um UUID.', ...esquemaDeErro('DADOS_INVALIDOS', 'Os dados enviados não são válidos.') },
    404: { description: 'Não existe agendamento com esse identificador.', ...esquemaDeErro('AGENDAMENTO_NAO_ENCONTRADO', 'Não existe agendamento com esse identificador.') },
  },
} as const

export const rotaCancelarAgendamento = {
  tags: ['Agendamentos'],
  summary: 'Cancela um agendamento',
  description:
    'Muda o status para "cancelado" e libera o horário. Cancelar duas vezes não é silencioso: ' +
    'a segunda chamada responde 409 com o código AGENDAMENTO_JA_CANCELADO.',
  params: parametroId,
  response: {
    200: { description: 'Agendamento cancelado.', ...esquemaDeAgendamento },
    400: { description: 'Identificador que não é um UUID.', ...esquemaDeErro('DADOS_INVALIDOS', 'Os dados enviados não são válidos.') },
    404: { description: 'Não existe agendamento com esse identificador.', ...esquemaDeErro('AGENDAMENTO_NAO_ENCONTRADO', 'Não existe agendamento com esse identificador.') },
    409: { description: 'O agendamento já estava cancelado.', ...esquemaDeErro('AGENDAMENTO_JA_CANCELADO', 'Esse agendamento já foi cancelado.') },
  },
} as const

export const rotaSaude = {
  tags: ['Saúde'],
  summary: 'Verifica se a API está no ar',
  response: {
    200: {
      description: 'API respondendo.',
      type: 'object',
      properties: { status: { type: 'string', examples: ['ok'] } },
    },
  },
} as const

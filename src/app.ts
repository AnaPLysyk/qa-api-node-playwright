import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import Fastify from 'fastify'
import { registrarTratadorDeErros } from './compartilhado/erros/erros.js'
import { registrarRotasDeAgendamentos } from './modulos/agendamentos/agendamentos.routes.js'
import { RepositorioDeAgendamentos } from './modulos/agendamentos/agendamentos.repository.js'
import { rotaSaude } from './modulos/agendamentos/agendamentos.schema.js'
import { ServicoDeAgendamentos } from './modulos/agendamentos/agendamentos.service.js'

// Monta a aplicação sem abrir porta. Quem decide abrir a porta é o server.ts;
// separar os dois permite criar uma API nova e vazia sempre que precisar (por exemplo, para o contrato).
export async function criarApp() {
  const app = Fastify({
    logger: process.env.NODE_ENV !== 'test' && !process.env.SEM_LOG,
    // Por padrão o Fastify descarta campos extras em silêncio. Aqui queremos o 400.
    ajv: { customOptions: { removeAdditional: false, coerceTypes: false } },
  })

  await app.register(swagger, {
    openapi: {
      openapi: '3.0.3',
      info: {
        title: 'API de agendamentos (fictícia)',
        version: '1.0.0',
        description: 'Projeto de demonstração: criar, consultar e cancelar agendamentos. Dados em memória; nada é gravado em disco.',
      },
      tags: [
        { name: 'Agendamentos', description: 'Reservas de horário por profissional.' },
        { name: 'Saúde', description: 'Verificação de que a API está no ar.' },
      ],
    },
  })
  await app.register(swaggerUi, { routePrefix: '/docs' })

  registrarTratadorDeErros(app)

  // Montagem de baixo para cima: repository -> service -> rotas (que criam o controller).
  const repositorio = new RepositorioDeAgendamentos()
  const servico = new ServicoDeAgendamentos(repositorio)

  app.get('/api/v1/saude', { schema: rotaSaude }, async () => ({ status: 'ok' }))
  registrarRotasDeAgendamentos(app, servico)

  await app.ready()
  return app
}

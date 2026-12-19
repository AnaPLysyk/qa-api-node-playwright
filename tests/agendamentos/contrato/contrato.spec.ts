// Teste de contrato: a API real precisa se comportar como docs/openapi.json promete.
// Para cada operação e cada status documentado, provoca a resposta e valida o corpo contra o schema do contrato.
// Falha também se o contrato ganhar uma operação/status sem caso aqui, ou se a API responder um status não documentado.
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { expect, test, type APIRequestContext, type APIResponse } from '@playwright/test'
import { Ajv } from 'ajv'
import addFormatsModule from 'ajv-formats'
import { criarPedidoUnico, horarioFuturo } from '../../utils/dados.js'

type Operacao = { responses: Record<string, { content?: { 'application/json'?: { schema: object } } }> }
const contrato = JSON.parse(readFileSync(new URL('../../../docs/openapi.json', import.meta.url), 'utf8')) as { paths: Record<string, Record<string, Operacao>> }

const ajv = new Ajv({ strict: false })
;(addFormatsModule as unknown as (a: Ajv) => void)(ajv)

const BASE = '/api/v1'
const criar = (request: APIRequestContext, pedido = criarPedidoUnico()) => request.post(`${BASE}/agendamentos`, { data: pedido })

// Cada caso: operação do contrato, status esperado e como provocá-lo. Dados únicos por caso (testes independentes).
type Caso = { operacao: string; status: number; provocar: (request: APIRequestContext) => Promise<APIResponse> }
const casos: Caso[] = [
  { operacao: 'GET /api/v1/saude', status: 200, provocar: (r) => r.get(`${BASE}/saude`) },
  { operacao: 'POST /api/v1/agendamentos', status: 201, provocar: (r) => criar(r) },
  { operacao: 'POST /api/v1/agendamentos', status: 400, provocar: (r) => criar(r, { ...criarPedidoUnico(), cliente: undefined } as never) },
  { operacao: 'POST /api/v1/agendamentos', status: 409, provocar: async (r) => { const p = criarPedidoUnico(); await criar(r, p); return criar(r, p) } },
  { operacao: 'POST /api/v1/agendamentos', status: 415, // Corpo (Buffer) sem Content-Type: com text/plain a API responde 400, não 415.
    provocar: (r) => r.post(`${BASE}/agendamentos`, { data: Buffer.from('{}') }) },
  { operacao: 'POST /api/v1/agendamentos', status: 422, provocar: (r) => criar(r, criarPedidoUnico({ inicio: '2000-01-01T10:00:00.000Z' })) },
  { operacao: 'GET /api/v1/agendamentos/{id}', status: 200, provocar: async (r) => { const c = await (await criar(r)).json(); return r.get(`${BASE}/agendamentos/${c.id}`) } },
  { operacao: 'GET /api/v1/agendamentos/{id}', status: 400, provocar: (r) => r.get(`${BASE}/agendamentos/nao-e-uuid`) },
  { operacao: 'GET /api/v1/agendamentos/{id}', status: 404, provocar: (r) => r.get(`${BASE}/agendamentos/${randomUUID()}`) },
  { operacao: 'POST /api/v1/agendamentos/{id}/cancelamento', status: 200, provocar: async (r) => { const c = await (await criar(r)).json(); return r.post(`${BASE}/agendamentos/${c.id}/cancelamento`) } },
  { operacao: 'POST /api/v1/agendamentos/{id}/cancelamento', status: 400, provocar: (r) => r.post(`${BASE}/agendamentos/nao-e-uuid/cancelamento`) },
  { operacao: 'POST /api/v1/agendamentos/{id}/cancelamento', status: 404, provocar: (r) => r.post(`${BASE}/agendamentos/${randomUUID()}/cancelamento`) },
  { operacao: 'POST /api/v1/agendamentos/{id}/cancelamento', status: 409, provocar: async (r) => { const c = await (await criar(r, criarPedidoUnico({ inicio: horarioFuturo(40) }))).json(); await r.post(`${BASE}/agendamentos/${c.id}/cancelamento`); return r.post(`${BASE}/agendamentos/${c.id}/cancelamento`) } },
]

function operacoesDoContrato(): string[] {
  return Object.entries(contrato.paths).flatMap(([rota, metodos]) =>
    Object.entries(metodos).flatMap(([metodo, op]) => Object.keys(op.responses).map((s) => `${metodo.toUpperCase()} ${rota} ${s}`))).sort()
}

test('@CT-100 o contrato não tem operação nem status sem caso de teste', () => {
  const cobertos = casos.map((c) => `${c.operacao} ${c.status}`).sort()
  expect(cobertos).toEqual(operacoesDoContrato())
})

for (const caso of casos) {
  test(`@CT-101 ${caso.operacao} responde ${caso.status} conforme o contrato`, async ({ request }) => {
    const [metodo, rota] = caso.operacao.split(' ')
    const documentado = contrato.paths[rota][metodo.toLowerCase()].responses[String(caso.status)]
    const resposta = await caso.provocar(request)
    expect(resposta.status(), 'status devolvido pela API').toBe(caso.status)
    const schema = documentado.content?.['application/json']?.schema
    if (schema) {
      expect(resposta.headers()['content-type'] ?? '').toContain('application/json')
      const valido = ajv.compile(schema)
      const corpo = await resposta.json()
      expect(valido(corpo), `corpo fora do contrato: ${JSON.stringify(valido.errors)}`).toBe(true)
    }
  })
}

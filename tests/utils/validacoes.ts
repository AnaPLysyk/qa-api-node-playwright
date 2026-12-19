import { expect, type APIResponse } from '@playwright/test'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

// Confere o contrato completo de um agendamento: campos obrigatórios, tipos e que nada além do
// contrato é devolvido (um campo novo e inesperado quebra o teste, em vez de passar despercebido).
export function esperarFormatoDeAgendamento(corpo: Record<string, unknown> | undefined) {
  expect(corpo, 'a resposta precisa ter corpo').toBeDefined()
  const agendamento = corpo!
  expect(agendamento.id).toMatch(UUID)
  expect(['confirmado', 'cancelado']).toContain(agendamento.status)
  for (const campo of ['cliente', 'profissional', 'inicio', 'criadoEm']) {
    expect(typeof agendamento[campo], `campo ${campo}`).toBe('string')
  }
  // Datas sempre em UTC, com milissegundos: é o que permite comparar horários como texto.
  expect(agendamento.inicio).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  expect(agendamento.criadoEm).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  const permitidos = new Set(['id', 'cliente', 'profissional', 'inicio', 'status', 'criadoEm', 'canceladoEm'])
  expect(Object.keys(agendamento).filter((campo) => !permitidos.has(campo)), 'campos fora do contrato').toEqual([])
}

// Erros da API têm sempre o mesmo formato: { codigo, mensagem }. O código é o que se confere.
export async function esperarErro(resposta: APIResponse, status: number, codigo: string) {
  expect(resposta.status()).toBe(status)
  const corpo = (await resposta.json()) as Record<string, unknown>
  expect(corpo.codigo).toBe(codigo)
  expect(typeof corpo.mensagem).toBe('string')
  expect(corpo.id, 'uma resposta de erro não pode devolver agendamento').toBeUndefined()
}

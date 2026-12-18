import { expect, type APIResponse } from '@playwright/test'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

// Confere o formato completo do contrato de um agendamento (todos os campos obrigatórios).
export function esperarFormatoDeAgendamento(corpo: any) {
  expect(corpo.id).toMatch(UUID)
  expect(['confirmado', 'cancelado']).toContain(corpo.status)
  for (const campo of ['cliente', 'profissional', 'inicio', 'criadoEm']) {
    expect(typeof corpo[campo], `campo ${campo}`).toBe('string')
  }
}

// Erros da API têm sempre o mesmo formato: { codigo, mensagem }. O código é o que se confere.
export async function esperarErro(resposta: APIResponse, status: number, codigo: string) {
  expect(resposta.status()).toBe(status)
  const corpo = await resposta.json()
  expect(corpo.codigo).toBe(codigo)
  expect(typeof corpo.mensagem).toBe('string')
  expect(corpo.id, 'uma resposta de erro não pode devolver agendamento').toBeUndefined()
}

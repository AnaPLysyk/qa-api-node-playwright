import { randomUUID } from 'node:crypto'
import type { PedidoDeAgendamento } from '../agendamentos/api/agendamentos.client.js'

// Cada cenário recebe um profissional com nome único. É assim que os cenários não atrapalham
// uns aos outros mesmo rodando em paralelo contra o mesmo servidor.
export function criarPedidoUnico(sobrescrever: Partial<PedidoDeAgendamento> = {}): PedidoDeAgendamento {
  return {
    cliente: 'Maria Souza',
    profissional: `Profissional ${randomUUID().slice(0, 8)}`,
    inicio: horarioFuturo(),
    ...sobrescrever,
  }
}

// Data fixa em relação a "agora" (não a um ano escrito no código), para o teste não vencer com o tempo.
export function horarioFuturo(diasAFrente = 30): string {
  const data = new Date()
  data.setUTCDate(data.getUTCDate() + diasAFrente)
  data.setUTCHours(13, 0, 0, 0)
  return data.toISOString()
}

export type ProblemaDoPedido =
  | 'cliente ausente'
  | 'profissional ausente'
  | 'data mal formatada'
  | 'campo desconhecido'
  | 'cliente só com espaços'
  | 'profissional só com espaços'
  | 'fuso sem minutos'
  | 'segundo bissexto'

// Parte de um pedido válido e estraga exatamente uma coisa, para o teste provar qual validação funcionou.
export function criarPedidoInvalido(valido: PedidoDeAgendamento, problema: ProblemaDoPedido): unknown {
  switch (problema) {
    case 'cliente ausente': return { profissional: valido.profissional, inicio: valido.inicio }
    case 'profissional ausente': return { cliente: valido.cliente, inicio: valido.inicio }
    case 'data mal formatada': return { ...valido, inicio: 'amanhã às 10' }
    case 'campo desconhecido': return { ...valido, desconto: 50 }
    case 'cliente só com espaços': return { ...valido, cliente: '     ' }
    case 'profissional só com espaços': return { ...valido, profissional: '     ' }
    // Formatos que o validador aceita mas o JavaScript não entende: já derrubaram a API com 500.
    case 'fuso sem minutos': return { ...valido, inicio: '2031-01-01T10:00:00+03' }
    case 'segundo bissexto': return { ...valido, inicio: '2031-12-31T23:59:60Z' }
  }
}

// Mesmo instante, escrito com offset -03:00 (13:00Z vira 10:00-03:00).
export function escreverNoFusoBrasil(isoEmUtc: string): string {
  const tresHorasAntes = new Date(new Date(isoEmUtc).getTime() - 3 * 60 * 60 * 1000)
  return tresHorasAntes.toISOString().replace(/\.\d{3}Z$/, '-03:00')
}

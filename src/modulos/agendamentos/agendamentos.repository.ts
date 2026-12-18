import { randomUUID } from 'node:crypto'

export type StatusDoAgendamento = 'confirmado' | 'cancelado'

export type Agendamento = {
  id: string
  cliente: string
  profissional: string
  inicio: string
  status: StatusDoAgendamento
  criadoEm: string
  canceladoEm?: string
}

export type NovoAgendamento = Pick<Agendamento, 'cliente' | 'profissional' | 'inicio'>

// Persistência em memória: um Map dentro do objeto. Cada `new RepositorioDeAgendamentos()`
// começa vazio, e é isso que isola uma instância da API de outra.
// O repository só guarda e consulta; decidir se pode ou não agendar é trabalho do service.
//
// Os métodos são síncronos de propósito: "consultar se o horário está livre" e "salvar" acontecem
// no mesmo instante do Node, então duas requisições nunca se intercalam no meio. Com um banco de
// verdade isso deixa de valer e a proteção passa a ser um índice único no banco.
export class RepositorioDeAgendamentos {
  private readonly agendamentos = new Map<string, Agendamento>()

  salvar(novo: NovoAgendamento): Agendamento {
    const agendamento: Agendamento = {
      id: randomUUID(),
      ...novo,
      status: 'confirmado',
      criadoEm: new Date().toISOString(),
    }
    this.agendamentos.set(agendamento.id, agendamento)
    return agendamento
  }

  buscarPorId(id: string): Agendamento | undefined {
    return this.agendamentos.get(id)
  }

  buscarConfirmadoNoHorario(profissional: string, inicio: string): Agendamento | undefined {
    for (const agendamento of this.agendamentos.values()) {
      if (agendamento.status === 'confirmado' && agendamento.profissional === profissional && agendamento.inicio === inicio) {
        return agendamento
      }
    }
    return undefined
  }

  marcarComoCancelado(id: string): Agendamento | undefined {
    const agendamento = this.agendamentos.get(id)
    if (!agendamento) return undefined
    agendamento.status = 'cancelado'
    agendamento.canceladoEm = new Date().toISOString()
    return agendamento
  }
}

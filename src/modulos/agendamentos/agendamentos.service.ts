import { ErroDeNegocio } from '../../compartilhado/erros/erros.js'
import type { Agendamento, NovoAgendamento, RepositorioDeAgendamentos } from './agendamentos.repository.js'

// Aqui moram as regras de negócio. Nada de HTTP (request, reply, status): só entra dado e sai
// resultado ou ErroDeNegocio. Por isso esta classe poderia ser chamada por outro tipo de entrada.
export class ServicoDeAgendamentos {
  constructor(private readonly repositorio: RepositorioDeAgendamentos) {}

  criar(entrada: NovoAgendamento): Agendamento {
    // Normaliza o horário para UTC: "10:00-03:00" e "13:00Z" são o mesmo instante e devem conflitar.
    const inicio = new Date(entrada.inicio).toISOString()
    const profissional = entrada.profissional.trim()

    if (new Date(inicio).getTime() <= Date.now()) {
      throw new ErroDeNegocio(422, 'HORARIO_NO_PASSADO', 'O horário precisa estar no futuro.')
    }
    if (this.repositorio.buscarConfirmadoNoHorario(profissional, inicio)) {
      throw new ErroDeNegocio(409, 'HORARIO_INDISPONIVEL', 'O profissional já tem um agendamento confirmado nesse horário.')
    }
    return this.repositorio.salvar({ cliente: entrada.cliente.trim(), profissional, inicio })
  }

  consultar(id: string): Agendamento {
    const agendamento = this.repositorio.buscarPorId(id)
    if (!agendamento) throw naoEncontrado()
    return agendamento
  }

  cancelar(id: string): Agendamento {
    const agendamento = this.consultar(id)
    if (agendamento.status === 'cancelado') {
      throw new ErroDeNegocio(409, 'AGENDAMENTO_JA_CANCELADO', 'Esse agendamento já foi cancelado.')
    }
    return this.repositorio.marcarComoCancelado(id)!
  }
}

function naoEncontrado() {
  return new ErroDeNegocio(404, 'AGENDAMENTO_NAO_ENCONTRADO', 'Não existe agendamento com esse identificador.')
}

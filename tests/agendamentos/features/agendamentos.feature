# language: pt
# Módulo: agendamentos · Tipo: API
Funcionalidade: Agendamentos
  Como cliente de uma clínica fictícia
  Quero reservar, consultar e cancelar horários com um profissional
  Para não perder atendimento nem ter dois clientes no mesmo horário

  Regras:
    - Um profissional não pode ter dois agendamentos confirmados no mesmo horário.
    - Cancelar libera o horário e muda o status para "cancelado".
    - Cancelar duas vezes é recusado com 409 (AGENDAMENTO_JA_CANCELADO).

  @CT-001
  Cenário: Criar agendamento
    Dado que existe um horário disponível para um profissional
    Quando o cliente solicita um agendamento válido para esse horário
    Então a API responde com status 201
    E o agendamento recebe um identificador
    E os dados retornados correspondem à solicitação
    E o agendamento pode ser consultado depois

  @CT-002
  Cenário: Impedir conflito de horário
    Dado que existe um agendamento confirmado para um profissional
    Quando outro cliente tenta reservar o mesmo horário e o mesmo profissional
    Então a API responde com status 409 e o código "HORARIO_INDISPONIVEL"
    E o primeiro agendamento permanece íntegro
    E a segunda reserva não foi criada

  @CT-003
  Cenário: Cancelar agendamento
    Dado que existe um agendamento confirmado para um profissional
    Quando o cliente solicita o cancelamento
    Então a API responde com status 200
    E o status do agendamento é "cancelado"
    E a consulta posterior confirma o cancelamento
    Quando o cliente solicita o cancelamento novamente
    Então a API responde com status 409 e o código "AGENDAMENTO_JA_CANCELADO"

  # Cenários extras, além dos três pedidos: cobrem validação e consulta inexistente.
  @CT-004
  Esquema do Cenário: Recusar dados inválidos
    Dado que existe um horário disponível para um profissional
    Quando o cliente envia um agendamento com o problema "<problema>"
    Então a API responde com status 400 e o código "DADOS_INVALIDOS"

    Exemplos:
      | problema             |
      | cliente ausente      |
      | profissional ausente |
      | data mal formatada   |
      | campo desconhecido   |

  @CT-005
  Cenário: Consultar agendamento que não existe
    Quando o cliente consulta um identificador que nunca foi criado
    Então a API responde com status 404 e o código "AGENDAMENTO_NAO_ENCONTRADO"

  @CT-006
  Cenário: Recusar horário no passado
    Quando o cliente solicita um agendamento para um horário que já passou
    Então a API responde com status 422 e o código "HORARIO_NO_PASSADO"

  @CT-007
  Cenário: Impedir conflito mesmo com o horário escrito em outro fuso
    Dado que existe um agendamento confirmado para um profissional
    Quando outro cliente tenta reservar o mesmo instante escrito no fuso -03:00
    Então a API responde com status 409 e o código "HORARIO_INDISPONIVEL"

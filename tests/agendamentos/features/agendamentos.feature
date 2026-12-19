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
    E o horário do profissional volta a ficar disponível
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
      | cliente só com espaços      |
      | profissional só com espaços |
      | fuso sem minutos     |
      | segundo bissexto     |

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

  # Duas solicitações disparadas ao mesmo tempo para o mesmo profissional e horário.
  # Vale para esta API em memória, num único processo Node (ver APRENDENDO-API-E-TESTES.md).
  @CT-008
  Cenário: Solicitações simultâneas para o mesmo horário
    Dado que existe um horário disponível para um profissional
    Quando 20 clientes solicitam ao mesmo tempo o mesmo horário e o mesmo profissional
    Então apenas uma solicitação é aceita com status 201
    E as outras 19 solicitações recebem status 409 e o código "HORARIO_INDISPONIVEL"
    E não existem duas reservas confirmadas para esse horário

  @CT-009
  Esquema do Cenário: Recusar corpo que não é um JSON válido
    Quando o cliente envia o corpo "<corpo>" com o tipo de conteúdo "<tipo>"
    Então a API responde com status <status> e o código "<codigo>"

    Exemplos:
      | corpo        | tipo             | status | codigo                         |
      | {cliente:    | application/json | 400    | REQUISICAO_INVALIDA            |
      | texto solto  | text/plain       | 400    | DADOS_INVALIDOS                |
      | {}           |                  | 415    | TIPO_DE_CONTEUDO_NAO_SUPORTADO |

  # Análise de valor limite: o nome aceita de 2 a 80 caracteres. Testa-se cada borda e o vizinho de fora.
  @CT-011
  Esquema do Cenário: Limites do tamanho do nome do cliente
    Dado que existe um horário disponível para um profissional
    Quando o cliente envia um agendamento com nome de <tamanho> caracteres
    Então a API responde com status <status>

    Exemplos:
      | tamanho | status |
      | 1       | 400    |
      | 2       | 201    |
      | 80      | 201    |
      | 81      | 400    |

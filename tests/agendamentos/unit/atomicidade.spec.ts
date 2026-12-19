import { expect, test } from '@playwright/test'
import { ErroDeNegocio } from '../../../src/compartilhado/erros/erros.js'
import { RepositorioDeAgendamentos } from '../../../src/modulos/agendamentos/agendamentos.repository.js'
import { ServicoDeAgendamentos } from '../../../src/modulos/agendamentos/agendamentos.service.js'
import { criarPedidoUnico } from '../../utils/dados.js'

// Guarda estrutural do CT-008. O teste HTTP com 20 requisições simultâneas NÃO consegue provar
// que não há corrida: uma lacuna de um único ciclo do event loop (setImmediate) entre "checar" e
// "salvar" passou despercebida mesmo com 20 requisições. Esta guarda é determinística: ela
// quebra se `criar` deixar de ser síncrono, que é a razão de a checagem + gravação serem atômicas
// dentro de um processo Node. Não prova nada sobre vários processos nem sobre um banco de dados.
test('criar é síncrono: checagem e gravação não cedem o controle @CT-010', () => {
  const servico = new ServicoDeAgendamentos(new RepositorioDeAgendamentos())
  const pedido = criarPedidoUnico()

  const primeiro = servico.criar(pedido)
  expect(primeiro, 'criar devolve o agendamento, não uma Promise').not.toBeInstanceOf(Promise)

  // Duas chamadas seguidas, sem await entre elas: a segunda já enxerga a primeira.
  expect(() => servico.criar({ ...pedido, cliente: 'Outro cliente' })).toThrow(ErroDeNegocio)
})

# Estratégia de qualidade

Este documento responde a três perguntas: **o que pode dar errado**, **qual técnica de teste cobre cada risco** e **onde está a evidência**. Tudo aqui aponta para código que existe neste repositório. O que não está coberto aparece em [Limitações](#limitações).

## 1. Riscos, em ordem de prioridade

| # | Risco | Por que importa | Prioridade |
|---|---|---|---|
| R1 | Dois clientes confirmados no mesmo profissional e instante | É a regra central do domínio: dupla reserva é o erro mais caro para uma clínica | Alta |
| R2 | Cancelamento que não libera o horário (ou que pode ser repetido) | O horário fica perdido para sempre, ou o histórico é adulterado | Alta |
| R3 | Dado inválido gravado ou erro 500 causado pelo cliente | Dado ruim contamina o sistema; 500 esconde um erro do cliente como se fosse da API | Alta |
| R4 | O mesmo instante escrito em fusos diferentes passar como horários diferentes | Burla a regra R1 sem que ninguém perceba | Alta |
| R5 | Corrida entre duas requisições simultâneas | Pode quebrar R1 mesmo com a regra implementada | Alta |
| R6 | Contrato HTTP mudar sem aviso (status, código de erro, formato) | Quebra quem consome a API | Média |
| R7 | Reserva no passado | Dado sem sentido de negócio | Média |

## 2. Regras de negócio

| Regra | Descrição | Onde vive no código |
|---|---|---|
| RN-01 | Um agendamento válido é criado com status `confirmado` e recebe identificador | `agendamentos.service.ts` → `criar` |
| RN-02 | Um profissional não pode ter dois agendamentos **confirmados** no mesmo instante (409) | `criar` + `repositorio.buscarConfirmadoNoHorario` |
| RN-03 | Cancelar muda o status para `cancelado` e **libera o horário** | `cancelar` + `repositorio.marcarComoCancelado` |
| RN-04 | Cancelar duas vezes é recusado (409) | `cancelar` |
| RN-05 | Nome com 2 a 80 caracteres visíveis; campos obrigatórios; campos desconhecidos recusados (400) | `agendamentos.schema.ts` |
| RN-06 | O horário é comparado como instante em UTC, qualquer que seja o fuso escrito | `criar` (`new Date(...).toISOString()`) |
| RN-07 | Horário no passado é recusado (422) | `criar` |
| RN-08 | Identificador inexistente devolve 404 | `consultar` |
| RN-09 | Corpo que não é JSON, ou Content-Type diferente de JSON, devolve erro do cliente (400/415), nunca 500 | `compartilhado/erros/erros.ts` |

## 3. Técnicas aplicadas

Cada técnica abaixo tem uma aplicação real e um motivo. As técnicas de caixa-preta (partição de equivalência, valor limite, tabela de decisão, transição de estado) seguem as definições do programa **ISTQB CTFL 4.0**.

| Técnica | Aplicação neste projeto | Por quê |
|---|---|---|
| **Partição de equivalência** | CT-004: uma classe de entrada inválida por exemplo (cliente ausente, profissional ausente, data mal formatada, campo desconhecido, só espaços…) | Testar todas as combinações é impossível; um representante por classe cobre o comportamento |
| **Análise de valor limite** | CT-011: nome com 1, 2, 80 e 81 caracteres; CT-006: horário no passado | Erros de "maior que" × "maior ou igual" vivem nas bordas |
| **Tabela de decisão** | [Seção 4](#4-tabela-de-decisão-da-criação) | A criação depende de várias condições ao mesmo tempo; a tabela mostra se alguma combinação ficou sem teste |
| **Transição de estado** | [Seção 5](#5-transição-de-estado-do-agendamento) | O agendamento tem ciclo de vida (`confirmado` → `cancelado`); CT-003 percorre a transição e a transição proibida |
| **Positivo e negativo** | CT-001, CT-003 (caminho feliz) × CT-002, CT-004, CT-005, CT-006, CT-009 (recusas) | Provar que aceita o certo **e** recusa o errado |
| **Contrato** | Todos os cenários conferem status, código de erro e formato do corpo; `npm run openapi:check` compara `docs/openapi.json` com as rotas; CT-100 e CT-101 chamam a API e validam cada resposta contra o schema do contrato | Quem consome a API depende do contrato, não da implementação |
| **Concorrência** | CT-008 (20 requisições simultâneas) e CT-010 (guarda estrutural) | R5. Ver limitações na [seção 6](#6-concorrência-o-que-os-testes-provam-e-o-que-não-provam) |
| **Regressão** | A suíte inteira roda a cada push e pull request no GitHub Actions | Mudanças futuras não podem reabrir defeitos já corrigidos |
| **Exploratória** | Foi o que revelou os defeitos já corrigidos (500 com JSON malformado, `+03` sem minutos, nome só com espaços). Cada achado virou cenário automatizado | A exploração encontra o que ninguém previu; a automação impede que volte |
| **Mutação (dirigida, manual)** | Defeitos plantados temporariamente no código para provar que os testes falham. Resultados na [seção 7](#7-mutação-dirigida) | Teste que nunca falhou não prova nada |
| **Integração** | Os cenários passam pela API real (rota → controller → service → repositório), sem mocks | A regra só está certa se as camadas funcionam juntas |

Não se aplicam a esta API (não tem tela): acessibilidade e responsividade. Elas são cobertas no portfólio, em [AnaPLysyk/AnaPLysyk](https://github.com/AnaPLysyk/AnaPLysyk).

## 4. Tabela de decisão da criação

Condições avaliadas por `POST /api/v1/agendamentos`, na ordem em que a API as aplica:

| Corpo é JSON válido | Campos válidos | Data interpretável | Horário no futuro | Profissional livre | Resultado | Teste |
|---|---|---|---|---|---|---|
| Não | – | – | – | – | 400 `REQUISICAO_INVALIDA` / 415 | CT-009 |
| Sim | Não | – | – | – | 400 `DADOS_INVALIDOS` | CT-004, CT-011 |
| Sim | Sim | Não (ex.: `+03`) | – | – | 400 `DADOS_INVALIDOS` | CT-004 |
| Sim | Sim | Sim | Não | – | 422 `HORARIO_NO_PASSADO` | CT-006 |
| Sim | Sim | Sim | Sim | Não | 409 `HORARIO_INDISPONIVEL` | CT-002, CT-007, CT-008 |
| Sim | Sim | Sim | Sim | Sim | 201 | CT-001, CT-011 |

## 5. Transição de estado do agendamento

| De | Evento | Para | Teste |
|---|---|---|---|
| (não existe) | criar | `confirmado` | CT-001 |
| `confirmado` | cancelar | `cancelado` (horário liberado) | CT-003 |
| `cancelado` | cancelar | **recusado** (409) | CT-003 |
| `cancelado` | criar no mesmo horário | novo `confirmado` | CT-003 |

## 6. Concorrência: o que os testes provam e o que não provam

**Como a API evita a dupla reserva.** `ServicoDeAgendamentos.criar` é **síncrono**: checar se o horário está livre e gravar acontecem sem nenhum `await` entre eles. Em Node.js, um trecho síncrono não é interrompido por outra requisição. Por isso, dentro de **um processo**, a checagem e a gravação são atômicas.

**O que os testes fazem.**
- **CT-008** dispara 20 requisições simultâneas para o mesmo profissional e horário e confere: exatamente 1 resposta 201, 19 respostas 409 com o código certo, e que não há duas reservas confirmadas (cancelar a aceita libera o horário; se houvesse outra confirmada, o horário continuaria ocupado).
- **CT-010** é uma guarda **determinística**: chama `criar` duas vezes seguidas, sem `await`, e exige que a segunda já veja a primeira e que `criar` não devolva uma `Promise`. Não depende de tempo.

**A limitação que investiguei.** Plantei uma lacuna de um ciclo do event loop (`await new Promise(setImmediate)`) entre checar e gravar:

| Mutação | CT-008 com 2 requisições | CT-008 com 20 requisições | CT-010 |
|---|---|---|---|
| Lacuna de `setImmediate` | não detectou | **não detectou** (5 de 5 execuções passaram) | **detectou** (3 de 3) |
| Lacuna de `setTimeout` ≥ 1 ms | detectou (9 de 9) | – | – |

Conclusão: um teste HTTP sobre uma lacuna muito curta **não é confiável** para provar ausência de corrida, nem com 20 requisições, provavelmente porque cada conexão é atendida em ciclos separados do event loop (hipótese, não verificada). Por isso existe o CT-010. Não usei atrasos artificiais como única evidência.

**O que continua sem cobertura.**
- Vários processos ou instâncias da API: a atomicidade acima vale só para um processo.
- Um banco de dados real. Com PostgreSQL, a garantia teria de vir do banco: índice único parcial `(profissional, inicio) WHERE status = 'confirmado'`, dentro de uma transação, tratando o erro `23505` como 409. **Não está implementado**, porque esta versão persiste em memória.
- Nenhum conjunto de testes prova ausência absoluta de corrida. O que existe aqui é: uma prova estrutural (CT-010) e uma tentativa empírica (CT-008).

## 7. Mutação dirigida

Executada manualmente: um defeito plantado por vez, a suíte rodada, o defeito removido. Nenhum defeito foi publicado.

| Defeito plantado | Detectado por |
|---|---|
| Permitir conflito de horário | CT-002, CT-007, CT-008, CT-010 |
| Permitir cancelar duas vezes | CT-003 |
| Não normalizar o fuso | CT-007 |
| Cancelar sem liberar o horário | CT-002, CT-003, CT-008 |
| Aceitar nome só com espaços | CT-004 (2 exemplos) |
| Lacuna assíncrona entre checar e gravar | CT-010 (e CT-008 só com atraso ≥ 1 ms) |

Isto **não** é uma ferramenta de mutação automática (como Stryker). É uma verificação dirigida, repetível à mão, dos riscos de maior prioridade.

## 8. Matriz de rastreabilidade

Regra de negócio → Risco → Técnica → Caso de teste → Evidência. O comando `npm run rastreabilidade` confere que todo CT desta tabela existe no código e que todo CT do código aparece aqui.

| Regra | Risco | Técnica | Caso de teste | Evidência |
|---|---|---|---|---|
| RN-01 | R6 | Positivo, contrato | CT-001 | Cenário "Criar agendamento"; anexo HTTP no relatório |
| RN-02 | R1 | Negativo, contrato | CT-002 | Mutação "permitir conflito" |
| RN-02, RN-06 | R4 | Partição de equivalência | CT-007 | Mutação "não normalizar fuso" |
| RN-03, RN-04 | R2 | Transição de estado | CT-003 | Mutações "cancelar duas vezes" e "não liberar horário" |
| RN-05 | R3 | Partição de equivalência | CT-004 | 8 exemplos; mutação "nome só com espaços" |
| RN-05 | R3 | Valor limite | CT-011 | 4 exemplos (1, 2, 80, 81 caracteres) |
| RN-08 | R6 | Negativo | CT-005 | Cenário "Consultar agendamento que não existe" |
| RN-07 | R7 | Valor limite, negativo | CT-006 | Cenário "Recusar horário no passado" |
| RN-02 | R5 | Concorrência | CT-008 | 20 requisições simultâneas; ver seção 6 |
| RN-02 | R5 | Concorrência (estrutural) | CT-010 | Guarda determinística; detectou a mutação `setImmediate` |
| RN-09 | R3, R6 | Negativo, contrato | CT-009 | 3 exemplos (JSON malformado, tipo incorreto, sem tipo) |
| RN-01 a RN-09 | R6 | Contrato (conformidade) | CT-100 | `contrato.spec.ts`: falha se o contrato ganhar operação ou status sem caso de teste |
| RN-01 a RN-09 | R6 | Contrato (conformidade) | CT-101 | `contrato.spec.ts`: 13 casos, um por operação e status documentado; corpo validado contra o schema do `openapi.json` |

## Limitações

- Persistência em memória: os dados somem ao reiniciar a API.
- Uma única instância: ver seção 6.
- Sem autenticação, autorização, limite de requisições nem paginação.
- Datas e fusos: a API compara instantes em UTC; não conhece o fuso da clínica nem horário comercial.
- Os resultados do CI mostram que os testes passaram naquele commit. Não provam ausência de defeitos.

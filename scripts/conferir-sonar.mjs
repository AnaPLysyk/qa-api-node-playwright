// Quality Gate do SonarCloud como etapa do CI, sem token e sem ferramenta paga: o projeto é público,
// então a API de leitura responde sem autenticação. A análise é feita pelo próprio SonarCloud (análise
// automática); aqui só esperamos pelo resultado DO COMMIT em teste e falhamos se o gate reprovar.
//
// Uso: SONAR_PROJETO=... COMMIT=<sha> [PULL_REQUEST=<n>] node scripts/conferir-sonar.mjs
// Se o resultado daquele commit não aparecer dentro do prazo, o script FALHA: gate não verificado não é gate aprovado.
const base = 'https://sonarcloud.io/api'
const projeto = process.env.SONAR_PROJETO ?? 'AnaPLysyk_qa-api-node-playwright'
const commit = process.env.COMMIT
const pr = process.env.PULL_REQUEST
const prazoMs = Number(process.env.SONAR_PRAZO_MIN ?? 10) * 60_000
if (!commit) { console.error('Informe COMMIT (sha completo).'); process.exit(2) }

const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms))
const ler = async (caminho) => {
  const r = await fetch(`${base}/${caminho}`)
  if (!r.ok) throw new Error(`SonarCloud respondeu HTTP ${r.status} em ${caminho}`)
  return r.json()
}

// Acha a análise do commit: em pull request, na lista de PRs; senão, no branch principal.
async function analiseDoCommit() {
  if (pr) {
    const { pullRequests } = await ler(`project_pull_requests/list?project=${projeto}`)
    const alvo = pullRequests.find((p) => p.key === String(pr))
    return alvo?.commit?.sha === commit ? alvo : null
  }
  const { branches } = await ler(`project_branches/list?project=${projeto}`)
  const alvo = branches.find((b) => b.isMain)
  return alvo?.commit?.sha === commit ? alvo : null
}

const limite = Date.now() + prazoMs
let analise = await analiseDoCommit().catch(() => null)
while (!analise && Date.now() < limite) {
  console.log('Aguardando a análise do SonarCloud para o commit', commit.slice(0, 7), '…')
  await pausa(20_000)
  analise = await analiseDoCommit().catch(() => null)
}
if (!analise) {
  console.error(`::error::Sem resultado do SonarCloud para ${commit.slice(0, 7)} em ${prazoMs / 60_000} min. Gate não verificado.`)
  process.exit(1)
}

const consulta = pr ? `pullRequest=${pr}` : ''
const { projectStatus } = await ler(`qualitygates/project_status?projectKey=${projeto}&${consulta}`)
// Valores vindos da rede entram no log sem quebras de linha (evita injeção de linhas falsas no log).
const limpo = (valor) => String(valor ?? '-').replaceAll(/[\r\n]/g, ' ')
for (const c of projectStatus.conditions) {
  const marca = c.status === 'OK' ? 'OK  ' : 'FALHA'
  console.log(marca, limpo(c.metricKey) + ':', limpo(c.actualValue), '(limite', limpo(c.errorThreshold) + ')')
}
console.log('Quality Gate:', limpo(projectStatus.status))
const painel = pr ? 'new_code?id=' + projeto + '&pullRequest=' + pr : 'overall?id=' + projeto
console.log('Detalhes: https://sonarcloud.io/summary/' + painel)
process.exit(projectStatus.status === 'OK' ? 0 : 1)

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
let analise = null
while (Date.now() < limite && !(analise = await analiseDoCommit().catch(() => null))) {
  console.log('Aguardando a análise do SonarCloud para o commit', commit.slice(0, 7), '…')
  await pausa(20_000)
}
if (!analise) {
  console.error(`::error::Sem resultado do SonarCloud para ${commit.slice(0, 7)} em ${prazoMs / 60_000} min. Gate não verificado.`)
  process.exit(1)
}

const consulta = pr ? `pullRequest=${pr}` : ''
const { projectStatus } = await ler(`qualitygates/project_status?projectKey=${projeto}&${consulta}`)
for (const c of projectStatus.conditions) console.log(`${c.status === 'OK' ? 'OK  ' : 'FALHA'} ${c.metricKey}: ${c.actualValue ?? '-'} (limite ${c.errorThreshold})`)
console.log(`Quality Gate: ${projectStatus.status}`)
console.log(`Detalhes: https://sonarcloud.io/summary/${pr ? `new_code?id=${projeto}&pullRequest=${pr}` : `overall?id=${projeto}`}`)
process.exit(projectStatus.status === 'OK' ? 0 : 1)

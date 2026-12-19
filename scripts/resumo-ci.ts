// Gera resumo-ci.json a partir do relatório REAL do Playwright (test-results/resultado.json).
// Roda no GitHub Actions depois dos testes. O portfólio lê este arquivo para mostrar a última execução.
// Nada aqui é escrito à mão: contagens, cenários e a evidência vêm do relatório; commit, data e
// link da execução vêm das variáveis que o próprio GitHub Actions define.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

type Anexo = { name: string; body?: string }
type Resultado = { duration: number; attachments?: Anexo[] }
type Teste = { status: string; results: Resultado[] }
type Spec = { title: string; tags?: string[]; tests: Teste[] }
type Suite = { title: string; specs?: Spec[]; suites?: Suite[] }
type Relatorio = { stats: { startTime: string; duration: number; expected: number; unexpected: number; flaky: number; skipped: number }; suites: Suite[] }

const entrada = 'test-results/resultado.json'
if (!existsSync(entrada)) {
  console.log('Sem relatório: os testes não chegaram a rodar, nada a resumir.')
  process.exit(0)
}
const relatorio = JSON.parse(readFileSync(entrada, 'utf8')) as Relatorio

// Junta os casos por identificador @CT-. Um "Esquema do Cenário" gera vários casos com o mesmo CT.
const porCt = new Map<string, { titulo: string; casos: number; falhas: number; evidencia?: unknown }>()
function percorrer(suite: Suite) {
  for (const spec of suite.specs ?? []) {
    const ct = spec.tags?.find((t) => t.startsWith('CT-'))
    if (!ct) continue
    const teste = spec.tests[0]
    const item = porCt.get(ct) ?? { titulo: spec.title.startsWith('Exemplos') ? suite.title : spec.title, casos: 0, falhas: 0 }
    item.casos += 1
    if (teste.status !== 'expected') item.falhas += 1
    const anexo = teste.results.at(-1)?.attachments?.find((a) => a.name === 'evidencia-http.json')
    if (anexo?.body && !item.evidencia) item.evidencia = JSON.parse(Buffer.from(anexo.body, 'base64').toString('utf8'))
    porCt.set(ct, item)
  }
  for (const filha of suite.suites ?? []) percorrer(filha)
}
relatorio.suites.forEach(percorrer)

const e = relatorio.stats
const { GITHUB_SHA, GITHUB_REF_NAME, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_SERVER_URL } = process.env
const url = GITHUB_RUN_ID && GITHUB_REPOSITORY ? `${GITHUB_SERVER_URL ?? 'https://github.com'}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}` : null

const resumo = {
  geradoEm: new Date().toISOString(),
  inicioDosTestes: e.startTime,
  duracaoMs: Math.round(e.duration),
  commit: GITHUB_SHA ?? null,
  ramo: GITHUB_REF_NAME ?? null,
  repositorio: GITHUB_REPOSITORY ?? null,
  execucao: url,
  resultado: e.unexpected === 0 && e.flaky === 0 ? 'passou' : 'falhou',
  totais: { passaram: e.expected, falharam: e.unexpected, instaveis: e.flaky, ignorados: e.skipped },
  cenarios: [...porCt.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([ct, c]) => ({ ct, titulo: c.titulo, casos: c.casos, resultado: c.falhas === 0 ? 'passou' : 'falhou' })),
  // Requisições e respostas reais do CT-002 nesta execução (dados fictícios gerados pelo teste).
  exemplo: { ct: 'CT-002', chamadas: porCt.get('CT-002')?.evidencia ?? null },
}
writeFileSync('resumo-ci.json', JSON.stringify(resumo, null, 2) + '\n')
console.log(`resumo-ci.json: ${resumo.resultado}, ${e.expected} passaram, ${e.unexpected} falharam, ${resumo.cenarios.length} CTs`)

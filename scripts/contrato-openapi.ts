// Gera docs/openapi.json a partir do código (as rotas e os schemas são a fonte da verdade)
// e, com --check, falha se o arquivo versionado estiver diferente do que a API realmente expõe.
// Assim a documentação não consegue "mentir" sobre o código sem o build quebrar.
import { readFileSync, writeFileSync } from 'node:fs'
import { criarApp } from '../src/app.js'

process.env.SEM_LOG = '1'
const caminho = new URL('../docs/openapi.json', import.meta.url)
const app = await criarApp()
const atual = JSON.stringify(app.swagger(), null, 2) + '\n'
await app.close()

if (process.argv.includes('--check')) {
  let versionado = ''
  try { versionado = readFileSync(caminho, 'utf8') } catch { /* arquivo ausente conta como diferente */ }
  if (versionado.replaceAll('\r\n', '\n') !== atual) {
    console.error('docs/openapi.json está diferente da API. Rode: npm run openapi:gerar')
    process.exit(1)
  }
  const operacoes = Object.entries((JSON.parse(atual).paths as Record<string, object>)).flatMap(([rota, metodos]) =>
    Object.keys(metodos).map((metodo) => `${metodo.toUpperCase()} ${rota}`))
  console.log(`Contrato OpenAPI conferido: ${operacoes.length} operações\n  ${operacoes.join('\n  ')}`)
} else {
  writeFileSync(caminho, atual)
  console.log('docs/openapi.json gerado.')
}

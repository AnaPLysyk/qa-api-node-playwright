// Confere que a matriz de docs/estrategia-de-qualidade.md e o código de teste falam dos mesmos CTs.
// Falha (código 1) se um CT existir só de um lado. Evita documentação que mente sobre o que está testado.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome)
    return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho]
  })
}

const dosTestes = new Set<string>()
for (const arquivo of arquivos('tests').filter((a) => a.endsWith('.feature') || a.endsWith('.spec.ts'))) {
  for (const [, ct] of readFileSync(arquivo, 'utf8').matchAll(/@(CT-\d{3})/g)) dosTestes.add(ct)
}

const documento = readFileSync('docs/estrategia-de-qualidade.md', 'utf8')
const secao = documento.slice(documento.indexOf('## 8. Matriz de rastreabilidade'), documento.indexOf('## Limitações'))
const daMatriz = new Set<string>()
for (const linha of secao.split('\n').filter((l) => l.startsWith('| RN-'))) {
  for (const [ct] of linha.matchAll(/CT-\d{3}/g)) daMatriz.add(ct)
}

const semDocumentacao = [...dosTestes].filter((ct) => !daMatriz.has(ct)).sort((a, b) => a.localeCompare(b))
const semTeste = [...daMatriz].filter((ct) => !dosTestes.has(ct)).sort((a, b) => a.localeCompare(b))
if (semDocumentacao.length || semTeste.length) {
  if (semDocumentacao.length) console.error(`CTs nos testes e fora da matriz: ${semDocumentacao.join(', ')}`)
  if (semTeste.length) console.error(`CTs na matriz sem teste: ${semTeste.join(', ')}`)
  process.exit(1)
}
console.log(`Rastreabilidade: OK (${dosTestes.size} CTs nos testes e na matriz)`)

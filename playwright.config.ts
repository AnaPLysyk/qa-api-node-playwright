import { defineConfig } from '@playwright/test'
import { defineBddConfig } from 'playwright-bdd'

const porta = Number(process.env.PORTA_DE_TESTE ?? 3100)

// O bddgen lê as features e os steps e gera os specs em .features-gen (não versionado).
const pastaGerada = defineBddConfig({
  features: 'tests/**/features/*.feature',
  steps: ['tests/**/steps/*.steps.ts', 'tests/fixtures/contexto.ts'],
})

export default defineConfig({
  // Dois projetos: os cenários Gherkin (HTTP contra a API) e as guardas de unidade (sem HTTP).
  projects: [
    { name: 'cenarios', testDir: pastaGerada },
    { name: 'unidade', testDir: 'tests/agendamentos/unit' },
    { name: 'contrato', testDir: 'tests/agendamentos/contrato' },
  ],
  // Cenários independentes: rodam em paralelo para provar que um não depende do outro.
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  forbidOnly: !!process.env.CI,
  reporter: [
    // No CI, o reporter 'github' marca no próprio commit/PR o cenário que falhou.
    process.env.CI ? ['github'] : ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results/resultado.json' }],
  ],
  use: { baseURL: `http://127.0.0.1:${porta}` },
  // Sobe a API sozinha (em memória, vazia) antes dos testes e a derruba no fim.
  webServer: {
    command: 'npm start',
    url: `http://127.0.0.1:${porta}/api/v1/saude`,
    reuseExistingServer: false,
    timeout: 30_000,
    env: { PORT: String(porta), HOST: '127.0.0.1', NODE_ENV: 'test' },
  },
})

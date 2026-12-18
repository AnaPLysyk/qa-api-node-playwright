import { criarApp } from './app.js'

const porta = Number(process.env.PORT ?? 3000)
const host = process.env.HOST ?? '127.0.0.1'

const app = await criarApp()
await app.listen({ port: porta, host })
console.log(`API no ar em http://${host}:${porta}  ·  Swagger em http://${host}:${porta}/docs`)

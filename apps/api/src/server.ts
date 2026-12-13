import { createServer, type IncomingMessage } from 'node:http'
import { Pool } from 'pg'
import { createStockRequestHandler, type Actor } from './stock/routes.js'
import { PostgresStockRepository } from './stock/postgres-repository.js'

const port = Number(process.env.PORT ?? 4000)
const databaseUrl = process.env.DATABASE_URL
const pool = databaseUrl ? new Pool({ connectionString: databaseUrl, max: 10 }) : null

async function authenticate(request: IncomingMessage): Promise<Actor | null> {
  // Development-only identity adapter. A real session provider must replace this.
  if (process.env.NODE_ENV === 'production') return null
  const configured = process.env.DEV_AUTH_TOKEN
  if (!configured || request.headers['x-dev-auth-token'] !== configured) return null
  return { id: process.env.DEV_AUTH_ACTOR_ID?.trim() || 'local-developer' }
}

const stockHandler = pool ? createStockRequestHandler(new PostgresStockRepository(pool), authenticate) : null
const server = createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ status: 'ok', service: 'sdk-water-api', databaseConfigured: Boolean(pool) }))
    return
  }
  if (request.url?.startsWith('/api/stock/')) {
    if (!pool || !stockHandler) {
      response.writeHead(503, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ error: 'Database is not configured.' }))
      return
    }
    await stockHandler(request, response)
    return
  }
  response.writeHead(404, { 'content-type': 'application/json' })
  response.end(JSON.stringify({ error: 'Not found' }))
})
server.listen(port, () => console.log('SDK Water API listening on port ' + port))
async function shutdown() {
  server.close()
  if (pool) await pool.end()
}
process.on('SIGINT', () => { void shutdown() })
process.on('SIGTERM', () => { void shutdown() })
import { createServer } from 'node:http'

const port = Number(process.env.PORT ?? 4000)

const server = createServer((request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ status: 'ok', service: 'sdk-water-api' }))
    return
  }

  response.writeHead(404, { 'content-type': 'application/json' })
  response.end(JSON.stringify({ error: 'Not found' }))
})

server.listen(port, () => {
  console.log(`SDK Water API listening on port ${port}`)
})

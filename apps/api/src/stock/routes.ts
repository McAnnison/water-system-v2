import type { IncomingMessage, ServerResponse } from 'node:http'
import { assertBusinessDate, assertProductId, assertQuantity } from './domain.js'
import type { CreateDispatchInput, DailyEntryInput, ProductId, StockRepository } from './types.js'

export type Actor = { id: string }
export type Authenticator = (request: IncomingMessage) => Promise<Actor | null>
function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(body))
}
async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []; let size = 0
  for await (const chunk of req) {
    const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk); size += part.length
    if (size > 1_000_000) throw new Error('Request body exceeds 1 MB.')
    chunks.push(part)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw new Error('Request body must be valid JSON.') }
}
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
export function createStockRequestHandler(repository: StockRepository, authenticate: Authenticator) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const url = new URL(req.url ?? '/', 'http://localhost')
    if (!url.pathname.startsWith('/api/stock/')) return send(res, 404, { error: 'Not found' })
    const actor = await authenticate(req)
    if (!actor) return send(res, 401, { error: 'Authentication is required for stock operations.' })
    try {
      const date = url.searchParams.get('date')
      if (req.method === 'GET' && url.pathname === '/api/stock/daily') {
        if (!date) return send(res, 400, { error: 'date query parameter is required.' })
        assertBusinessDate(date)
        return send(res, 200, await repository.getDailyRegister(date))
      }
      if (req.method === 'PUT' && url.pathname === '/api/stock/daily') {
        if (!date) return send(res, 400, { error: 'date query parameter is required.' })
        const body = await readJson(req)
        if (!object(body) || !Array.isArray(body.products)) return send(res, 400, { error: 'Body must contain a products array.' })
        const entries = body.products.map((item): DailyEntryInput => {
          if (!object(item)) throw new Error('Each product entry must be an object.')
          return { productId: item.productId as ProductId, opening: item.opening as number, production: item.production as number }
        })
        await repository.saveDailyEntries(date, entries, actor.id)
        return send(res, 200, await repository.getDailyRegister(date))
      }
      if (req.method === 'POST' && url.pathname === '/api/stock/dispatches') {
        const body = await readJson(req)
        if (!object(body)) return send(res, 400, { error: 'Body must be a JSON object.' })
        if (typeof body.businessDate !== 'string' || typeof body.dispatchId !== 'string' || typeof body.customer !== 'string' ||
            typeof body.driver !== 'string' || typeof body.vehicle !== 'string' || typeof body.destination !== 'string' || !Array.isArray(body.lines)) {
          return send(res, 400, { error: 'Dispatch requires businessDate, dispatchId, customer, driver, vehicle, destination and lines.' })
        }
        const input = body as unknown as CreateDispatchInput
        return send(res, 201, await repository.createDispatch(input, actor.id))
      }
      const count = url.pathname.match(/^\/api\/stock\/daily\/(500ml|16L)\/count$/)
      if (req.method === 'PUT' && count) {
        if (!date) return send(res, 400, { error: 'date query parameter is required.' })
        const body = await readJson(req)
        if (!object(body)) return send(res, 400, { error: 'Body must be a JSON object.' })
        const productId = count[1] as ProductId
        assertProductId(productId); assertQuantity(body.physicalCount, 'Physical count')
        await repository.recordPhysicalCount(date, productId, body.physicalCount, actor.id)
        return send(res, 200, await repository.getDailyRegister(date))
      }
      return send(res, 404, { error: 'Not found' })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected server error.'
      const databaseCode = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : ''\n      const status = databaseCode === '23505' || /exceed|insufficient|already exists|duplicate|before recording|before record|unique constraint/i.test(message) ? 409
        : /required|must |whole number|YYYY-MM-DD|product|dispatch|greater than|each daily|both 500ml/i.test(message) ? 400 : 500
      return send(res, status, { error: message })
    }
  }
}

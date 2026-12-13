import type { Pool, PoolClient } from 'pg'
import { calculateProductBalance, validateDailyEntries, validateDispatchLines, assertBusinessDate, assertQuantity } from './domain.js'
import type { CreateDispatchInput, DailyEntryInput, DailyRegister, DispatchRecord, ProductId, StockRepository } from './types.js'

export class PostgresStockRepository implements StockRepository {
  constructor(private readonly pool: Pool) {}

  async getDailyRegister(date: string): Promise<DailyRegister> {
    assertBusinessDate(date)
    const entries = await this.pool.query('SELECT product_id, opening_quantity, production_quantity, physical_count FROM daily_stock_entries WHERE business_date = $1', [date])
    const rows = await this.pool.query(
      `SELECT d.id, d.dispatch_code, d.customer, d.driver, d.vehicle, d.destination, d.created_at, d.created_by,
       COALESCE(json_agg(json_build_object('productId', l.product_id, 'quantity', l.quantity)) FILTER (WHERE l.id IS NOT NULL), '[]'::json) AS lines
       FROM dispatches d LEFT JOIN dispatch_lines l ON l.dispatch_id = d.id
       WHERE d.business_date = $1 GROUP BY d.id ORDER BY d.created_at, d.dispatch_code`, [date])
    const byProduct = new Map(entries.rows.map(row => [row.product_id as ProductId, row]))
    const dispatches: DispatchRecord[] = rows.rows.map(row => ({
      businessDate: date, dispatchId: row.dispatch_code, customer: row.customer, driver: row.driver,
      vehicle: row.vehicle, destination: row.destination, lines: row.lines,
      createdAt: row.created_at.toISOString(), createdBy: row.created_by,
    }))
    const totals: Record<ProductId, number> = { '500ml': 0, '16L': 0 }
    for (const dispatch of dispatches) for (const line of dispatch.lines) totals[line.productId] += line.quantity
    const products = {} as DailyRegister['products']
    for (const productId of ['500ml', '16L'] as ProductId[]) {
      const row = byProduct.get(productId)
      products[productId] = calculateProductBalance(productId,
        row ? Number(row.opening_quantity) : 0, row ? Number(row.production_quantity) : 0,
        totals[productId], row?.physical_count == null ? null : Number(row.physical_count))
    }
    return { businessDate: date, products, dispatches }
  }

  async saveDailyEntries(date: string, entries: DailyEntryInput[], actorId: string): Promise<void> {
    assertBusinessDate(date); validateDailyEntries(entries)
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      for (const entry of [...entries].sort((a,b) => a.productId.localeCompare(b.productId))) {
        await client.query(
          `INSERT INTO daily_stock_entries (business_date, product_id, opening_quantity, production_quantity, created_by, updated_by)
           VALUES ($1,$2,$3,$4,$5,$5) ON CONFLICT (business_date, product_id) DO NOTHING`,
          [date, entry.productId, entry.opening, entry.production, actorId])
      }
      for (const entry of [...entries].sort((a,b) => a.productId.localeCompare(b.productId))) {
        const locked = await client.query(
          'SELECT id, opening_quantity, production_quantity FROM daily_stock_entries WHERE business_date=$1 AND product_id=$2 FOR UPDATE',
          [date, entry.productId])
        const total = await client.query(
          'SELECT COALESCE(SUM(l.quantity),0)::int AS quantity FROM dispatch_lines l JOIN dispatches d ON d.id=l.dispatch_id WHERE d.business_date=$1 AND l.product_id=$2',
          [date, entry.productId])
        if (entry.opening + entry.production < Number(total.rows[0].quantity)) throw new Error('New available stock is below dispatched ' + entry.productId + ' quantity.')
        const previous = locked.rows[0]
        await client.query(
          'UPDATE daily_stock_entries SET opening_quantity=$3, production_quantity=$4, physical_count=NULL, updated_by=$5, updated_at=now(), version=version+1 WHERE business_date=$1 AND product_id=$2',
          [date, entry.productId, entry.opening, entry.production, actorId])
        await this.writeAudit(client, actorId, 'DAILY_STOCK_SAVED', 'daily_stock_entry', String(previous.id), {
          businessDate: date, productId: entry.productId,
          before: { opening: Number(previous.opening_quantity), production: Number(previous.production_quantity) },
          after: { opening: entry.opening, production: entry.production },
        })
      }
      await client.query('COMMIT')
    } catch (error) { await client.query('ROLLBACK'); throw error }
    finally { client.release() }
  }

  async createDispatch(input: CreateDispatchInput, actorId: string): Promise<DispatchRecord> {
    assertBusinessDate(input.businessDate); validateDispatchLines(input.lines)
    if (!input.dispatchId?.trim() || !input.customer?.trim()) throw new Error('Dispatch ID and customer are required.')
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      const productIds = input.lines.map(line => line.productId).sort()
      const locked = await client.query(
        'SELECT product_id, opening_quantity, production_quantity FROM daily_stock_entries WHERE business_date=$1 AND product_id=ANY($2::text[]) ORDER BY product_id FOR UPDATE',
        [input.businessDate, productIds])
      if (locked.rows.length !== productIds.length) throw new Error('Save daily stock entries before recording dispatches.')
      for (const line of input.lines) {
        const stock = locked.rows.find(row => row.product_id === line.productId)
        const total = await client.query(
          'SELECT COALESCE(SUM(l.quantity),0)::int AS quantity FROM dispatch_lines l JOIN dispatches d ON d.id=l.dispatch_id WHERE d.business_date=$1 AND l.product_id=$2',
          [input.businessDate, line.productId])
        if (Number(stock.opening_quantity) + Number(stock.production_quantity) - Number(total.rows[0].quantity) < line.quantity) throw new Error('Insufficient available ' + line.productId + ' stock.')
      }
      const result = await client.query(
        'INSERT INTO dispatches (business_date, dispatch_code, customer, driver, vehicle, destination, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING created_at,id',
        [input.businessDate, input.dispatchId.trim(), input.customer.trim(), input.driver.trim(), input.vehicle.trim(), input.destination.trim(), actorId])
      const dbId = String(result.rows[0].id)
      for (const line of input.lines) await client.query(
        'INSERT INTO dispatch_lines (dispatch_id, product_id, quantity) VALUES ($1,$2,$3)', [dbId, line.productId, line.quantity])
      const record: DispatchRecord = { id: dbId, customer: input.customer.trim(), driver: input.driver, vehicle: input.vehicle, destination: input.destination, lines: input.lines.map(line => ({ product: line.productId, quantity: line.quantity })), createdAt: result.rows[0].created_at.toISOString(), createdBy: actorId }
      await this.writeAudit(client, actorId, 'DISPATCH_RECORDED', 'dispatch', dbId, record)
      await client.query('COMMIT')
      return record
    } catch (error) { await client.query('ROLLBACK'); throw error }
    finally { client.release() }
  }

  async recordPhysicalCount(date: string, productId: ProductId, physicalCount: number, actorId: string): Promise<void> {
    assertBusinessDate(date)
    assertQuantity(physicalCount, 'Physical count')
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      const row = await client.query('SELECT id FROM daily_stock_entries WHERE business_date=$1 AND product_id=$2 FOR UPDATE', [date, productId])
      if (!row.rows.length) throw new Error('Save the daily stock entry before recording a physical count.')
      const totals = await client.query(
        'SELECT COALESCE(SUM(l.quantity),0)::int AS quantity FROM dispatch_lines l JOIN dispatches d ON d.id=l.dispatch_id WHERE d.business_date=$1 AND l.product_id=$2',
        [date, productId])
      const entry = await client.query('SELECT opening_quantity, production_quantity FROM daily_stock_entries WHERE id=$1', [row.rows[0].id])
      const expected = Number(entry.rows[0].opening_quantity) + Number(entry.rows[0].production_quantity) - Number(totals.rows[0].quantity)
      await client.query('UPDATE daily_stock_entries SET physical_count=$3, updated_by=$4, updated_at=now(), version=version+1 WHERE business_date=$1 AND product_id=$2', [date, productId, physicalCount, actorId])
      await this.writeAudit(client, actorId, 'PHYSICAL_COUNT_RECORDED', 'daily_stock_entry', String(row.rows[0].id), {
        businessDate: date, productId, expectedClosing: expected, physicalCount, variance: physicalCount - expected,
      })
      await client.query('COMMIT')
    } catch (error) { await client.query('ROLLBACK'); throw error }
    finally { client.release() }
  }

  private async writeAudit(client: PoolClient, actorId: string, action: string, entityType: string, entityId: string, metadata: unknown) {
    await client.query(
      'INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata) VALUES ($1,$2,$3,$4,$5::jsonb)',
      [actorId, action, entityType, entityId, JSON.stringify(metadata)])
  }
}

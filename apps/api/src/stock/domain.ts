import type { DailyEntryInput, DispatchLineInput, ProductBalance, ProductId } from './types.js'
export const PRODUCT_CATALOG: Record<ProductId, { name: string; unit: string }> = {
  '500ml': { name: '500ml bottled water', unit: 'packs' },
  '16L': { name: '16L dispenser water', unit: 'units' },
}
export function assertBusinessDate(value: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value + 'T00:00:00.000Z')) || new Date(value + 'T00:00:00.000Z').toISOString().slice(0, 10) !== value) throw new Error('Business date must be a valid calendar date in YYYY-MM-DD format.')
}
export function assertQuantity(value: unknown, label: string, allowZero = true): asserts value is number {
  if (typeof value !== 'number' || (!Number.isSafeInteger(value) || value > 2147483647) || value < (allowZero ? 0 : 1)) throw new Error(label + ' must be a whole number ' + (allowZero ? 'greater than or equal to zero.' : 'greater than zero.'))
}
export function assertProductId(value: unknown): asserts value is ProductId {
  if (value !== '500ml' && value !== '16L') throw new Error('Product must be 500ml or 16L.')
}
export function validateDailyEntries(entries: DailyEntryInput[]): void {
  if (!Array.isArray(entries) || entries.length !== 2) throw new Error('Submit one daily entry for each product.')
  const seen = new Set<ProductId>()
  for (const entry of entries) {
    assertProductId(entry.productId)
    if (seen.has(entry.productId)) throw new Error('Each product may appear only once in a daily entry.')
    seen.add(entry.productId)
    assertQuantity(entry.opening, 'Opening stock')
    assertQuantity(entry.production, 'Production')
  }
  if (!seen.has('500ml') || !seen.has('16L')) throw new Error('Both 500ml and 16L daily entries are required.')
}
export function validateDispatchLines(lines: DispatchLineInput[]): void {
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > 2) throw new Error('A dispatch must contain at least one product line.')
  const seen = new Set<ProductId>()
  for (const line of lines) {
    assertProductId(line.productId)
    if (seen.has(line.productId)) throw new Error('A dispatch may contain only one line per product.')
    seen.add(line.productId)
    assertQuantity(line.quantity, 'Dispatch quantity', false)
  }
}
export function calculateProductBalance(productId: ProductId, opening: number, production: number, dispatched: number, physicalCount: number | null): ProductBalance {
  assertQuantity(opening, 'Opening stock')
  assertQuantity(production, 'Production')
  assertQuantity(dispatched, 'Dispatched quantity')
  if (physicalCount !== null) assertQuantity(physicalCount, 'Physical count')
  const available = opening + production
  const expectedClosing = available - dispatched
  if (expectedClosing < 0) throw new Error('Dispatches exceed available ' + productId + ' stock.')
  const variance = physicalCount === null ? null : physicalCount - expectedClosing
  return { productId, opening, production, available, dispatched, expectedClosing, physicalCount, variance, hasDiscrepancy: variance !== null && variance !== 0 }
}

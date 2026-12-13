export type ProductId = '500ml' | '16L'
export type DispatchLine = { product: ProductId; quantity: number }
export type Dispatch = { id: string; customer: string; driver: string; vehicle: string; destination: string; createdAt: string; lines: DispatchLine[] }
export type ProductDayInput = { opening: number; production: number; physicalCount?: number }
export type DailyStockInput = Record<ProductId, ProductDayInput>
export type ProductBalance = { opening: number; production: number; available: number; dispatched: number; expectedClosing: number; physicalCount: number | null; variance: number | null; hasDiscrepancy: boolean }

export const PRODUCTS: Record<ProductId, { name: string; unit: string }> = {
  '500ml': { name: '500ml bottled water', unit: 'packs' },
  '16L': { name: '16L dispenser water', unit: 'units' },
}

export function validateQuantity(value: number, field: string): void {
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
    throw new Error(`${field} must be a whole number greater than or equal to zero.`)
  }
}

export function calculateBalance(input: ProductDayInput, dispatches: Dispatch[], product: ProductId): ProductBalance {
  validateQuantity(input.opening, 'Opening stock')
  validateQuantity(input.production, 'Production')
  if (input.physicalCount !== undefined) validateQuantity(input.physicalCount, 'Physical count')

  const dispatched = dispatches.reduce((total, dispatch) => total + dispatch.lines
    .filter((line) => line.product === product)
    .reduce((lineTotal, line) => {
      validateQuantity(line.quantity, 'Dispatch quantity')
      if (line.quantity === 0) throw new Error('Dispatch quantity must be greater than zero.')
      return lineTotal + line.quantity
    }, 0), 0)

  const available = input.opening + input.production
  const expectedClosing = available - dispatched
  if (expectedClosing < 0) throw new Error(`Dispatches exceed available ${product} stock.`)
  const physicalCount = input.physicalCount ?? null
  const variance = physicalCount === null ? null : physicalCount - expectedClosing
  return { opening: input.opening, production: input.production, available, dispatched, expectedClosing, physicalCount, variance, hasDiscrepancy: variance !== null && variance !== 0 }
}

export function calculateDailyBalances(input: DailyStockInput, dispatches: Dispatch[]) {
  return { '500ml': calculateBalance(input['500ml'], dispatches, '500ml'), '16L': calculateBalance(input['16L'], dispatches, '16L') }
}

export function validateDispatch(dispatch: Dispatch, existing: Dispatch[]): void {
  if (!dispatch.id.trim()) throw new Error('Dispatch ID is required.')
  if (existing.some((item) => item.id.trim().toLowerCase() === dispatch.id.trim().toLowerCase())) throw new Error('This dispatch ID has already been used for this day.')
  if (!dispatch.customer.trim()) throw new Error('Customer is required.')
  if (!dispatch.lines.length) throw new Error('Add at least one product line.')
  for (const line of dispatch.lines) {
    validateQuantity(line.quantity, 'Dispatch quantity')
    if (line.quantity === 0) throw new Error('Dispatch quantity must be greater than zero.')
  }
}

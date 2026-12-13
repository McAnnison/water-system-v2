export type ProductId = '500ml' | '16L'
export type DailyEntryInput = { productId: ProductId; opening: number; production: number }
export type DispatchLineInput = { productId: ProductId; quantity: number }
export type CreateDispatchInput = { businessDate: string; dispatchId: string; customer: string; driver: string; vehicle: string; destination: string; lines: DispatchLineInput[] }
export type DispatchRecord = { id: string; customer: string; driver: string; vehicle: string; destination: string; lines: { product: ProductId; quantity: number }[]; createdAt: string; createdBy: string }
export type ProductBalance = { productId: ProductId; opening: number; production: number; available: number; dispatched: number; expectedClosing: number; physicalCount: number | null; variance: number | null; hasDiscrepancy: boolean }
export type DailyRegister = { businessDate: string; products: Record<ProductId, ProductBalance>; dispatches: DispatchRecord[] }
export type StockRepository = {
  getDailyRegister(date: string): Promise<DailyRegister>
  saveDailyEntries(date: string, entries: DailyEntryInput[], actorId: string): Promise<void>
  createDispatch(input: CreateDispatchInput, actorId: string): Promise<DispatchRecord>
  recordPhysicalCount(date: string, productId: ProductId, physicalCount: number, actorId: string): Promise<void>
}

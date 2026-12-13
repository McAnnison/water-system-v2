import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateBalance, calculateDailyBalances, validateDispatch, validateQuantity, type Dispatch, type DailyStockInput } from './domain.ts'

const baseInput: DailyStockInput = { '500ml': { opening: 100, production: 40 }, '16L': { opening: 25, production: 10 } }
const mixed: Dispatch = { id: 'DSP-001', customer: 'Test customer', driver: 'Test driver', vehicle: 'GT-0000-00', destination: 'Accra', createdAt: '2026-12-13T09:00:00.000Z', lines: [{ product: '500ml', quantity: 12 }, { product: '16L', quantity: 4 }] }

test('calculates available and expected closing for 500ml packs', () => {
  const result = calculateBalance(baseInput['500ml'], [mixed], '500ml')
  assert.equal(result.available, 140); assert.equal(result.dispatched, 12); assert.equal(result.expectedClosing, 128)
})
test('supports one dispatch header with both products', () => {
  const result = calculateDailyBalances(baseInput, [mixed])
  assert.equal(result['500ml'].dispatched, 12); assert.equal(result['16L'].dispatched, 4); assert.equal(result['16L'].expectedClosing, 31)
})
test('aggregates multiple dispatches from their line items', () => {
  const second: Dispatch = { ...mixed, id: 'DSP-002', lines: [{ product: '500ml', quantity: 8 }] }
  const result = calculateBalance(baseInput['500ml'], [mixed, second], '500ml')
  assert.equal(result.dispatched, 20); assert.equal(result.expectedClosing, 120)
})
test('keeps physical count separate and calculates signed variance', () => {
  const short = calculateBalance({ opening: 100, production: 0, physicalCount: 95 }, [], '500ml')
  const surplus = calculateBalance({ opening: 100, production: 0, physicalCount: 105 }, [], '500ml')
  const exact = calculateBalance({ opening: 100, production: 0, physicalCount: 100 }, [], '500ml')
  assert.equal(short.expectedClosing, 100); assert.equal(short.variance, -5); assert.equal(short.hasDiscrepancy, true)
  assert.equal(surplus.variance, 5); assert.equal(exact.variance, 0); assert.equal(exact.hasDiscrepancy, false)
})
test('rejects negative, fractional and non-finite quantities', () => {
  assert.throws(() => validateQuantity(-1, 'Opening stock'), /whole number/)
  assert.throws(() => validateQuantity(1.5, 'Production'), /whole number/)
  assert.throws(() => validateQuantity(Number.NaN, 'Dispatch quantity'), /whole number/)
})
test('rejects duplicate dispatch IDs case-insensitively', () => assert.throws(() => validateDispatch({ ...mixed, id: 'dsp-001' }, [mixed]), /already been used/))
test('rejects empty customer, empty product lines and zero dispatch quantities', () => {
  assert.throws(() => validateDispatch({ ...mixed, customer: ' ' }, []), /Customer is required/)
  assert.throws(() => validateDispatch({ ...mixed, lines: [] }, []), /at least one product line/)
  assert.throws(() => validateDispatch({ ...mixed, lines: [{ product: '500ml', quantity: 0 }] }, []), /greater than zero/)
})
test('rejects dispatches that would create negative expected stock', () => {
  assert.throws(() => calculateBalance({ opening: 2, production: 0 }, [{ ...mixed, lines: [{ product: '500ml', quantity: 3 }] }], '500ml'), /exceed available/)
})

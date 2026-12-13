import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateBalance,
  calculateDailyBalances,
  validateDispatch,
  validateQuantity,
  type Dispatch,
  type DailyStockInput,
} from './domain.ts'

const baseInput: DailyStockInput = {
  '500ml': { opening: 100, production: 40 },
  '16L': { opening: 25, production: 10 },
}

const mixedDispatch: Dispatch = {
  id: 'DSP-001',
  customer: 'Test customer',
  driver: 'Test driver',
  vehicle: 'GT-0000-00',
  destination: 'Accra',
  createdAt: '2026-12-13T09:00:00.000Z',
  lines: [
    { product: '500ml', quantity: 12 },
    { product: '16L', quantity: 4 },
  ],
}

test('calculates available stock and expected closing for 500ml packs', () => {
  const result = calculateBalance(baseInput['500ml'], [mixedDispatch], '500ml')
  assert.equal(result.available, 140)
  assert.equal(result.dispatched, 12)
  assert.equal(result.expectedClosing, 128)
})

test('supports a single dispatch containing both products', () => {
  const result = calculateDailyBalances(baseInput, [mixedDispatch])
  assert.equal(result['500ml'].dispatched, 12)
  assert.equal(result['16L'].dispatched, 4)
  assert.equal(result['16L'].expectedClosing, 31)
})

test('aggregates multiple dispatches by product, not by header', () => {
  const second: Dispatch = { ...mixedDispatch, id: 'DSP-002', lines: [{ product: '500ml', quantity: 8 }] }
  const result = calculateBalance(baseInput['500ml'], [mixedDispatch, second], '500ml')
  assert.equal(result.dispatched, 20)
  assert.equal(result.expectedClosing, 120)
})

test('calculates positive and negative physical variances without overwriting expected stock', () => {
  const positive = calculateBalance({ opening: 100, production: 0, physicalCount: 95 }, [], '500ml')
  const negative = calculateBalance({ opening: 100, production: 0, physicalCount: 105 }, [], '500ml')
  const exact = calculateBalance({ opening: 100, production: 0, physicalCount: 100 }, [], '500ml')
  assert.equal(positive.expectedClosing, 100)
  assert.equal(positive.variance, -5)
  assert.equal(positive.hasDiscrepancy, true)
  assert.equal(negative.variance, 5)
  assert.equal(exact.variance, 0)
  assert.equal(exact.hasDiscrepancy, false)
})

test('rejects negative, fractional and non-finite quantities', () => {
  assert.throws(() => validateQuantity(-1, 'Opening stock'), /whole number/)
  assert.throws(() => validateQuantity(1.5, 'Production'), /whole number/)
  assert.throws(() => validateQuantity(Number.NaN, 'Dispatch quantity'), /whole number/)
})

test('rejects duplicate dispatch IDs case-insensitively', () => {
  assert.throws(() => validateDispatch({ ...mixedDispatch, id: 'dsp-001' }, [mixedDispatch]), /already been used/)
})

test('rejects dispatches without a customer or product lines', () => {
  assert.throws(() => validateDispatch({ ...mixedDispatch, customer: ' ' }, []), /Customer is required/)
  assert.throws(() => validateDispatch({ ...mixedDispatch, lines: [] }, []), /at least one product line/)
})

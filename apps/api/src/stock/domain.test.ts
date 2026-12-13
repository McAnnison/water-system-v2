import test from 'node:test'
import assert from 'node:assert/strict'
import { assertBusinessDate, assertQuantity, calculateProductBalance, validateDailyEntries, validateDispatchLines } from './domain.js'
test('calculates available stock, expected closing and signed variance', () => {
  const balance = calculateProductBalance('500ml', 100, 40, 12, 120)
  assert.equal(balance.available, 140); assert.equal(balance.expectedClosing, 128); assert.equal(balance.variance, -8); assert.equal(balance.hasDiscrepancy, true)
})
test('reports zero variance when physical count matches', () => {
  const balance = calculateProductBalance('16L', 20, 5, 5, 20)
  assert.equal(balance.variance, 0); assert.equal(balance.hasDiscrepancy, false)
})
test('rejects dispatches beyond available stock', () => assert.throws(() => calculateProductBalance('500ml', 5, 0, 6, null), /exceed available/))
test('requires daily entries for both products', () => {
  validateDailyEntries([{ productId: '500ml', opening: 10, production: 2 }, { productId: '16L', opening: 3, production: 1 }])
  assert.throws(() => validateDailyEntries([{ productId: '500ml', opening: 10, production: 2 }]), /each product/)
})
test('rejects negative, fractional and unsafe quantities', () => {
  assert.throws(() => assertQuantity(-1, 'Opening stock'), /whole number/)
  assert.throws(() => assertQuantity(1.5, 'Production'), /whole number/)
  assert.throws(() => assertQuantity(Number.MAX_SAFE_INTEGER + 1, 'Count'), /whole number/)
})
test('supports mixed-product dispatch and rejects duplicate product lines', () => {
  validateDispatchLines([{ productId: '500ml', quantity: 2 }, { productId: '16L', quantity: 1 }])
  assert.throws(() => validateDispatchLines([{ productId: '500ml', quantity: 2 }, { productId: '500ml', quantity: 1 }]), /one line per product/)
})
test('validates ISO business dates', () => {
  assertBusinessDate('2026-12-13')
  assert.throws(() => assertBusinessDate('13-12-2026'), /YYYY-MM-DD/)
})

test('rejects impossible calendar dates', () => {
  assert.throws(() => assertBusinessDate('2026-02-30'), /valid calendar date/)
})
test('rejects quantities larger than PostgreSQL integer range', () => {
  assert.throws(() => assertQuantity(2147483648, 'Opening stock'), /whole number/)
})

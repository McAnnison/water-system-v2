import test from 'node:test'
import assert from 'node:assert/strict'
import {
  assertCanAccessLocation,
  assertCanApproveStockCorrection,
  assertCanAssignRole,
  canAccessFinance,
  canManageUsers,
  type ActorContext,
  type AppRole,
} from './policy.js'

const actor = (role: AppRole, assignedLocationIds: string[] = []): ActorContext => ({
  userId: 'user-test',
  role,
  assignedLocationIds,
})

test('CEO can assign every role', () => {
  for (const role of ['CEO', 'Admin', 'Factory Supervisor', 'Field Manager', 'Staff'] as AppRole[]) {
    assertCanAssignRole(actor('CEO'), role)
  }
})

test('Admin can assign operational roles but not CEO or Admin', () => {
  for (const role of ['Factory Supervisor', 'Field Manager', 'Staff'] as AppRole[]) {
    assertCanAssignRole(actor('Admin'), role)
  }
  assert.throws(() => assertCanAssignRole(actor('Admin'), 'CEO'))
  assert.throws(() => assertCanAssignRole(actor('Admin'), 'Admin'))
})

test('operational roles cannot manage accounts', () => {
  for (const role of ['Factory Supervisor', 'Field Manager', 'Staff'] as AppRole[]) {
    assert.equal(canManageUsers(actor(role)), false)
    assert.throws(() => assertCanAssignRole(actor(role), 'Staff'))
  }
})

test('CEO and Admin have finance access; operational roles do not', () => {
  assert.equal(canAccessFinance(actor('CEO')), true)
  assert.equal(canAccessFinance(actor('Admin')), true)
  assert.equal(canAccessFinance(actor('Factory Supervisor')), false)
  assert.equal(canAccessFinance(actor('Field Manager')), false)
  assert.equal(canAccessFinance(actor('Staff')), false)
})

test('Factory Supervisor can approve stock corrections', () => {
  assertCanApproveStockCorrection(actor('Factory Supervisor'))
  assertCanApproveStockCorrection(actor('CEO'))
  assertCanApproveStockCorrection(actor('Admin'))
  assert.throws(() => assertCanApproveStockCorrection(actor('Field Manager')))
  assert.throws(() => assertCanApproveStockCorrection(actor('Staff')))
})

test('CEO/Admin can access all locations while operational roles require assignment', () => {
  assert.doesNotThrow(() => assertCanAccessLocation(actor('CEO'), 'site-b'))
  assert.doesNotThrow(() => assertCanAccessLocation(actor('Admin'), 'site-b'))
  assert.doesNotThrow(() => assertCanAccessLocation(actor('Factory Supervisor', ['site-a']), 'site-a'))
  assert.throws(() => assertCanAccessLocation(actor('Factory Supervisor', ['site-a']), 'site-b'))
  assert.throws(() => assertCanAccessLocation(actor('Staff'), 'site-a'))
})

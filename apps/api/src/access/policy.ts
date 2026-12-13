export type AppRole = 'CEO' | 'Admin' | 'Factory Supervisor' | 'Field Manager' | 'Staff'
export type ActorContext = {
  userId: string
  role: AppRole
  assignedLocationIds: readonly string[]
}

const operationalRoles: readonly AppRole[] = ['Factory Supervisor', 'Field Manager', 'Staff']

/** CEO may assign every role; Admin may assign operational roles only. */
export function canAssignRole(actor: ActorContext, targetRole: AppRole): boolean {
  if (actor.role === 'CEO') return true
  return actor.role === 'Admin' && operationalRoles.includes(targetRole)
}

export function canManageUsers(actor: ActorContext): boolean {
  return actor.role === 'CEO' || actor.role === 'Admin'
}

export function canAccessFinance(actor: ActorContext): boolean {
  return actor.role === 'CEO' || actor.role === 'Admin'
}

export function canApproveStockCorrection(actor: ActorContext): boolean {
  return actor.role === 'CEO' || actor.role === 'Admin' || actor.role === 'Factory Supervisor'
}

/** CEO/Admin are cross-location; operational roles must have an explicit assignment. */
export function canAccessLocation(actor: ActorContext, locationId: string): boolean {
  if (actor.role === 'CEO' || actor.role === 'Admin') return true
  return actor.assignedLocationIds.includes(locationId)
}

export function assertCanAssignRole(actor: ActorContext, targetRole: AppRole): void {
  if (!canAssignRole(actor, targetRole)) {
    throw new Error(`Role ${actor.role} cannot assign role ${targetRole}.`)
  }
}

export function assertCanAccessLocation(actor: ActorContext, locationId: string): void {
  if (!canAccessLocation(actor, locationId)) {
    throw new Error('The authenticated user is not assigned to this location.')
  }
}

export function assertCanApproveStockCorrection(actor: ActorContext): void {
  if (!canApproveStockCorrection(actor)) {
    throw new Error('The authenticated user cannot approve stock corrections.')
  }
}

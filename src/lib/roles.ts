/**
 * Role Management Utilities
 * 
 * Supports multiple roles per user:
 * - A user can be both DJ and Admin
 * - Roles are stored in an array: roles: ['guest', 'dj', 'admin']
 * - Primary role is stored in 'role' field for backward compatibility
 */

export type Role = 'guest' | 'dj' | 'admin'

export interface UserWithRoles {
  id: string
  email?: string
  display_name?: string
  role: Role
  roles?: Role[]
  [key: string]: any
}

/**
 * Get all roles for a user (including primary role)
 */
export function getUserRoles(user: UserWithRoles | null): Role[] {
  if (!user) return ['guest']
  
  // If user has roles array, use it
  if (user.roles && Array.isArray(user.roles) && user.roles.length > 0) {
    return user.roles
  }
  
  // Otherwise, fall back to single role
  return [user.role || 'guest']
}

/**
 * Check if user has a specific role
 */
export function hasRole(user: UserWithRoles | null, role: Role): boolean {
  const roles = getUserRoles(user)
  return roles.includes(role)
}

/**
 * Check if user is a DJ
 */
export function isDJ(user: UserWithRoles | null): boolean {
  return hasRole(user, 'dj')
}

/**
 * Check if user is an Admin
 */
export function isAdmin(user: UserWithRoles | null): boolean {
  return hasRole(user, 'admin')
}

/**
 * Check if user is a Guest (only guest, no other roles)
 */
export function isGuest(user: UserWithRoles | null): boolean {
  const roles = getUserRoles(user)
  return roles.length === 1 && roles[0] === 'guest'
}

/**
 * Get primary role (highest priority)
 * Priority: admin > dj > guest
 */
export function getPrimaryRole(user: UserWithRoles | null): Role {
  const roles = getUserRoles(user)
  
  if (roles.includes('admin')) return 'admin'
  if (roles.includes('dj')) return 'dj'
  return 'guest'
}

/**
 * Add a role to a user
 */
export function addRole(currentRoles: Role[], newRole: Role): Role[] {
  const roles = [...currentRoles]
  
  // Remove 'guest' if adding a higher role
  if (newRole !== 'guest' && roles.includes('guest') && roles.length > 1) {
    const index = roles.indexOf('guest')
    roles.splice(index, 1)
  }
  
  // Add new role if not already present
  if (!roles.includes(newRole)) {
    roles.push(newRole)
  }
  
  return roles
}

/**
 * Remove a role from a user
 */
export function removeRole(currentRoles: Role[], roleToRemove: Role): Role[] {
  let roles = currentRoles.filter(r => r !== roleToRemove)
  
  // If no roles left, default to guest
  if (roles.length === 0) {
    roles = ['guest']
  }
  
  return roles
}

/**
 * Toggle a role (add if not present, remove if present)
 */
export function toggleRole(currentRoles: Role[], role: Role): Role[] {
  if (currentRoles.includes(role)) {
    return removeRole(currentRoles, role)
  } else {
    return addRole(currentRoles, role)
  }
}

/**
 * Get role badge color
 */
export function getRoleBadgeColor(role: Role): string {
  switch (role) {
    case 'admin':
      return 'bg-yellow-100 text-yellow-700 border-yellow-200'
    case 'dj':
      return 'bg-blue-100 text-blue-700 border-blue-200'
    case 'guest':
      return 'bg-gray-100 text-gray-700 border-gray-200'
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200'
  }
}

/**
 * Get role icon gradient
 */
export function getRoleIconGradient(role: Role): string {
  switch (role) {
    case 'admin':
      return 'from-yellow-500 to-orange-500'
    case 'dj':
      return 'from-blue-400 to-blue-600'
    case 'guest':
      return 'from-gray-400 to-gray-600'
    default:
      return 'from-gray-400 to-gray-600'
  }
}

/**
 * Format roles for display
 */
export function formatRoles(roles: Role[]): string {
  if (roles.length === 0) return 'GUEST'
  if (roles.length === 1) return roles[0].toUpperCase()
  
  // Sort by priority
  const sorted = [...roles].sort((a, b) => {
    const priority = { admin: 3, dj: 2, guest: 1 }
    return (priority[b] || 0) - (priority[a] || 0)
  })
  
  return sorted.map(r => r.toUpperCase()).join(' + ')
}


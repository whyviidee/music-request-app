/**
 * Generates a unique 6-character event access code
 * Uses alphanumeric characters excluding confusing ones (0, O, 1, I, L)
 */
export function generateEventCode(): string {
  // Exclude confusing characters: 0/O, 1/I/L
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let code = ''
  
  for (let i = 0; i < 6; i++) {
    const randomIndex = Math.floor(Math.random() * chars.length)
    code += chars.charAt(randomIndex)
  }
  
  return code
}

/**
 * Validates an event code format
 */
export function isValidEventCode(code: string): boolean {
  // 6 alphanumeric characters
  return /^[A-Z0-9]{6}$/i.test(code)
}

/**
 * Normalizes an event code (uppercase, trim)
 */
export function normalizeEventCode(code: string): string {
  return code.trim().toUpperCase()
}


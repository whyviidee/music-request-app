/**
 * Generates a unique 4-digit event access code
 * Uses numeric characters only for simplicity
 */
export function generateEventCode(): string {
  // Use only digits 0-9 for simplicity
  const chars = '0123456789'
  let code = ''
  
  for (let i = 0; i < 4; i++) {
    const randomIndex = Math.floor(Math.random() * chars.length)
    code += chars.charAt(randomIndex)
  }
  
  return code
}

/**
 * Validates an event code format
 */
export function isValidEventCode(code: string): boolean {
  // 4 numeric characters
  return /^[0-9]{4}$/.test(code)
}

/**
 * Normalizes an event code (trim whitespace)
 */
export function normalizeEventCode(code: string): string {
  return code.trim()
}


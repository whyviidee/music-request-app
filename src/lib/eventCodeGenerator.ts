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
 * Generates a unique 4-digit event access code that doesn't exist in the database
 * @param existingCodes Array of existing access codes to avoid
 * @returns A unique 4-digit code
 */
export function generateUniqueEventCode(existingCodes: string[]): string {
  let attempts = 0
  const maxAttempts = 100 // Prevent infinite loops
  
  while (attempts < maxAttempts) {
    const code = generateEventCode()
    
    // Check if this code already exists
    if (!existingCodes.includes(code)) {
      return code
    }
    
    attempts++
  }
  
  // If we can't find a unique code after maxAttempts, throw an error
  throw new Error('Unable to generate unique access code. Please try again.')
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


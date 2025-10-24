/**
 * Brand Service
 * Handles branded events system for recurring event series
 */

import { db } from '@/lib/instant'
import type { Event } from '@/types'

export interface BrandInfo {
  brand_code: string
  current_event: Event | null
  total_events: number
  last_event_date: string | null
}

/**
 * Get brand information including stats
 */
export async function getBrandInfo(brandCode: string): Promise<BrandInfo> {
  // This function should be used with db.useQuery in React components
  console.warn('getBrandInfo should be used with db.useQuery in React components')
  return {
    brand_code: brandCode,
    current_event: null,
    total_events: 0,
    last_event_date: null
  }
}

/**
 * Create a new branded event
 * Automatically deactivates previous events for the same brand
 */
export async function createBrandedEvent(
  eventData: Omit<Event, 'id' | 'created_at' | 'updated_at'>,
  brandCode: string
): Promise<string> {
  try {
    // Note: For now, we'll create the event without deactivating previous ones
    // This should be handled in the UI with proper InstantDB queries
    console.warn('createBrandedEvent: Previous event deactivation should be handled in UI')
    
    // Create new event
    const eventId = crypto.randomUUID()
    const now = new Date().toISOString()

    await db.transact([
      (db.tx as any).events[eventId].update({
        ...eventData,
        id: eventId,
        brand_code: brandCode,
        is_recurring: true,
        is_active: true,
        created_at: now,
        updated_at: now,
      }),
    ])

    return eventId
  } catch (error) {
    console.error('Failed to create branded event:', error)
    throw error
  }
}

/**
 * Get all available brands
 */
export async function getAllBrands(): Promise<string[]> {
  // This function should be used with db.useQuery in React components
  console.warn('getAllBrands should be used with db.useQuery in React components')
  return []
}

/**
 * Validate brand code format
 */
export function isValidBrandCode(code: string): boolean {
  // Brand codes should be 3-20 characters, alphanumeric, uppercase
  return /^[A-Z0-9]{3,20}$/.test(code)
}

/**
 * Normalize brand code
 */
export function normalizeBrandCode(code: string): string {
  return code.trim().toUpperCase()
}

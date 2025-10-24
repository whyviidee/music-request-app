/**
 * Event Time Utilities
 * Helper functions for handling event start and end times
 */

/**
 * Calculate event times with fixed 6-hour duration
 * @param eventDate - The event date (YYYY-MM-DD)
 * @param startTime - Start time (HH:MM)
 * @returns Object with startsAt and endsAt ISO strings
 */
export function calculateEventTimes(
  eventDate: string,
  startTime: string
): { startsAt: string; endsAt: string } {
  // Special handling for midnight events
  // When user selects "Friday midnight", they mean "Saturday 00:00" (start of Saturday)
  let actualEventDate = eventDate
  let actualStartTime = startTime
  
  if (startTime === '00:00') {
    // Midnight means "start of the next day"
    const nextDay = new Date(eventDate)
    nextDay.setDate(nextDay.getDate() + 1)
    actualEventDate = nextDay.toISOString().split('T')[0]
    actualStartTime = '00:00' // Keep as 00:00 but on the next day
  }
  
  const startsAt = `${actualEventDate}T${actualStartTime}:00`
  
  // Always 6 hours duration
  const startDate = new Date(startsAt)
  const endDate = new Date(startDate.getTime() + (6 * 60 * 60 * 1000)) // +6 hours
  const endsAt = endDate.toISOString()

  return { startsAt, endsAt }
}

/**
 * Parse event times from ISO strings back to date and time components
 * @param startsAt - ISO start time string
 * @param endsAt - ISO end time string
 * @returns Object with parsed date and times
 */
export function parseEventTimes(startsAt: string, endsAt: string): {
  eventDate: string
  startTime: string
  isOvernight: boolean
} {
  const startDate = new Date(startsAt)
  const endDate = new Date(endsAt)
  
  const eventDate = startsAt.split('T')[0]
  const startTime = startsAt.split('T')[1].substring(0, 5) // HH:MM
  
  // Check if it's an overnight event (6 hours can span multiple days)
  const isOvernight = endDate.getDate() !== startDate.getDate()
  
  return {
    eventDate,
    startTime,
    isOvernight
  }
}

/**
 * Format event duration (always 6 hours)
 * @param startsAt - ISO start time string
 * @param endsAt - ISO end time string
 * @returns Formatted duration string
 */
export function formatEventDuration(startsAt: string, endsAt: string): string {
  return '6 horas'
}

/**
 * Validate event start time
 * @param startTime - Start time (HH:MM)
 * @returns Validation result
 */
export function validateEventTimes(startTime: string): {
  isValid: boolean
  error?: string
} {
  // Parse time
  const startParts = startTime.split(':')
  
  if (startParts.length !== 2) {
    return { isValid: false, error: 'Formato de hora inválido' }
  }
  
  const startHour = parseInt(startParts[0])
  const startMinute = parseInt(startParts[1])
  
  // Validate hour range
  if (startHour < 0 || startHour > 23) {
    return { isValid: false, error: 'Hora deve estar entre 00:00 e 23:59' }
  }
  
  // Validate minute range
  if (startMinute < 0 || startMinute > 59) {
    return { isValid: false, error: 'Minutos devem estar entre 00 e 59' }
  }
  
  return { isValid: true }
}

/**
 * Format event date for display, handling midnight events correctly
 * @param dateStr - ISO date string
 * @returns Formatted date string showing the day users expect
 */
export function formatEventDateForDisplay(dateStr: string): string {
  const date = new Date(dateStr)
  
  // Special handling for midnight events
  // If the event starts at 00:00, show the previous day (as users expect)
  const hour = date.getHours()
  const minute = date.getMinutes()
  
  if (hour === 0 && minute === 0) {
    // Midnight event - show the previous day
    const previousDay = new Date(date)
    previousDay.setDate(previousDay.getDate() - 1)
    return previousDay.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }
  
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

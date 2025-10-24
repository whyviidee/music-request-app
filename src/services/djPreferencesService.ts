/**
 * DJ Preferences Service
 * Manages DJ settings and learning system
 */

import { db } from '@/lib/instant'

export interface DJPreferences {
  dj_id: string
  auto_accept_threshold?: number // Auto-accept database matches above this confidence
  ask_user_threshold?: number // Ask user for matches below this confidence
  show_preview?: boolean
  show_bpm_info?: boolean
  batch_mode?: boolean
  keyboard_shortcuts?: boolean
  created_at: string
  updated_at: string
}

export interface ConfirmationStats {
  total_confirmations: number
  accepted_count: number
  rejected_count: number
  user_asked_count: number
  average_confidence_accepted: number
  average_confidence_rejected: number
  most_common_corrections: Array<{
    correction: string
    count: number
  }>
}

/**
 * Get DJ preferences
 */
export async function getDJPreferences(djId: string): Promise<DJPreferences | null> {
  try {
    // This should be used with db.useQuery in React components
    console.warn('getDJPreferences should be used with db.useQuery in React components')
    return null
  } catch (error) {
    console.error('Failed to get DJ preferences:', error)
    return null
  }
}

/**
 * Create or update DJ preferences
 */
export async function updateDJPreferences(
  djId: string, 
  preferences: Partial<Omit<DJPreferences, 'dj_id' | 'created_at' | 'updated_at'>>
): Promise<void> {
  try {
    const now = new Date().toISOString()
    
    await db.transact([
      (db.tx as any).dj_preferences[djId].update({
        dj_id: djId,
        ...preferences,
        updated_at: now,
        created_at: now, // Will be ignored if record exists
      }),
    ])
  } catch (error) {
    console.error('Failed to update DJ preferences:', error)
    throw error
  }
}

/**
 * Get default DJ preferences
 */
export function getDefaultDJPreferences(): Partial<DJPreferences> {
  return {
    auto_accept_threshold: 95, // Auto-accept database matches above 95%
    ask_user_threshold: 60, // Ask user for matches below 60%
    show_preview: true,
    show_bpm_info: true,
    batch_mode: false,
    keyboard_shortcuts: true,
  }
}

/**
 * Record a song confirmation decision
 */
export async function recordConfirmationDecision(
  requestId: string,
  djId: string,
  userId: string,
  originalInput: string,
  suggestedMatch: string,
  confidenceScore: number,
  source: 'database' | 'spotify' | 'openai',
  djDecision: 'accepted' | 'rejected' | 'user_asked',
  userResponse?: 'confirmed' | 'rejected' | 'corrected',
  finalResult?: string,
  processingTimeMs?: number
): Promise<void> {
  try {
    const now = new Date().toISOString()
    
    await db.transact([
      (db.tx as any).song_confirmations[crypto.randomUUID()].update({
        request_id: requestId,
        dj_id: djId,
        user_id: userId,
        original_input: originalInput,
        suggested_match: suggestedMatch,
        confidence_score: confidenceScore,
        source: source,
        dj_decision: djDecision,
        user_response: userResponse,
        final_result: finalResult,
        processing_time_ms: processingTimeMs,
        created_at: now,
      }),
    ])
  } catch (error) {
    console.error('Failed to record confirmation decision:', error)
    throw error
  }
}

/**
 * Get DJ confirmation statistics
 */
export async function getDJConfirmationStats(djId: string): Promise<ConfirmationStats> {
  try {
    // This should be used with db.useQuery in React components
    console.warn('getDJConfirmationStats should be used with db.useQuery in React components')
    return {
      total_confirmations: 0,
      accepted_count: 0,
      rejected_count: 0,
      user_asked_count: 0,
      average_confidence_accepted: 0,
      average_confidence_rejected: 0,
      most_common_corrections: []
    }
  } catch (error) {
    console.error('Failed to get DJ confirmation stats:', error)
    return {
      total_confirmations: 0,
      accepted_count: 0,
      rejected_count: 0,
      user_asked_count: 0,
      average_confidence_accepted: 0,
      average_confidence_rejected: 0,
      most_common_corrections: []
    }
  }
}

/**
 * Learn from DJ patterns and suggest optimal thresholds
 */
export function suggestOptimalThresholds(stats: ConfirmationStats): {
  suggested_auto_accept: number
  suggested_ask_user: number
  reasoning: string[]
} {
  const reasoning: string[] = []
  let suggested_auto_accept = 95
  let suggested_ask_user = 60

  // Analyze acceptance patterns
  if (stats.average_confidence_accepted > 0) {
    if (stats.average_confidence_accepted > 90) {
      suggested_auto_accept = Math.min(95, stats.average_confidence_accepted - 5)
      reasoning.push(`You typically accept songs with ${Math.round(stats.average_confidence_accepted)}% confidence`)
    } else {
      suggested_auto_accept = 90
      reasoning.push('You prefer to review songs manually')
    }
  }

  // Analyze rejection patterns
  if (stats.average_confidence_rejected > 0) {
    if (stats.average_confidence_rejected < 70) {
      suggested_ask_user = Math.max(50, stats.average_confidence_rejected + 10)
      reasoning.push(`You typically reject songs below ${Math.round(stats.average_confidence_rejected)}% confidence`)
    }
  }

  // Analyze user interaction patterns
  const userAskRate = stats.user_asked_count / Math.max(stats.total_confirmations, 1)
  if (userAskRate > 0.3) {
    suggested_ask_user = Math.max(40, suggested_ask_user - 10)
    reasoning.push('You frequently ask users for confirmation - lowering threshold')
  }

  return {
    suggested_auto_accept: Math.round(suggested_auto_accept),
    suggested_ask_user: Math.round(suggested_ask_user),
    reasoning
  }
}

/**
 * Get smart suggestions based on DJ history
 */
export function getSmartSuggestions(
  confidence: number,
  source: 'database' | 'spotify' | 'openai',
  stats: ConfirmationStats
): string[] {
  const suggestions: string[] = []

  // Confidence-based suggestions
  if (confidence >= 95) {
    suggestions.push('🎯 Exact match - safe to accept')
  } else if (confidence >= 85) {
    suggestions.push('✅ High confidence - probably correct')
  } else if (confidence >= 70) {
    suggestions.push('⚠️ Good match but verify details')
  } else {
    suggestions.push('❓ Low confidence - user confirmation recommended')
  }

  // Pattern-based suggestions
  if (stats.average_confidence_accepted > 0 && confidence >= stats.average_confidence_accepted) {
    suggestions.push('📊 Above your typical acceptance threshold')
  }

  if (stats.average_confidence_rejected > 0 && confidence <= stats.average_confidence_rejected) {
    suggestions.push('📉 Below your typical rejection threshold')
  }

  // Source-specific suggestions
  if (source === 'database') {
    suggestions.push('📚 Found in song database')
    if (stats.accepted_count > 0) {
      const dbAcceptRate = stats.accepted_count / Math.max(stats.total_confirmations, 1)
      if (dbAcceptRate > 0.8) {
        suggestions.push('💡 You usually accept database matches')
      }
    }
  }

  return suggestions
}

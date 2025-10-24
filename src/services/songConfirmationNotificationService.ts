/**
 * User Notification Service
 * Handles song confirmation notifications to users
 */

import { db } from '@/lib/instant'
import { notifyRequestStatusChange } from './notificationService'

export interface SongConfirmationNotification {
  requestId: string
  userId: string
  djId: string
  originalInput: {
    title: string
    artist: string
  }
  suggestedMatch: {
    title: string
    artist: string
    album?: string
    year?: number
    genre?: string
    bpm?: number
    albumArt?: string
    spotifyUrl?: string
  }
  confidence: number
  source: 'database' | 'spotify' | 'openai'
}

/**
 * Send song confirmation request to user
 */
export async function sendSongConfirmationToUser(
  notification: SongConfirmationNotification
): Promise<void> {
  try {
    const { requestId, userId, djId, originalInput, suggestedMatch, confidence, source } = notification

    // Create a rich notification with song details
    const notificationData = {
      type: 'song_confirmation',
      title: '🎵 Song Confirmation Needed',
      message: `DJ found: "${suggestedMatch.title}" - "${suggestedMatch.artist}". Is this the song you requested?`,
      data: {
        requestId,
        originalInput,
        suggestedMatch,
        confidence,
        source,
        djId,
        actions: [
          { id: 'confirm', label: '✅ Yes, that\'s it!', action: 'confirmed' },
          { id: 'reject', label: '❌ Not quite', action: 'rejected' },
          { id: 'preview', label: '🎵 Preview', action: 'preview' }
        ]
      }
    }

    // Send notification
    await db.transact([
      (db.tx as any).notifications[crypto.randomUUID()].update({
        user_id: userId,
        type: notificationData.type,
        title: notificationData.title,
        message: notificationData.message,
        data: notificationData.data,
        read: false,
        created_at: new Date().toISOString(),
      }),
    ])

    console.log(`📤 Sent song confirmation to user ${userId} for request ${requestId}`)
  } catch (error) {
    console.error('Failed to send song confirmation to user:', error)
    throw error
  }
}

/**
 * Handle user response to song confirmation
 */
export async function handleUserSongConfirmationResponse(
  requestId: string,
  userId: string,
  response: 'confirmed' | 'rejected' | 'corrected',
  correction?: {
    title?: string
    artist?: string
  }
): Promise<void> {
  try {
    const now = new Date().toISOString()

    // Update the request with user response
    await db.transact([
      (db.tx as any).requests[requestId].update({
        user_response: response,
        confirmation_notes: correction ? JSON.stringify(correction) : undefined,
        updated_at: now,
      }),
    ])

    // Send notification back to DJ
    const djNotification = {
      type: 'user_song_response',
      title: '👤 User Responded to Song Confirmation',
      message: response === 'confirmed' 
        ? 'User confirmed the song match'
        : response === 'rejected'
        ? 'User rejected the song match'
        : 'User provided correction',
      data: {
        requestId,
        userId,
        response,
        correction,
        timestamp: now
      }
    }

    // Find the DJ who made the request (this would need to be passed in or queried)
    // For now, we'll create a generic notification
    console.log(`📤 User ${userId} responded to song confirmation: ${response}`)

  } catch (error) {
    console.error('Failed to handle user song confirmation response:', error)
    throw error
  }
}

/**
 * Create user-friendly song confirmation message
 */
export function createSongConfirmationMessage(
  originalInput: { title: string; artist: string },
  suggestedMatch: { title: string; artist: string; album?: string; year?: number; genre?: string; bpm?: number },
  confidence: number,
  source: 'database' | 'spotify' | 'openai'
): string {
  const confidenceText = confidence >= 90 ? 'exact match' : 
                        confidence >= 75 ? 'high confidence match' : 
                        confidence >= 60 ? 'good match' : 'possible match'

  const sourceText = source === 'database' ? 'our song database' :
                    source === 'spotify' ? 'Spotify' : 'AI search'

  return `🎵 DJ found a ${confidenceText} for your request!

**You requested:** "${originalInput.title}" - "${originalInput.artist}"
**Found:** "${suggestedMatch.title}" - "${suggestedMatch.artist}"

${suggestedMatch.year ? `📅 ${suggestedMatch.year}` : ''}
${suggestedMatch.genre ? `🎭 ${suggestedMatch.genre}` : ''}
${suggestedMatch.bpm ? `🎚️ ${suggestedMatch.bpm} BPM` : ''}

Found via ${sourceText} (${Math.round(confidence)}% confidence)

Is this the song you meant?`
}

/**
 * Create song preview notification
 */
export function createSongPreviewNotification(
  suggestedMatch: { title: string; artist: string; spotifyUrl?: string; albumArt?: string }
): string {
  return `🎵 **${suggestedMatch.title}** - ${suggestedMatch.artist}

${suggestedMatch.spotifyUrl ? `🔗 [Preview on Spotify](${suggestedMatch.spotifyUrl})` : ''}

Does this sound right?`
}

/**
 * Get notification template for different confirmation types
 */
export function getConfirmationNotificationTemplate(
  type: 'high_confidence' | 'medium_confidence' | 'low_confidence' | 'preview'
): {
  title: string
  icon: string
  color: string
} {
  switch (type) {
    case 'high_confidence':
      return {
        title: '🎯 High Confidence Match Found',
        icon: '🎯',
        color: 'text-green-600'
      }
    case 'medium_confidence':
      return {
        title: '⚠️ Song Match Found',
        icon: '⚠️',
        color: 'text-yellow-600'
      }
    case 'low_confidence':
      return {
        title: '❓ Possible Song Match',
        icon: '❓',
        color: 'text-red-600'
      }
    case 'preview':
      return {
        title: '🎵 Preview Song',
        icon: '🎵',
        color: 'text-blue-600'
      }
    default:
      return {
        title: '🎵 Song Confirmation',
        icon: '🎵',
        color: 'text-gray-600'
      }
  }
}

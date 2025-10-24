/**
 * Voting Service
 * Handles upvoting/downvoting requests with real-time updates
 */

import { db } from '@/lib/instant'
import { id } from '@instantdb/react'
import { notifyVoteReceived } from './notificationService'

export interface VoteResult {
  success: boolean
  error?: string
  newVoteCount?: number
}

/**
 * Toggle vote on a request
 * Also updates the vote_count field on the request for real-time display
 */
export async function toggleVote(
  requestId: string,
  userId: string,
  hasVoted: boolean,
  currentVoteCount: number,
  existingVoteId?: string,
  requestData?: any // Add request data for notifications
): Promise<VoteResult> {
  try {
    console.log('🗳️ Toggling vote:', { requestId, userId, hasVoted, currentVoteCount })

    if (hasVoted && existingVoteId) {
      // Remove vote - decrease count
      const newCount = Math.max(0, currentVoteCount - 1) // Never go below 0
      console.log('➖ Removing vote:', existingVoteId, '| New count:', newCount)
      await db.transact([
        (db.tx as any).votes[existingVoteId].delete(),
        (db.tx as any).requests[requestId].update({
          vote_count: newCount,
          updated_at: new Date().toISOString(),
        }),
      ])
    } else {
      // Add vote - increase count (create new UUID)
      const voteId = id() // Generate proper UUID
      const newCount = currentVoteCount + 1
      console.log('➕ Adding vote:', voteId, '| New count:', newCount)
      await db.transact([
        (db.tx as any).votes[voteId].update({
          request_id: requestId,
          user_id: userId,
          created_at: new Date().toISOString(),
        }),
        (db.tx as any).requests[requestId].update({
          vote_count: newCount,
          updated_at: new Date().toISOString(),
        }),
      ])

      // Note: Notification logic would need to be implemented with hooks
      // to query request data in InstantDB
      console.log('Vote registered for request:', requestId)
      
      // Create notification for the request owner (if not the same user)
      if (requestData && requestData.user_id !== userId) {
        try {
          await notifyVoteReceived(requestData, newCount)
        } catch (error) {
          console.error('Failed to create vote notification:', error)
        }
      }
    }

    return { success: true }
  } catch (error) {
    console.error('❌ Failed to toggle vote:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to toggle vote',
    }
  }
}

/**
 * Check if user has voted for a request
 * Returns both the vote status and the vote ID (needed for deletion)
 */
export function useHasVoted(requestId: string, userId: string | undefined): { hasVoted: boolean; voteId: string | null } {
  const { data } = db.useQuery(
    userId
      ? ({
          votes: {
            $: {
              where: {
                request_id: requestId,
                user_id: userId,
              },
            },
          },
        } as any)
      : null
  )

  const votes = (data as any)?.votes || []
  return {
    hasVoted: votes.length > 0,
    voteId: votes[0]?.id || null,
  }
}

/**
 * Get all voters for a request
 */
export function useRequestVoters(requestId: string) {
  const { data, isLoading } = db.useQuery({
    votes: {
      $: {
        where: {
          request_id: requestId,
        },
      },
      user: {},
    },
  } as any)

  return {
    voters: (data as any)?.votes || [],
    isLoading,
  }
}


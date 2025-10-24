import { db } from '@/lib/instant'
import { id } from '@instantdb/react'

export interface Notification {
  id: string
  user_id: string
  type: 'request_accepted' | 'request_rejected' | 'request_played' | 'vote_received' | 'high_votes'
  title: string
  message: string
  data?: any // Additional data (request_id, song_title, etc.)
  read: boolean
  created_at: string
}

export interface NotificationPreferences {
  user_id: string
  browser_notifications: boolean
  in_app_notifications: boolean
  request_notifications: boolean
  vote_notifications: boolean
  event_notifications: boolean
}

// Request browser notification permission
export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.warn('This browser does not support notifications')
    return false
  }

  if (Notification.permission === 'granted') {
    return true
  }

  if (Notification.permission === 'denied') {
    return false
  }

  const permission = await Notification.requestPermission()
  return permission === 'granted'
}

// Show browser notification
export function showBrowserNotification(title: string, options?: NotificationOptions) {
  if (Notification.permission === 'granted') {
    const notification = new Notification(title, {
      icon: '/vite.svg',
      badge: '/vite.svg',
      ...options
    })

    // Auto-close after 5 seconds
    setTimeout(() => {
      notification.close()
    }, 5000)

    return notification
  }
}

// Create notification in database
export async function createNotification(
  userId: string,
  type: Notification['type'],
  title: string,
  message: string,
  data?: any
): Promise<void> {
  try {
    const notificationId = id()
    
    await db.transact([
      (db.tx as any).notifications[notificationId].update({
        user_id: userId,
        type,
        title,
        message,
        data: data || {},
        read: false,
        created_at: new Date().toISOString(),
      }),
    ])

    // Show browser notification if enabled
    const preferences = await getUserNotificationPreferences(userId)
    if (preferences?.browser_notifications) {
      showBrowserNotification(title, {
        body: message,
        tag: type, // Group similar notifications
      })
    }
  } catch (error) {
    console.error('Failed to create notification:', error)
  }
}

// Get user notification preferences
export async function getUserNotificationPreferences(_userId: string): Promise<NotificationPreferences | null> {
  // Note: Direct query not available in InstantDB, would need to use useQuery hook
  console.warn('getUserNotificationPreferences not implemented')
  return null
}

// Update user notification preferences
export async function updateNotificationPreferences(
  _userId: string,
  _preferences: Partial<NotificationPreferences>
): Promise<void> {
  // Note: Would need to use hooks for querying in InstantDB
  console.warn('updateNotificationPreferences not implemented')
}

// Mark notification as read
export async function markNotificationAsRead(notificationId: string): Promise<void> {
  try {
    await db.transact([
      (db.tx as any).notifications[notificationId].update({
        read: true,
        updated_at: new Date().toISOString(),
      }),
    ])
  } catch (error) {
    console.error('Failed to mark notification as read:', error)
  }
}

// Mark all notifications as read for user
export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  try {
    // Get all unread notifications for this user
    const unreadNotifications = await getUnreadNotifications(userId)
    
    if (unreadNotifications.length === 0) {
      return
    }

    // Mark all as read in a single transaction
    const updates = unreadNotifications.map(notification => 
      (db.tx as any).notifications[notification.id].update({
        read: true,
        updated_at: new Date().toISOString(),
      })
    )

    await db.transact(updates)
  } catch (error) {
    console.error('Failed to mark all notifications as read:', error)
  }
}

// Helper function to get unread notifications (simplified version)
async function getUnreadNotifications(userId: string): Promise<Notification[]> {
  // Note: This is a simplified implementation
  // In a real app, you'd use db.useQuery in a React component
  // For now, we'll return an empty array and let the component handle it
  return []
}

// Delete notification
export async function deleteNotification(notificationId: string): Promise<void> {
  try {
    await db.transact([
      (db.tx as any).notifications[notificationId].delete(),
    ])
  } catch (error) {
    console.error('Failed to delete notification:', error)
  }
}

// Notification templates
export const NOTIFICATION_TEMPLATES = {
  request_accepted: {
    title: '🎉 Request Accepted!',
    message: (songTitle: string) => `Your request "${songTitle}" was accepted by the DJ!`,
  },
  request_rejected: {
    title: '😅 Request Declined',
    message: (songTitle: string, reason?: string) => 
      `Your request "${songTitle}" was declined${reason ? `: ${reason}` : ''}`,
  },
  request_played: {
    title: '🎵 Song Playing!',
    message: (songTitle: string) => `Your request "${songTitle}" is now playing!`,
  },
  vote_received: {
    title: '👍 Vote Received!',
    message: (songTitle: string) => `Someone voted for your request "${songTitle}"`,
  },
  high_votes: {
    title: '🔥 Popular Song!',
    message: (songTitle: string, voteCount: number) => 
      `Your request "${songTitle}" now has ${voteCount} votes!`,
  },
}

// Helper function to create notifications for request status changes
export async function notifyRequestStatusChange(
  request: any,
  newStatus: 'accepted' | 'rejected' | 'played',
  reason?: string
): Promise<void> {
  const template = NOTIFICATION_TEMPLATES[`request_${newStatus}` as keyof typeof NOTIFICATION_TEMPLATES]
  
  if (template) {
    const message = typeof template.message === 'function'
      ? (newStatus === 'rejected' 
          ? (template.message as any)(request.title, reason)
          : (template.message as any)(request.title))
      : template.message

    await createNotification(
      request.user_id,
      `request_${newStatus}` as Notification['type'],
      template.title,
      message,
      {
        request_id: request.id,
        song_title: request.title,
        artist: request.artist,
        reason,
      }
    )
  }
}

// Helper function to create notifications for votes
export async function notifyVoteReceived(
  request: any,
  voteCount: number
): Promise<void> {
  const template = NOTIFICATION_TEMPLATES.vote_received
  
  await createNotification(
    request.user_id,
    'vote_received',
    template.title,
    template.message(request.title),
    {
      request_id: request.id,
      song_title: request.title,
      artist: request.artist,
      vote_count: voteCount,
    }
  )

  // Also notify if it's getting popular (5+ votes)
  if (voteCount >= 5) {
    const highVotesTemplate = NOTIFICATION_TEMPLATES.high_votes
    await createNotification(
      request.user_id,
      'high_votes',
      highVotesTemplate.title,
      highVotesTemplate.message(request.title, voteCount),
      {
        request_id: request.id,
        song_title: request.title,
        artist: request.artist,
        vote_count: voteCount,
      }
    )
  }
}

// Notify DJ about event analytics milestones
export async function notifyEventMilestone(_eventId: string, _milestone: string, _value: number) {
  // Note: Would need to use hooks for querying in InstantDB
  console.warn('notifyEventMilestone not implemented')
}

// Notify user about their request being featured
export async function notifyRequestFeatured(_request: any) {
  // Note: Would need to use hooks for querying in InstantDB
  console.warn('notifyRequestFeatured not implemented')
}

// Notify DJ about low engagement
export async function notifyLowEngagement(_eventId: string, _currentRequests: number) {
  // Note: Would need to use hooks for querying in InstantDB
  console.warn('notifyLowEngagement not implemented')
}

// Notify user about event starting soon
export async function notifyEventStartingSoon(_eventId: string, _minutesUntilStart: number) {
  // Note: Would need to use hooks for querying in InstantDB
  console.warn('notifyEventStartingSoon not implemented')
}

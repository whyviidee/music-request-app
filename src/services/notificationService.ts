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
export async function getUserNotificationPreferences(userId: string): Promise<NotificationPreferences | null> {
  try {
    const { data } = await db.query({
      notification_preferences: {
        $: {
          where: {
            user_id: userId,
          },
        },
      },
    } as any)

    return ((data as any)?.notification_preferences?.[0] || null) as NotificationPreferences
  } catch (error) {
    console.error('Failed to get notification preferences:', error)
    return null
  }
}

// Update user notification preferences
export async function updateNotificationPreferences(
  userId: string,
  preferences: Partial<NotificationPreferences>
): Promise<void> {
  try {
    const existing = await getUserNotificationPreferences(userId)
    
    if (existing) {
      // Update existing preferences
      await db.transact([
        (db.tx as any).notification_preferences[existing.id].update({
          ...preferences,
          updated_at: new Date().toISOString(),
        }),
      ])
    } else {
      // Create new preferences
      const preferencesId = id()
      await db.transact([
        (db.tx as any).notification_preferences[preferencesId].update({
          user_id: userId,
          browser_notifications: true,
          in_app_notifications: true,
          request_notifications: true,
          vote_notifications: true,
          event_notifications: true,
          ...preferences,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      ])
    }
  } catch (error) {
    console.error('Failed to update notification preferences:', error)
  }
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
    const { data } = await db.query({
      notifications: {
        $: {
          where: {
            user_id: userId,
            read: false,
          },
        },
      },
    } as any)

    const unreadNotifications = ((data as any)?.notifications || []) as Notification[]
    
    if (unreadNotifications.length > 0) {
      const updates = unreadNotifications.map(notification => 
        (db.tx as any).notifications[notification.id].update({
          read: true,
          updated_at: new Date().toISOString(),
        })
      )

      await db.transact(updates)
    }
  } catch (error) {
    console.error('Failed to mark all notifications as read:', error)
  }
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
    const message = newStatus === 'rejected' 
      ? template.message(request.title, reason)
      : template.message(request.title)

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
export async function notifyEventMilestone(eventId: string, milestone: string, value: number) {
  const event = (await db.query({ events: { $: { where: { id: eventId } } } } as any))?.events?.[0]
  if (!event) return

  const title = `🎉 Event Milestone!`
  const message = `Your event "${event.name}" reached ${milestone}: ${value}`
  const icon = '/music-icon.png'

  sendBrowserNotification(title, message, icon)
  await createInAppNotification(event.user_id, 'event_milestone', message, `/dj/events/${eventId}/analytics`)
}

// Notify user about their request being featured
export async function notifyRequestFeatured(request: Request) {
  const requesterId = request.user_id
  if (!requesterId) return

  const title = `⭐ Your Request is Featured!`
  const message = `"${request.title}" by ${request.artist} is now trending with ${request.vote_count} votes!`
  const icon = '/music-icon.png'

  sendBrowserNotification(title, message, icon)
  await createInAppNotification(requesterId, 'request_featured', message, `/requests?event=${request.event_id}&tab=community`)
}

// Notify DJ about low engagement
export async function notifyLowEngagement(eventId: string, currentRequests: number) {
  const event = (await db.query({ events: { $: { where: { id: eventId } } } } as any))?.events?.[0]
  if (!event) return

  const title = `📉 Low Engagement Alert`
  const message = `Your event "${event.name}" has only ${currentRequests} requests. Consider promoting it!`
  const icon = '/music-icon.png'

  sendBrowserNotification(title, message, icon)
  await createInAppNotification(event.user_id, 'low_engagement', message, `/dj/events/${eventId}`)
}

// Notify user about event starting soon
export async function notifyEventStartingSoon(eventId: string, minutesUntilStart: number) {
  const event = (await db.query({ events: { $: { where: { id: eventId } } } } as any))?.events?.[0]
  if (!event) return

  // Get all users who have requests for this event
  const requests = (await db.query({ requests: { $: { where: { event_id: eventId } } } } as any))?.requests || []
  const userIds = [...new Set(requests.map((r: any) => r.user_id))]

  const title = `⏰ Event Starting Soon!`
  const message = `"${event.name}" starts in ${minutesUntilStart} minutes!`
  const icon = '/music-icon.png'

  // Send to all users with requests
  for (const userId of userIds) {
    sendBrowserNotification(title, message, icon)
    await createInAppNotification(userId, 'event_starting', message, `/requests?event=${eventId}`)
  }
}

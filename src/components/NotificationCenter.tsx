import { useState, useEffect } from 'react'
import { Bell, X, Check, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { db } from '@/lib/instant'
import { 
  markNotificationAsRead, 
  markAllNotificationsAsRead, 
  deleteNotification,
  type Notification 
} from '@/services/notificationService'

interface NotificationCenterProps {
  userId: string
}

export function NotificationCenter({ userId }: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  // Get read notifications from localStorage
  const getReadNotifications = (): string[] => {
    try {
      const read = localStorage.getItem(`readNotifications_${userId}`)
      return read ? JSON.parse(read) : []
    } catch {
      return []
    }
  }

  // Save read notifications to localStorage
  const saveReadNotifications = (readIds: string[]) => {
    try {
      localStorage.setItem(`readNotifications_${userId}`, JSON.stringify(readIds))
    } catch {
      // Ignore localStorage errors
    }
  }

  // Query notifications for this user
  const { data } = db.useQuery(
    userId
      ? ({
          notifications: {
            $: {
              where: {
                user_id: userId,
              },
            },
          },
        } as any)
      : null
  )

  // Auto-mark as read when opening
  useEffect(() => {
    if (isOpen && unreadCount > 0) {
      // Mark all as read immediately in local state
      const unreadNotifications = notifications.filter(n => !n.read)
      const unreadIds = unreadNotifications.map(n => n.id)
      
      setNotifications(prev => 
        prev.map(n => ({ ...n, read: true }))
      )
      setUnreadCount(0)
      
      // Save to localStorage
      const currentReadIds = getReadNotifications()
      const newReadIds = [...currentReadIds, ...unreadIds]
      saveReadNotifications(newReadIds)
      
      // Then update in database
      handleMarkAllAsRead()
    }
  }, [isOpen, unreadCount, notifications])

  useEffect(() => {
    if (data) {
      const userNotifications = ((data as any)?.notifications || []) as Notification[]
      const sortedNotifications = userNotifications.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      
      const readIds = getReadNotifications()
      
      // Mark notifications as read based on localStorage
      const notificationsWithReadStatus = sortedNotifications.map(notification => ({
        ...notification,
        read: notification.read || readIds.includes(notification.id)
      }))
      
      setNotifications(notificationsWithReadStatus)
      setUnreadCount(notificationsWithReadStatus.filter(n => !n.read).length)
    }
  }, [data, userId])

  const handleMarkAsRead = async (notificationId: string) => {
    // Update local state immediately
    setNotifications(prev => 
      prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    )
    setUnreadCount(prev => Math.max(0, prev - 1))
    
    // Save to localStorage
    const currentReadIds = getReadNotifications()
    if (!currentReadIds.includes(notificationId)) {
      saveReadNotifications([...currentReadIds, notificationId])
    }
    
    // Update in database
    await markNotificationAsRead(notificationId)
  }

  const handleMarkAllAsRead = async () => {
    const unreadNotifications = notifications.filter(n => !n.read)
    if (unreadNotifications.length === 0) return

    // Mark all unread notifications as read
    const promises = unreadNotifications.map(notification => 
      markNotificationAsRead(notification.id)
    )
    
    await Promise.all(promises)
  }

  const handleDelete = async (notificationId: string) => {
    await deleteNotification(notificationId)
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'request_accepted':
        return '🎉'
      case 'request_rejected':
        return '😅'
      case 'request_played':
        return '🎵'
      case 'vote_received':
        return '👍'
      case 'high_votes':
        return '🔥'
      default:
        return '🔔'
    }
  }

  const getTimeAgo = (date: string) => {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
    if (seconds < 60) return 'Just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  return (
    <div className="relative">
      {/* Bell Icon with Badge */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
        title="Notifications"
      >
        <Bell className="w-5 h-5 theme-text-medium-contrast" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setIsOpen(false)}
          />
          
          {/* Dropdown Content */}
          <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] z-20">
            <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl">
              <CardContent className="p-0">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200/60">
                  <h3 className="font-semibold theme-text-high-contrast">
                    Notifications {unreadCount > 0 && `(${unreadCount})`}
                  </h3>
                  <div className="flex items-center gap-1">
                    {unreadCount > 0 && (
                      <Button
                        onClick={handleMarkAllAsRead}
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2 text-xs"
                      >
                        <Check className="w-3 h-3 mr-1" />
                        Mark all read
                      </Button>
                    )}
                    <Button
                      onClick={() => setIsOpen(false)}
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Notifications List */}
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center theme-text-low-contrast">
                      <Bell className="w-8 h-8 mx-auto mb-2 opacity-50 theme-text-low-contrast" />
                      <p className="text-sm">No notifications yet</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-200/60">
                      {notifications.map((notification) => (
                        <div
                          key={notification.id}
                          className={`p-4 hover:bg-gray-50/50 transition-colors ${
                            !notification.read ? 'bg-blue-50/30' : ''
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="text-lg flex-shrink-0 mt-0.5">
                              {getNotificationIcon(notification.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1">
                                  <p className="font-medium theme-text-high-contrast text-sm">
                                    {notification.title}
                                  </p>
                                  <p className="theme-text-medium-contrast text-sm mt-1">
                                    {notification.message}
                                  </p>
                                  <p className="text-xs theme-text-low-contrast mt-1">
                                    {getTimeAgo(notification.created_at)}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                  {!notification.read && (
                                    <button
                                      onClick={() => handleMarkAsRead(notification.id)}
                                      className="p-1 hover:bg-gray-200 rounded transition-colors"
                                      title="Mark as read"
                                    >
                                      <Check className="w-3 h-3 text-gray-500" />
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleDelete(notification.id)}
                                    className="p-1 hover:bg-red-100 rounded transition-colors"
                                    title="Delete"
                                  >
                                    <Trash2 className="w-3 h-3 text-gray-500 hover:text-red-600" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer */}
                {notifications.length > 0 && (
                  <div className="p-3 border-t border-gray-200/60 text-center">
                    <p className="text-xs theme-text-low-contrast">
                      Notifications are shown for the last 30 days
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

/**
 * Additional Debug Functions for Admin Dashboard
 * More advanced maintenance and debugging tools
 */

import { db } from '@/lib/instant'

// Clean up old notifications (older than 30 days)
export async function cleanupOldNotifications() {
  try {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const { data } = await db.query({
      notifications: {
        $: {
          where: {
            created_at: {
              $lt: thirtyDaysAgo.toISOString()
            }
          }
        }
      }
    } as any)

    const oldNotifications = ((data as any)?.notifications || []) as any[]
    
    if (oldNotifications.length === 0) {
      return { count: 0, message: 'No old notifications found' }
    }

    const deleteOps = oldNotifications.map(notification => 
      (db.tx as any).notifications[notification.id].delete()
    )

    await db.transact(deleteOps)
    
    return { 
      count: oldNotifications.length, 
      message: `Cleaned up ${oldNotifications.length} old notifications` 
    }
  } catch (error) {
    console.error('Error cleaning up notifications:', error)
    throw error
  }
}

// Clean up orphaned votes (votes for non-existent requests)
export async function cleanupOrphanedVotes() {
  try {
    // Get all votes
    const { data: votesData } = await db.query({
      votes: {}
    } as any)

    // Get all request IDs
    const { data: requestsData } = await db.query({
      requests: {}
    } as any)

    const votes = ((votesData as any)?.votes || []) as any[]
    const requests = ((requestsData as any)?.requests || []) as any[]
    const requestIds = new Set(requests.map((r: any) => r.id))

    // Find orphaned votes
    const orphanedVotes = votes.filter(vote => !requestIds.has(vote.request_id))
    
    if (orphanedVotes.length === 0) {
      return { count: 0, message: 'No orphaned votes found' }
    }

    const deleteOps = orphanedVotes.map(vote => 
      (db.tx as any).votes[vote.id].delete()
    )

    await db.transact(deleteOps)
    
    return { 
      count: orphanedVotes.length, 
      message: `Cleaned up ${orphanedVotes.length} orphaned votes` 
    }
  } catch (error) {
    console.error('Error cleaning up orphaned votes:', error)
    throw error
  }
}

// Get system health stats
export async function getSystemHealthStats() {
  try {
    const [usersData, eventsData, requestsData, votesData, notificationsData] = await Promise.all([
      db.query({ users: {} } as any),
      db.query({ events: {} } as any),
      db.query({ requests: {} } as any),
      db.query({ votes: {} } as any),
      db.query({ notifications: {} } as any)
    ])

    const users = ((usersData.data as any)?.users || []) as any[]
    const events = ((eventsData.data as any)?.events || []) as any[]
    const requests = ((requestsData.data as any)?.requests || []) as any[]
    const votes = ((votesData.data as any)?.votes || []) as any[]
    const notifications = ((notificationsData.data as any)?.notifications || []) as any[]

    const stats = {
      users: {
        total: users.length,
        withNames: users.filter(u => u.display_name && u.display_name.trim() !== '').length,
        withoutNames: users.filter(u => !u.display_name || u.display_name.trim() === '').length,
        djs: users.filter(u => u.roles?.includes('dj')).length,
        admins: users.filter(u => u.roles?.includes('admin')).length,
      },
      events: {
        total: events.length,
        active: events.filter(e => e.is_active).length,
        inactive: events.filter(e => !e.is_active).length,
        private: events.filter(e => e.is_private).length,
        public: events.filter(e => !e.is_private).length,
      },
      requests: {
        total: requests.length,
        pending: requests.filter(r => r.status === 'pending').length,
        accepted: requests.filter(r => r.status === 'accepted').length,
        rejected: requests.filter(r => r.status === 'rejected').length,
        withMetadata: requests.filter(r => r.metadata_status === 'completed').length,
        withoutMetadata: requests.filter(r => r.metadata_status !== 'completed').length,
      },
      votes: {
        total: votes.length,
        uniqueVoters: new Set(votes.map(v => v.user_id)).size,
      },
      notifications: {
        total: notifications.length,
        unread: notifications.filter(n => !n.read).length,
        read: notifications.filter(n => n.read).length,
      }
    }

    return stats
  } catch (error) {
    console.error('Error getting system health stats:', error)
    throw error
  }
}

// Reset all user roles to guest
export async function resetAllUserRoles() {
  try {
    const { data } = await db.query({
      users: {}
    } as any)

    const users = ((data as any)?.users || []) as any[]
    
    const updates = users.map(user => 
      (db.tx as any).users[user.id].update({
        role: 'guest',
        roles: ['guest'],
        updated_at: new Date().toISOString(),
      })
    )

    await db.transact(updates)
    
    return { 
      count: users.length, 
      message: `Reset roles for ${users.length} users to guest` 
    }
  } catch (error) {
    console.error('Error resetting user roles:', error)
    throw error
  }
}

// Archive old events (older than 7 days and inactive)
export async function archiveOldEvents() {
  try {
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    
    const { data } = await db.query({
      events: {
        $: {
          where: {
            is_active: true,
            ends_at: {
              $lt: sevenDaysAgo.toISOString()
            }
          }
        }
      }
    } as any)

    const oldEvents = ((data as any)?.events || []) as any[]
    
    if (oldEvents.length === 0) {
      return { count: 0, message: 'No old events to archive' }
    }

    const updates = oldEvents.map(event => 
      (db.tx as any).events[event.id].update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
    )

    await db.transact(updates)
    
    return { 
      count: oldEvents.length, 
      message: `Archived ${oldEvents.length} old events` 
    }
  } catch (error) {
    console.error('Error archiving old events:', error)
    throw error
  }
}

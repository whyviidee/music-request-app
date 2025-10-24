import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Music, LogOut, Calendar, MapPin, Plus, QrCode, Ticket, Edit, Trash2, BarChart3, Crown, Lock, Download, RotateCcw, Eye, EyeOff } from 'lucide-react'
import { QRCodeModal } from '@/components/QRCodeModal'
import Logo from '@/components/Logo'
import type { Event } from '@/types'
import { isAdmin } from '@/lib/roles'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ThemeToggle } from '@/components/ThemeToggle'
import { formatEventDateForDisplay } from '@/lib/eventTimeUtils'

export function DJEventsPage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()
  const [qrModalEvent, setQrModalEvent] = useState<Event | null>(null)
  const [deleteConfirmEvent, setDeleteConfirmEvent] = useState<Event | null>(null)

  // Query all events and users
  const { data, isLoading } = db.useQuery({
    events: {},
    requests: {}, // Get all requests to count stats
    users: {},
  } as any)

  const events = ((data as any)?.events || []) as Event[]
  const allRequests = ((data as any)?.requests || []) as any[]
  const allUsers = ((data as any)?.users || []) as any[]
  
  // Check if current user is also an Admin
  const currentUser = allUsers.find(u => u.id === user?.id)
  const currentUserIsAdmin = currentUser ? isAdmin(currentUser) : false

  // Debug logging
  // Debug logging removed for production

  // Group events by status
  const liveEvents = events.filter(e => e.is_active && isEventLive(e))
  const upcomingEvents = events.filter(e => e.is_active && !isEventLive(e) && new Date(e.starts_at) > new Date())
  const pastEvents = events.filter(e => !e.is_active || new Date(e.ends_at) < new Date())

  const handleLogout = async () => {
    await db.auth.signOut()
    navigate('/auth')
  }

  const handleDeleteEvent = async (eventId: string, isPermanent: boolean) => {
    try {
      if (isPermanent) {
        // Permanently delete the event
        await db.transact([
          (db.tx as any).events[eventId].delete(),
        ])
        setDeleteConfirmEvent(null)
        alert('Event permanently deleted!')
      } else {
        // Archive the event (soft delete)
        await db.transact([
          (db.tx as any).events[eventId].update({
            is_active: false,
          }),
        ])
        setDeleteConfirmEvent(null)
        alert('Event archived successfully!')
      }
    } catch (error) {
      console.error('Failed to delete event:', error)
      alert('Failed to delete event. Please try again.')
    }
  }

  const handleRestoreEvent = async (eventId: string) => {
    try {
      await db.transact([
        (db.tx as any).events[eventId].update({
          is_active: true,
        }),
      ])
      alert('Event restored successfully!')
    } catch (error) {
      console.error('Failed to restore event:', error)
      alert('Failed to restore event. Please try again.')
    }
  }

  const handleToggleVisibility = async (eventId: string, currentVisibility: boolean) => {
    try {
      await db.transact([
        (db.tx as any).events[eventId].update({
          is_visible: !currentVisibility,
        }),
      ])
      alert(`Event ${!currentVisibility ? 'shown' : 'hidden'} from public!`)
    } catch (error) {
      console.error('Failed to toggle visibility:', error)
      alert('Failed to toggle visibility. Please try again.')
    }
  }

  const handleDownloadRequests = async (eventId: string) => {
    try {
      const eventRequests = allRequests.filter(r => r.event_id === eventId)
      
      // Create CSV content
      const csvContent = [
        ['Song Title', 'Artist', 'Requested By', 'Note', 'Votes', 'Status', 'Requested At'],
        ...eventRequests.map(request => [
          request.song_title || '',
          request.artist || '',
          request.user_display_name || 'Anonymous',
          request.note || '',
          request.votes || 0,
          request.status || 'pending',
          new Date(request.created_at).toLocaleString()
        ])
      ].map(row => row.map(field => `"${field}"`).join(',')).join('\n')

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `event-requests-${eventId}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      alert('Requests downloaded successfully!')
    } catch (error) {
      console.error('Failed to download requests:', error)
      alert('Failed to download requests. Please try again.')
    }
  }

  function isEventLive(event: Event): boolean {
    const now = new Date()
    const starts = new Date(event.starts_at)
    const ends = new Date(event.ends_at)
    return now >= starts && now <= ends
  }

  function getEventStats(eventId: string) {
    const eventRequests = allRequests.filter(r => r.event_id === eventId)
    return {
      pending: eventRequests.filter(r => r.status === 'pending').length,
      accepted: eventRequests.filter(r => r.status === 'accepted').length,
      rejected: eventRequests.filter(r => r.status === 'rejected').length,
      total: eventRequests.length,
    }
  }

  function EventCard({ event, status }: { event: Event; status: 'live' | 'upcoming' | 'past' }) {
    const stats = getEventStats(event.id)
    const statusConfig = {
      live: { color: 'bg-green-500', label: 'LIVE', textColor: 'text-green-600' },
      upcoming: { color: 'bg-blue-500', label: 'UPCOMING', textColor: 'text-blue-600' },
      past: { color: 'bg-gray-400', label: 'ENDED', textColor: 'text-gray-600' },
    }
    const config = statusConfig[status]

    return (
      <Card 
        className="backdrop-blur-xl theme-card shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
        onClick={() => navigate(`/dj/events/${event.id}`)}
      >
        <CardContent className="pt-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <h3 className="text-xl font-bold theme-text-primary flex-shrink-0">{event.name}</h3>
                
                {/* Privacy Badge */}
                {event.is_private && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-600 text-white text-xs font-bold">
                    <Lock className="w-3 h-3" />
                    Private
                  </span>
                )}
                
                {/* Status Badge */}
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold text-white ${config.color}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  {config.label}
                </span>
              </div>
              <div className="flex flex-col gap-1 text-sm theme-text-secondary">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  {event.venue}
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  {formatEventDateForDisplay(event.starts_at)}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <Ticket className="w-4 h-4 text-purple-600" />
                  <span className="font-mono font-bold text-purple-700">{event.access_code}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              <span className="font-semibold text-yellow-600">{stats.pending}</span>
              <span className="text-gray-600">Pending</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-semibold text-green-600">{stats.accepted}</span>
              <span className="text-gray-600">Accepted</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-semibold text-red-600">{stats.rejected}</span>
              <span className="text-gray-600">Rejected</span>
            </div>
          </div>

          <div className="space-y-2 mt-4">
            {/* Action Icons Row */}
            <div className="flex gap-2">
              <Button 
                variant="outline"
                className="flex-1 gap-2"
                onClick={(e) => {
                  e.stopPropagation()
                  navigate(`/dj/events/${event.id}/analytics`)
                }}
                title="View Analytics"
              >
                <BarChart3 className="w-4 h-4" />
                <span className="font-semibold">Analytics</span>
              </Button>
              <Button 
                variant="outline"
                className="flex-shrink-0"
                onClick={(e) => {
                  e.stopPropagation()
                  setQrModalEvent(event)
                }}
                title="View QR Code"
              >
                <QrCode className="w-4 h-4" />
              </Button>
              {status !== 'past' && (
                <Button 
                  variant="outline"
                  className="flex-shrink-0"
                  onClick={(e) => {
                    e.stopPropagation()
                    navigate(`/dj/events/${event.id}/edit`)
                  }}
                  title="Edit Event"
                >
                  <Edit className="w-4 h-4" />
                </Button>
              )}
              <Button 
                variant="outline"
                className={`flex-shrink-0 ${event.is_visible !== false ? 'text-green-600 hover:text-green-700' : 'text-gray-600 hover:text-gray-700'}`}
                onClick={(e) => {
                  e.stopPropagation()
                  handleToggleVisibility(event.id, event.is_visible !== false)
                }}
                title={event.is_visible !== false ? 'Hide from Public' : 'Show to Public'}
              >
                {event.is_visible !== false ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </Button>
              {status === 'past' && (
                <Button 
                  variant="outline"
                  className="flex-shrink-0 text-green-600 hover:text-green-700"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRestoreEvent(event.id)
                  }}
                  title="Restore Event"
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
              )}
              {status === 'past' && (
                <Button 
                  variant="outline"
                  className="flex-shrink-0 text-blue-600 hover:text-blue-700"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDownloadRequests(event.id)
                  }}
                  title="Download Requests"
                >
                  <Download className="w-4 h-4" />
                </Button>
              )}
              <Button 
                variant="outline"
                className="flex-shrink-0 text-red-600 hover:text-red-700"
                onClick={(e) => {
                  e.stopPropagation()
                  setDeleteConfirmEvent(event)
                }}
                title={status === 'past' ? 'Permanently Delete' : 'Archive Event'}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>

            {/* Main Action Button Row */}
            <Button 
              className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white"
              style={{ transition: 'background 0.3s ease, box-shadow 0.3s ease' }}
              onClick={(e) => {
                e.stopPropagation()
                navigate(`/dj/events/${event.id}`)
              }}
            >
              {status === 'past' ? 'View Archive' : 'Manage Requests'} →
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-700 font-medium">Loading events...</p>
        </div>
      </div>
    )
  }

  return (
        <div className="min-h-screen relative overflow-hidden" style={{
          background: 'var(--gradient-primary)'
        }}>

      <div className="relative z-10">
        {/* Header */}
        <header className="backdrop-blur-xl theme-card-secondary border-b shadow-lg sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Logo size="md" onClick={() => navigate('/home')} />
              <div>
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold theme-text-high-contrast">DJ Dashboard</h1>
                <p className="text-xs sm:text-sm theme-text-medium-contrast">Select an event to manage</p>
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <ThemeToggle />
              <LanguageSwitcher />
              <Button
                onClick={() => navigate('/dj/events/new')}
                className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Event
              </Button>
              {currentUserIsAdmin && (
                <Button
                  variant="ghost"
                  onClick={() => navigate('/admin')}
                  className="hover:bg-white/40"
                >
                  <Crown className="w-5 h-5 mr-2" />
                  Admin
                </Button>
              )}
              <button
                onClick={handleLogout}
                className="p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                title="Logout"
              >
                <LogOut className="w-5 h-5 theme-text-medium-contrast" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
          {/* Live Events */}
          {liveEvents.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                <h2 className="text-2xl font-bold theme-text-primary">Live Now</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {liveEvents.map(event => (
                  <EventCard key={event.id} event={event} status="live" />
                ))}
              </div>
            </section>
          )}

          {/* Upcoming Events */}
          {upcomingEvents.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-3 h-3 bg-blue-500 rounded-full" />
                <h2 className="text-2xl font-bold theme-text-primary">Upcoming</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {upcomingEvents.map(event => (
                  <EventCard key={event.id} event={event} status="upcoming" />
                ))}
              </div>
            </section>
          )}

          {/* Past Events */}
          {pastEvents.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-3 h-3 bg-gray-400 rounded-full" />
                <h2 className="text-2xl font-bold theme-text-primary">Past Events</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pastEvents.map(event => (
                  <EventCard key={event.id} event={event} status="past" />
                ))}
              </div>
            </section>
          )}

          {/* Empty State */}
          {events.length === 0 && (
            <Card className="backdrop-blur-xl theme-card-secondary shadow-2xl">
              <CardContent className="pt-12 pb-12 text-center">
                <Calendar className="w-16 h-16 theme-text-secondary mx-auto mb-4" />
                <h3 className="text-xl font-bold theme-text-primary mb-2">No Events Yet</h3>
                <p className="theme-text-secondary">Events will appear here once they're created.</p>
              </CardContent>
            </Card>
          )}
        </main>
      </div>

      {/* QR Code Modal */}
      {qrModalEvent && (
        <QRCodeModal
          event={qrModalEvent}
          onClose={() => setQrModalEvent(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmEvent && (() => {
        const isPastEvent = !deleteConfirmEvent.is_active || new Date(deleteConfirmEvent.ends_at) < new Date()
        return (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setDeleteConfirmEvent(null)}
          >
            <Card 
              className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <CardContent className="pt-8 pb-8">
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Trash2 className="w-8 h-8 text-red-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-2">
                    {isPastEvent ? 'Delete Event Permanently?' : 'Archive Event?'}
                  </h3>
                  <p className="text-gray-600">
                    Are you sure you want to {isPastEvent ? 'permanently delete' : 'archive'}{' '}
                    <strong>{deleteConfirmEvent.name}</strong>?
                  </p>
                  <p className="text-sm text-gray-500 mt-2">
                    {isPastEvent 
                      ? '⚠️ This action cannot be undone. All data will be permanently removed from the database.'
                      : 'This will mark the event as inactive. You can still view it in Past Events and delete it permanently later.'}
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setDeleteConfirmEvent(null)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => handleDeleteEvent(deleteConfirmEvent.id, isPastEvent)}
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white"
                  >
                    {isPastEvent ? 'Delete Forever' : 'Archive Event'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )
      })()}
    </div>
  )
}


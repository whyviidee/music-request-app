import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Calendar, MapPin, Clock, Save, AlertCircle } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { t } from '@/lib/i18n'
import type { Event } from '@/types'

export function EditEventPage() {
  const navigate = useNavigate()
  const { eventId } = useParams<{ eventId: string }>()
  const { user } = db.useAuth()
  const { language } = useLanguage()

  // Form state
  const [eventName, setEventName] = useState('')
  const [venue, setVenue] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [startTime, setStartTime] = useState('00:00')
  const [endTime, setEndTime] = useState('06:00')
  const [isPrivate, setIsPrivate] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  // Query event data
  const { data: eventData, isLoading: eventLoading } = db.useQuery(
    eventId
      ? ({
          events: {
            $: {
              where: {
                id: eventId,
              },
            },
          },
        } as any)
      : null
  )

  const event = ((eventData as any)?.events?.[0] || null) as Event

  // Load event data into form
  useEffect(() => {
    if (event && !eventLoading) {
      setEventName(event.name || '')
      setVenue(event.venue || '')
      
      // Parse date and time from ISO string
      if (event.starts_at) {
        const startDate = new Date(event.starts_at)
        setEventDate(startDate.toISOString().split('T')[0])
        setStartTime(startDate.toTimeString().slice(0, 5))
      }
      
      if (event.ends_at) {
        const endDate = new Date(event.ends_at)
        setEndTime(endDate.toTimeString().slice(0, 5))
      }
      
      setIsPrivate(event.is_private || false)
      setIsLoading(false)
    }
  }, [event, eventLoading])

  // Check if user has permission to edit this event
  useEffect(() => {
    if (event && user && !eventLoading) {
      // Only event owner can edit (for now, could be extended to DJs)
      if (event.user_id !== user.id) {
        setError('You do not have permission to edit this event')
        setIsLoading(false)
      }
    }
  }, [event, user, eventLoading])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      // Validate form
      if (!eventName.trim()) {
        setError('Event name is required')
        return
      }
      if (!venue.trim()) {
        setError('Venue is required')
        return
      }
      if (!eventDate) {
        setError('Event date is required')
        return
      }

      // Combine date and time
      const startsAt = `${eventDate}T${startTime}:00`
      const endsAt = `${eventDate}T${endTime}:00`
      const now = new Date().toISOString()

      // Update event in InstantDB
      await db.transact([
        (db.tx as any).events[eventId!].update({
          name: eventName.trim(),
          venue: venue.trim(),
          starts_at: startsAt,
          ends_at: endsAt,
          is_private: isPrivate,
          updated_at: now,
        }),
      ])

      // Success - redirect to events page
      navigate('/dj/events')
    } catch (err: any) {
      setError(err.message || 'Failed to update event')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading || eventLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-700 font-medium">Loading event...</p>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center">
        <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl max-w-md w-full mx-4">
          <CardContent className="p-6 text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-800 mb-2">Event Not Found</h2>
            <p className="text-gray-600 mb-4">The event you're trying to edit doesn't exist or you don't have permission to edit it.</p>
            <Button onClick={() => navigate('/dj/events')} className="w-full">
              Back to Events
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-300/40 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-300/40 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="backdrop-blur-xl bg-white/30 border-b border-white/40 shadow-lg sticky top-0 z-20">
          <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
            <button
              onClick={() => navigate('/dj/events')}
              className="flex items-center gap-2 text-gray-700 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">Back to Events</span>
            </button>
            <h1 className="text-2xl font-bold text-gray-800">Edit Event</h1>
            <div className="w-10" /> {/* Spacer for centering */}
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-2xl mx-auto px-4 py-8">
          <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-purple-600" />
                Edit Event Details
              </CardTitle>
              <CardDescription>
                Update your event information. The access code cannot be changed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-red-500" />
                    <p className="text-red-700 font-medium">{error}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Event Name */}
                <div>
                  <label htmlFor="eventName" className="block text-sm font-semibold text-gray-700 mb-2">
                    Event Name *
                  </label>
                  <Input
                    id="eventName"
                    type="text"
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    placeholder="e.g., Summer Party 2025"
                    className="bg-white/60 border-white/60 text-gray-800 placeholder:text-gray-500"
                    required
                  />
                </div>

                {/* Venue */}
                <div>
                  <label htmlFor="venue" className="block text-sm font-semibold text-gray-700 mb-2">
                    <MapPin className="w-4 h-4 inline mr-1" />
                    Venue *
                  </label>
                  <Input
                    id="venue"
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="e.g., Club XYZ"
                    className="bg-white/60 border-white/60 text-gray-800 placeholder:text-gray-500"
                    required
                  />
                </div>

                {/* Date and Time */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="eventDate" className="block text-sm font-semibold text-gray-700 mb-2">
                      <Calendar className="w-4 h-4 inline mr-1" />
                      Event Date *
                    </label>
                    <Input
                      id="eventDate"
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="bg-white/60 border-white/60 text-gray-800"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="startTime" className="block text-sm font-semibold text-gray-700 mb-2">
                      <Clock className="w-4 h-4 inline mr-1" />
                      Start Time
                    </label>
                    <Input
                      id="startTime"
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="bg-white/60 border-white/60 text-gray-800"
                    />
                  </div>
                  <div>
                    <label htmlFor="endTime" className="block text-sm font-semibold text-gray-700 mb-2">
                      <Clock className="w-4 h-4 inline mr-1" />
                      End Time
                    </label>
                    <Input
                      id="endTime"
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="bg-white/60 border-white/60 text-gray-800"
                    />
                  </div>
                </div>

                {/* Privacy Setting */}
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="isPrivate"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                    className="w-4 h-4 text-purple-600 bg-white/60 border-white/60 rounded focus:ring-purple-500"
                  />
                  <label htmlFor="isPrivate" className="text-sm font-medium text-gray-700">
                    Make this event private (hidden from home page)
                  </label>
                </div>

                {/* Access Code Display (Read-only) */}
                <div className="p-4 bg-gray-50 rounded-lg">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Access Code (Cannot be changed)
                  </label>
                  <div className="text-2xl font-bold text-gray-800 tracking-wider">
                    {event.access_code}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    This code is used by guests to join your event
                  </p>
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold h-12 shadow-lg"
                  disabled={isSubmitting || !eventName.trim() || !venue.trim() || !eventDate}
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Updating Event...
                    </>
                  ) : (
                    <>
                      <Save className="w-5 h-5 mr-2" />
                      Update Event
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}

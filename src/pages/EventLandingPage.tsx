import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Music, Calendar, MapPin, Clock, Users } from 'lucide-react'
import type { Event } from '@/types'

export function EventLandingPage() {
  const navigate = useNavigate()
  const { code } = useParams<{ code: string }>()
  const { user } = db.useAuth()
  
  const [error, setError] = useState('')

  // Query events using the access code
  const { data, isLoading, error: queryError } = db.useQuery(
    code
      ? ({
          events: {
            $: {
              where: {
                access_code: code.toUpperCase(),
                is_active: true,
              },
            },
          },
        } as any)
      : null
  )

  const events = ((data as any)?.events || []) as Event[]
  const event = events.length > 0 ? events[0] : null

  // Debug logging
  // Debug logging removed for production

  // Store event info in sessionStorage when found
  useEffect(() => {
    if (event && code) {
      sessionStorage.setItem('eventId', event.id)
      sessionStorage.setItem('eventCode', code.toUpperCase())
      sessionStorage.setItem('joinedViaCode', 'true') // ✅ CRITICAL FLAG - Marks legitimate entry
      // Event access granted via code
    }
  }, [event, code])

  // Handle errors
  useEffect(() => {
    if (!code) {
      setError('No event code provided')
    } else if (!isLoading && events.length === 0) {
      setError('Event not found or has ended')
    } else if (queryError) {
      setError('Failed to load event details')
      console.error('Query error:', queryError)
    }
  }, [code, isLoading, events.length, queryError])

  const handleJoinEvent = () => {
    if (!event) return
    
    // Ensure event info is saved in sessionStorage
    sessionStorage.setItem('eventId', event.id)
    sessionStorage.setItem('eventCode', code?.toUpperCase() || event.access_code)
    sessionStorage.setItem('joinedViaCode', 'true')
    
    // 🚀 ALWAYS go directly to requests page (simplified flow)
    // Users can login inline if needed
    navigate(`/requests?code=${code?.toUpperCase() || event.access_code}`)
  }
  
  // 🎯 AUTO-REDIRECT: If user scans QR code, skip landing page and go straight to requests
  useEffect(() => {
    if (event && code) {
      // Auto-join after a brief moment (shows event info for 1.5s, then redirects)
      const timer = setTimeout(() => {
        handleJoinEvent()
      }, 1500)
      
      return () => clearTimeout(timer)
    }
  }, [event, code])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-700 font-medium">Loading event...</p>
        </div>
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center p-4">
        <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl max-w-md">
          <CardContent className="pt-12 pb-12 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">❌</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Event Not Found</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <Button onClick={() => navigate('/join')}>
              Try Another Code
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const startDate = new Date(event.starts_at)
  const endDate = new Date(event.ends_at)
  const isLive = new Date() >= startDate && new Date() <= endDate

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-300/40 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-300/40 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-2xl space-y-6">
          {/* Logo */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-3xl mb-4 shadow-2xl">
              <Music className="w-10 h-10 text-white" />
            </div>
          </div>

          {/* Event Card */}
          <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl">
            <CardContent className="pt-8 pb-8">
              {/* Event Header */}
              <div className="text-center mb-8">
                {isLive && (
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-full mb-4">
                    <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    <span className="font-semibold">LIVE NOW</span>
                  </div>
                )}
                <h1 className="text-4xl font-bold text-gray-800 mb-2">{event.name}</h1>
                <p className="text-lg text-gray-600">Request your favorite tracks!</p>
              </div>

              {/* Event Details */}
              <div className="space-y-4 mb-8">
                <div className="flex items-center gap-3 p-4 bg-white/40 rounded-xl">
                  <MapPin className="w-5 h-5 text-purple-600" />
                  <div>
                    <p className="text-sm text-gray-600">Venue</p>
                    <p className="font-semibold text-gray-800">{event.venue}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 bg-white/40 rounded-xl">
                  <Calendar className="w-5 h-5 text-purple-600" />
                  <div>
                    <p className="text-sm text-gray-600">Date</p>
                    <p className="font-semibold text-gray-800">
                      {startDate.toLocaleDateString('en-US', { 
                        weekday: 'long',
                        month: 'long', 
                        day: 'numeric', 
                        year: 'numeric' 
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 bg-white/40 rounded-xl">
                  <Clock className="w-5 h-5 text-purple-600" />
                  <div>
                    <p className="text-sm text-gray-600">Time</p>
                    <p className="font-semibold text-gray-800">
                      {startDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} 
                      {' - '}
                      {endDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl text-white">
                  <Users className="w-5 h-5" />
                  <div>
                    <p className="text-sm text-white/80">Access Code</p>
                    <p className="font-bold text-2xl tracking-wider">{event.access_code}</p>
                  </div>
                </div>
              </div>

              {/* CTA Button */}
              <Button
                onClick={handleJoinEvent}
                className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold h-14 text-lg shadow-xl"
                style={{ transition: 'background 0.3s ease' }}
              >
                {user ? 'Request Songs →' : 'Sign In to Request Songs →'}
              </Button>

              <p className="text-center text-sm text-gray-600 mt-4">
                🎵 Make the DJ play your favorite tracks!
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}


import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Calendar, MapPin, Clock, Sparkles, Copy, Download, Lock, Globe } from 'lucide-react'
import { generateEventCode } from '@/lib/eventCodeGenerator'
import { id } from '@instantdb/react'
import QRCode from 'react-qr-code'

export function CreateEventPage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()

  // Form state
  const [eventName, setEventName] = useState('')
  const [venue, setVenue] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [startTime, setStartTime] = useState('00:00')
  const [endTime, setEndTime] = useState('06:00')
  const [accessCode, setAccessCode] = useState(generateEventCode())
  const [isPrivate, setIsPrivate] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [createdEvent, setCreatedEvent] = useState<any>(null)

  const handleGenerateCode = () => {
    setAccessCode(generateEventCode())
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      // Combine date and time
      const startsAt = `${eventDate}T${startTime}:00`
      const endsAt = `${eventDate}T${endTime}:00`
      const now = new Date().toISOString()

      const eventId = id()
      
      // Create event in InstantDB
      await db.transact([
        (db.tx as any).events[eventId].update({
          name: eventName,
          venue: venue,
          access_code: accessCode.toUpperCase(),
          qr_slug: accessCode.toUpperCase(), // Using code as slug
          starts_at: startsAt,
          ends_at: endsAt,
          is_active: true,
          is_private: isPrivate,
          created_at: now,
          updated_at: now,
        }),
      ])

      // Store created event for success modal
      setCreatedEvent({
        id: eventId,
        name: eventName,
        venue: venue,
        access_code: accessCode.toUpperCase(),
        starts_at: startsAt,
        is_private: isPrivate,
      })
    } catch (err: any) {
      console.error('Failed to create event:', err)
      setError(err.message || 'Failed to create event')
      setIsSubmitting(false)
    }
  }

  const handleCopyCode = () => {
    navigator.clipboard.writeText(accessCode.toUpperCase())
    alert('Code copied!')
  }

  const handleCopyLink = () => {
    const link = `${window.location.origin}/e/${accessCode.toUpperCase()}`
    navigator.clipboard.writeText(link)
    alert('Link copied!')
  }

  const handleDownloadQR = () => {
    const svg = document.getElementById('qr-code-svg')
    if (!svg) return

    // Convert SVG to canvas
    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    canvas.width = 512
    canvas.height = 512

    img.onload = () => {
      // White background
      ctx!.fillStyle = 'white'
      ctx!.fillRect(0, 0, 512, 512)
      // Draw QR
      ctx!.drawImage(img, 0, 0, 512, 512)
      // Download
      const link = document.createElement('a')
      link.download = `${createdEvent.name.replace(/\s/g, '-')}-QR.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    }

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData)
  }

  // Success modal
  if (createdEvent) {
    const eventLink = `${window.location.origin}/e/${createdEvent.access_code}`
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center p-4">
        <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl max-w-2xl w-full">
          <CardHeader>
            <CardTitle className="text-3xl font-bold text-center text-gray-800">
              ✅ Event Created!
            </CardTitle>
            <CardDescription className="text-center text-gray-600">
              {createdEvent.is_private 
                ? '🔒 Private event - Share the code or QR only with invited guests'
                : '🌐 Public event - Guests can find it on the home page or use the code'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Access Code */}
            <div className="text-center p-6 bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl">
              <p className="text-white text-sm font-medium mb-2">Access Code</p>
              <p className="text-white text-5xl font-bold tracking-wider mb-2">
                {createdEvent.access_code}
              </p>
              <p className="text-white/80 text-sm">Share this code at the party!</p>
            </div>

            {/* QR Code */}
            <div className="bg-white rounded-xl p-8 text-center">
              <div className="w-64 h-64 mx-auto mb-4 flex items-center justify-center">
                <QRCode
                  id="qr-code-svg"
                  value={eventLink}
                  size={256}
                  level="H"
                  className="w-full h-full"
                />
              </div>
              <p className="text-sm text-gray-600 font-medium">Scan to join the party!</p>
              <p className="text-xs text-gray-500 mt-1 break-all">{eventLink}</p>
            </div>

            {/* Share Options */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Button
                onClick={handleCopyCode}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Copy className="w-4 h-4" />
                Copy Code
              </Button>
              <Button
                onClick={handleCopyLink}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Copy className="w-4 h-4" />
                Copy Link
              </Button>
              <Button
                onClick={handleDownloadQR}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download QR
              </Button>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                onClick={() => navigate('/dj/events')}
                className="flex-1 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white"
              >
                Go to Dashboard →
              </Button>
            </div>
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

      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl max-w-2xl w-full">
          <CardHeader>
            <div className="flex items-center gap-4 mb-4">
              <button
                onClick={() => navigate('/dj/events')}
                className="p-2 hover:bg-white/40 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-700" />
              </button>
              <div>
                <CardTitle className="text-2xl font-bold text-gray-800">
                  Create New Event
                </CardTitle>
                <CardDescription className="text-gray-600">
                  Set up your party and generate an access code
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Event Name */}
              <div className="space-y-2">
                <label htmlFor="eventName" className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Event Name *
                </label>
                <Input
                  id="eventName"
                  type="text"
                  placeholder="e.g., Summer Party 2025"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="bg-white/60 border-white/60 text-gray-800"
                  required
                />
              </div>

              {/* Venue */}
              <div className="space-y-2">
                <label htmlFor="venue" className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Venue *
                </label>
                <Input
                  id="venue"
                  type="text"
                  placeholder="e.g., Club XYZ"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="bg-white/60 border-white/60 text-gray-800"
                  required
                />
              </div>

              {/* Privacy Setting */}
              <div className="space-y-3">
                <label className="text-sm font-medium text-gray-700 block">
                  Event Privacy
                </label>
                
                <div className="grid grid-cols-2 gap-3">
                  {/* Public Option */}
                  <button
                    type="button"
                    onClick={() => setIsPrivate(false)}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      !isPrivate
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 bg-white/60 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <Globe className={`w-6 h-6 ${!isPrivate ? 'text-purple-600' : 'text-gray-400'}`} />
                      <span className={`font-semibold ${!isPrivate ? 'text-purple-700' : 'text-gray-600'}`}>
                        Public
                      </span>
                      <span className="text-xs text-gray-500 text-center">
                        Visible to all users
                      </span>
                    </div>
                  </button>

                  {/* Private Option */}
                  <button
                    type="button"
                    onClick={() => setIsPrivate(true)}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      isPrivate
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 bg-white/60 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <Lock className={`w-6 h-6 ${isPrivate ? 'text-purple-600' : 'text-gray-400'}`} />
                      <span className={`font-semibold ${isPrivate ? 'text-purple-700' : 'text-gray-600'}`}>
                        Private
                      </span>
                      <span className="text-xs text-gray-500 text-center">
                        Code/QR only
                      </span>
                    </div>
                  </button>
                </div>

                {/* Info Box */}
                {isPrivate ? (
                  <div className="p-3 rounded-lg bg-blue-100/80 border border-blue-200">
                    <p className="text-xs text-blue-800">
                      🔒 This event will not appear in the public event list. 
                      Guests can only join with the access code or QR code.
                    </p>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-green-100/80 border border-green-200">
                    <p className="text-xs text-green-800">
                      🌐 This event will be visible to all logged-in users on the home page.
                    </p>
                  </div>
                )}
              </div>

              {/* Access Code */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Access Code *
                </label>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                    className="bg-white/60 border-white/60 text-gray-800 font-mono text-lg font-bold"
                    maxLength={6}
                    required
                  />
                  <Button
                    type="button"
                    onClick={handleGenerateCode}
                    variant="outline"
                    className="px-4"
                  >
                    🎲 Random
                  </Button>
                </div>
                <p className="text-xs text-gray-600">
                  6 characters - guests will use this to join the event
                </p>
              </div>

              {/* Event Date */}
              <div className="space-y-2">
                <label htmlFor="eventDate" className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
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

              {/* Times */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="startTime" className="text-sm font-medium text-gray-700 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Start Time *
                  </label>
                  <Input
                    id="startTime"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="bg-white/60 border-white/60 text-gray-800"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="endTime" className="text-sm font-medium text-gray-700 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    End Time *
                  </label>
                  <Input
                    id="endTime"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="bg-white/60 border-white/60 text-gray-800"
                    required
                  />
                </div>
              </div>

              <p className="text-xs text-gray-600 bg-blue-100/60 p-3 rounded-lg">
                ℹ️ Default times: Midnight (00:00) to 6 AM (06:00)
              </p>

              {/* Error */}
              {error && (
                <div className="p-3 rounded-lg bg-red-100/80 border border-red-200 text-red-700 text-sm">
                  {error}
                </div>
              )}

              {/* Submit */}
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/dj/events')}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white"
                >
                  {isSubmitting ? 'Creating...' : 'Create Event'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}


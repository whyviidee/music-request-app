import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Music, User, LogOut, Send, Clock, CheckCircle2, XCircle, Trash2, ThumbsUp, Flame, Users, Settings, Home, Mail } from 'lucide-react'
import { SkeletonRequestCard, SkeletonList } from '@/components/ui/skeleton'
import { NotificationCenter } from '@/components/NotificationCenter'
import type { Request } from '@/types'
import { id } from '@instantdb/react'
import { fetchSongMetadata } from '@/services/metadataService'
import { toggleVote, useHasVoted } from '@/services/votingService'
import { getUserDisplayName } from '@/lib/userUtils'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'

export function RequestsPage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()
  const [searchParams] = useSearchParams()
  
  const [eventId, setEventId] = useState<string | null>(null)
  const [eventName, setEventName] = useState<string>('Event')
  const [songTitle, setSongTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [note, setNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState<'my-requests' | 'community'>('my-requests')
  const [isValidatingAccess, setIsValidatingAccess] = useState(true)
  
  // 🆕 Quick Login State
  const [showQuickLogin, setShowQuickLogin] = useState(false)
  const [loginEmail, setLoginEmail] = useState('')
  const [loginCode, setLoginCode] = useState('')
  const [sentLoginCode, setSentLoginCode] = useState(false)
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [loginError, setLoginError] = useState('')

  // Query user data to check if DJ/Admin
  const { data: userData } = db.useQuery(
    user?.id
      ? ({
          users: {
            $: {
              where: {
                id: user.id,
              },
            },
          },
        } as any)
      : null
  )

  const userRecord = ((userData as any)?.users?.[0] || null) as any
  const userRoles = userRecord?.roles || [userRecord?.role] || []
  const isDJOrAdmin = userRoles.includes('dj') || userRoles.includes('admin')
  
  // 🎵 Submit Request Function (using useCallback to avoid dependency issues)
  const submitRequest = useCallback(async (title: string, artistName: string, noteText: string) => {
    if (!user || !eventId) return { success: false, error: 'Missing user or event' }
    
    setIsSubmitting(true)
    try {
      const now = new Date().toISOString()
      const requestId = id()
      
      // Create request in InstantDB
      await db.transact([
        (db.tx as any).requests[requestId].update({
          user_id: user.id,
          event_id: eventId,
          input_title: title,
          input_artist: artistName,
          note: noteText || null,
          title: title,
          artist: artistName,
          status: 'pending',
          metadata_status: 'none',
          bpm_source: 'unknown',
          bpm_confidence: 'low',
          bpm_flags: [],
          external_ids: {},
          vote_count: 1,
          created_at: now,
          updated_at: now,
        }),
      ])

      // Reset form
      setSongTitle('')
      setArtist('')
      setNote('')
      setIsSubmitting(false)

      // Fetch metadata in the background
      fetchSongMetadata(title, artistName, { requestId }).then(result => {
        if (result.success) {
          console.log('✅ Metadata fetched successfully')
        } else {
          console.warn('⚠️ Metadata not found:', result.error)
        }
      }).catch(err => {
        console.error('❌ Metadata fetch error:', err)
      })
      
      return { success: true }
    } catch (error) {
      console.error('Failed to submit request:', error)
      setIsSubmitting(false)
      return { success: false, error }
    }
  }, [user, eventId])
  
  // 🎵 AUTO-SUBMIT: Check for pending request after login
  useEffect(() => {
    if (user && eventId && !isSubmitting) {
      const pendingRequestData = sessionStorage.getItem('pendingRequest')
      if (pendingRequestData) {
        try {
          const pending = JSON.parse(pendingRequestData)
          
          // Verify it's for the same event
          if (pending.eventId === eventId) {
            // Submit automatically
            submitRequest(pending.songTitle, pending.artist, pending.note).then(result => {
              if (result.success) {
                sessionStorage.removeItem('pendingRequest')
                alert('✅ Your song request has been submitted!')
              } else {
                console.error('Failed to submit pending request')
              }
            })
          } else {
            // Different event, clear old pending request
            sessionStorage.removeItem('pendingRequest')
          }
        } catch (error) {
          console.error('Error processing pending request:', error)
          sessionStorage.removeItem('pendingRequest')
        }
      }
    }
  }, [user, eventId, isSubmitting, submitRequest])

  // 🔒 Event Access Logic - Now accepts CODE from URL
  useEffect(() => {
    const codeFromUrl = searchParams.get('code') // 🆕 Accept code directly
    const eventFromUrl = searchParams.get('event')
    const eventFromStorage = sessionStorage.getItem('eventId')
    const joinedViaCode = sessionStorage.getItem('joinedViaCode')
    
    // 🆕 If code in URL, we'll load event by code (handled by separate query below)
    if (codeFromUrl) {
      sessionStorage.setItem('eventCode', codeFromUrl.toUpperCase())
      sessionStorage.setItem('joinedViaCode', 'true')
      setIsValidatingAccess(false)
      // eventId will be set by the event query below
      return
    }
    
    const foundEventId = eventFromUrl || eventFromStorage
    
    // DJs and Admins can access any event without code
    if (isDJOrAdmin && foundEventId) {
      setEventId(foundEventId)
      if (eventFromUrl) {
        sessionStorage.setItem('eventId', eventFromUrl)
      }
      setIsValidatingAccess(false)
      return
    }
    
    // GUESTS: Must have event AND must have joined via code
    if (!foundEventId || joinedViaCode !== 'true') {
      // No valid event access
      sessionStorage.clear()
      navigate('/join')
      return
    }
    
    setEventId(foundEventId)
    
    if (eventFromUrl) {
      sessionStorage.setItem('eventId', eventFromUrl)
    }
    
    setIsValidatingAccess(false)
  }, [searchParams, navigate, isDJOrAdmin])
  
  // 🆕 Query event by CODE if code is in URL
  const codeFromUrl = searchParams.get('code')
  const { data: eventByCodeData } = db.useQuery(
    codeFromUrl
      ? ({
          events: {
            $: {
              where: {
                access_code: codeFromUrl.toUpperCase(),
                is_active: true,
              },
            },
          },
        } as any)
      : null
  )
  
  // Set eventId from code query
  useEffect(() => {
    if (eventByCodeData) {
      const events = (eventByCodeData as any)?.events || []
      if (events.length > 0) {
        const event = events[0]
        setEventId(event.id)
        sessionStorage.setItem('eventId', event.id)
      }
    }
  }, [eventByCodeData])

  // Query event details
  const { data: eventData } = db.useQuery(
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

  useEffect(() => {
    if ((eventData as any)?.events?.length > 0) {
      setEventName((eventData as any).events[0].name)
    }
  }, [eventData])

  // Query user's requests from InstantDB (only for THIS event)
  const { data, isLoading: isLoadingRequests } = db.useQuery(
    user?.id && eventId
      ? ({
          requests: {
            $: {
              where: {
                user_id: user.id,
                event_id: eventId,
              },
            },
          },
        } as any)
      : null
  )

  // Query ALL pending requests for this event (community view)
  const { data: communityData, isLoading: isLoadingCommunity } = db.useQuery(
    eventId
      ? ({
    requests: {
      $: {
        where: {
          event_id: eventId,
                status: 'pending',
              },
            },
          },
        } as any)
      : null
  )

  const requests = ((data as any)?.requests || []) as Request[]
  const communityRequests = ((communityData as any)?.requests || []) as (Request & { user?: any })[]
  const pendingCount = requests.filter(r => r.status === 'pending').length
  const canSubmit = pendingCount < 3 && songTitle.trim() && artist.trim()

  // Debug logging removed for production

  // 🆕 Quick Login Functions
  const handleSendLoginCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    setIsLoggingIn(true)

    try {
      await db.auth.sendMagicCode({ email: loginEmail })
      setSentLoginCode(true)
    } catch (err: any) {
      setLoginError(err.message || 'Failed to send code')
    } finally {
      setIsLoggingIn(false)
    }
  }

  const handleVerifyLoginCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    setIsLoggingIn(true)

    try {
      await db.auth.signInWithMagicCode({ email: loginEmail, code: loginCode })
      
      // Close quick login
      setShowQuickLogin(false)
      setSentLoginCode(false)
      setLoginEmail('')
      setLoginCode('')
      
      // The useEffect will automatically detect the user and submit the pending request
    } catch (err: any) {
      setLoginError(err.message || 'Invalid code')
    } finally {
      setIsLoggingIn(false)
    }
  }


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // 🆕 If no user, save data and show quick login
    if (!user) {
      // Save pending request data to sessionStorage
      sessionStorage.setItem('pendingRequest', JSON.stringify({
        songTitle,
        artist,
        note,
        eventId,
      }))
      setShowQuickLogin(true)
      return
    }
    
    if (!canSubmit) return

    // User is logged in, submit directly
    const result = await submitRequest(songTitle, artist, note)
    if (!result.success) {
      alert('Failed to submit request. Please try again.')
    }
  }

  const handleLogout = async () => {
    await db.auth.signOut()
    navigate('/auth')
  }

  const handleDeleteRequest = async (requestId: string) => {
    if (!confirm('Are you sure you want to delete this request?')) {
      return
    }

    try {
      await db.transact([
        (db.tx as any).requests[requestId].delete(),
      ])
    } catch (error) {
      console.error('Failed to delete request:', error)
      alert('Failed to delete request. Please try again.')
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-700 text-sm font-medium">
            <Clock className="w-3.5 h-3.5" />
            Pending
          </div>
        )
      case 'accepted':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-500/20 text-green-700 text-sm font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Accepted
          </div>
        )
      case 'rejected':
    return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 text-red-700 text-sm font-medium">
            <XCircle className="w-3.5 h-3.5" />
            Rejected
      </div>
    )
      default:
        return null
    }
  }

  const getStatusMessage = (status: string) => {
    switch (status) {
      case 'pending':
        return '⏳ Waiting for DJ response...'
      case 'accepted':
        return '🎉 DJ will try to play it!'
      case 'rejected':
        return '😅 Try another track'
      default:
        return ''
    }
  }

  const getTimeAgo = (date: Date) => {
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
    if (seconds < 60) return 'Just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes} min ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`
    return date.toLocaleDateString()
  }

  // Show loading screen while validating access
  if (isValidatingAccess || !eventId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 relative overflow-hidden">
        {/* Background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-300/40 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-300/40 rounded-full blur-3xl" />
        </div>

        {/* Header Skeleton */}
        <header className="relative z-10 max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gray-200/60 rounded-2xl animate-pulse" />
              <div>
                <div className="w-32 h-6 bg-gray-200/60 rounded animate-pulse mb-2" />
                <div className="w-24 h-4 bg-gray-200/60 rounded animate-pulse" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gray-200/60 rounded-lg animate-pulse" />
              <div className="w-8 h-8 bg-gray-200/60 rounded-lg animate-pulse" />
              <div className="w-8 h-8 bg-gray-200/60 rounded-lg animate-pulse" />
            </div>
          </div>
        </header>

        {/* Main Content Skeleton */}
        <main className="relative z-10 max-w-4xl mx-auto px-4 pb-8">
          {/* Form Skeleton */}
          <div className="mb-8">
            <div className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg rounded-xl p-6">
              <div className="space-y-4">
                <div className="w-48 h-6 bg-gray-200/60 rounded animate-pulse" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="w-full h-12 bg-gray-200/60 rounded-lg animate-pulse" />
                  <div className="w-full h-12 bg-gray-200/60 rounded-lg animate-pulse" />
                </div>
                <div className="w-full h-12 bg-gray-200/60 rounded-lg animate-pulse" />
                <div className="w-32 h-10 bg-gray-200/60 rounded-lg animate-pulse" />
              </div>
            </div>
          </div>

          {/* Requests List Skeleton */}
          <div className="space-y-4">
            <SkeletonRequestCard />
            <SkeletonRequestCard />
            <SkeletonRequestCard />
          </div>
        </main>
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
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg">
                <Music className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold text-gray-800">{eventName}</h1>
                <p className="text-xs text-gray-600">Request your favorite tracks</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              {user && (
                <>
                  <NotificationCenter userId={user.id} />
                  {!isDJOrAdmin && (
                    <button
                      onClick={() => navigate('/home')}
                      className="p-2 hover:bg-white/40 rounded-lg transition-colors"
                      title="Back to Home"
                    >
                      <Home className="w-5 h-5 text-gray-700" />
                    </button>
                  )}
                  <button
                    onClick={() => navigate('/settings')}
                    className="p-2 hover:bg-white/40 rounded-lg transition-colors"
                    title="Settings"
                  >
                    <Settings className="w-5 h-5 text-gray-700" />
                  </button>
                  <button
                    onClick={handleLogout}
                    className="p-2 hover:bg-white/40 rounded-lg transition-colors"
                    title="Logout"
                  >
                    <LogOut className="w-5 h-5 text-gray-700" />
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
          {/* 🆕 Quick Login Banner (shown when not logged in) */}
          {!user && (
            <Card className="backdrop-blur-xl bg-gradient-to-r from-purple-500/40 to-blue-500/40 border-purple-300 shadow-2xl">
              <CardContent className="pt-6 pb-6">
                {!showQuickLogin ? (
                  <div className="text-center">
                    <h3 className="text-lg sm:text-xl font-bold text-white mb-2">
                      🎵 Welcome to {eventName}!
                    </h3>
                    <p className="text-white/90 mb-4">
                      Request your favorite songs! Quick login below to get started.
                    </p>
                    <Button
                      onClick={() => setShowQuickLogin(true)}
                      className="bg-white text-purple-600 hover:bg-gray-100 font-semibold"
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Quick Login (30 seconds)
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {!sentLoginCode ? (
                      <form onSubmit={handleSendLoginCode} className="space-y-3">
                        <div className="text-center mb-3">
                          <h3 className="text-lg font-bold text-white mb-1">
                            ⚡ Super Quick Login
                          </h3>
                          <p className="text-white/90 text-sm">
                            Enter your email, we'll send you a magic code!
                          </p>
                        </div>
                        
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                          <Input
                            type="email"
                            placeholder="your@email.com"
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            className="pl-10 bg-white/90 border-white text-gray-800 h-12 text-base"
                            required
                            autoFocus
                          />
                        </div>
                        
                        {loginError && (
                          <div className="p-2 rounded-lg bg-red-100 border border-red-200 text-red-700 text-sm">
                            {loginError}
                          </div>
                        )}
                        
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            onClick={() => setShowQuickLogin(false)}
                            variant="outline"
                            className="flex-1 bg-white/20 text-white border-white/40 hover:bg-white/30"
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            disabled={isLoggingIn}
                            className="flex-1 bg-white text-purple-600 hover:bg-gray-100 font-semibold"
                          >
                            {isLoggingIn ? 'Sending...' : 'Send Code →'}
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <form onSubmit={handleVerifyLoginCode} className="space-y-3">
                        <div className="text-center mb-3 p-3 bg-white/20 rounded-lg">
                          <p className="text-white font-semibold mb-1">
                            ✅ Code Sent!
                          </p>
                          <p className="text-white/90 text-sm">
                            Check <span className="font-bold">{loginEmail}</span>
                          </p>
                        </div>
                        
                        <Input
                          type="text"
                          placeholder="Enter 6-digit code"
                          value={loginCode}
                          onChange={(e) => setLoginCode(e.target.value)}
                          className="text-center text-lg font-bold tracking-widest bg-white/90 border-white text-gray-800 h-12"
                          maxLength={6}
                          required
                          autoFocus
                        />
                        
                        {loginError && (
                          <div className="p-2 rounded-lg bg-red-100 border border-red-200 text-red-700 text-sm">
                            {loginError}
                          </div>
                        )}
                        
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            onClick={() => {
                              setSentLoginCode(false)
                              setLoginCode('')
                              setLoginError('')
                            }}
                            variant="outline"
                            className="flex-1 bg-white/20 text-white border-white/40 hover:bg-white/30"
                          >
                            Back
                          </Button>
                          <Button
                            type="submit"
                            disabled={isLoggingIn || loginCode.length !== 6}
                            className="flex-1 bg-white text-purple-600 hover:bg-gray-100 font-semibold"
                          >
                            {isLoggingIn ? 'Verifying...' : 'Verify & Start →'}
                          </Button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
          
      {/* Request Form */}
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Music className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800">Request a Song</h2>
        </div>

            <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl">
              <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Song Title */}
                  <div className="space-y-2">
                    <label htmlFor="songTitle" className="text-sm font-medium text-gray-700">
                      Song Title *
                    </label>
            <Input
                      id="songTitle"
                      type="text"
                      placeholder="Enter song title"
                      value={songTitle}
                      onChange={(e) => setSongTitle(e.target.value)}
                      className="bg-white/60 border-white/60 text-gray-800 placeholder:text-gray-500 h-12 text-base"
              required
            />
          </div>

          {/* Artist */}
                  <div className="space-y-2">
                    <label htmlFor="artist" className="text-sm font-medium text-gray-700">
                      Artist *
                    </label>
            <Input
              id="artist"
                      type="text"
                      placeholder="Enter artist name"
                      value={artist}
                      onChange={(e) => setArtist(e.target.value)}
                      className="bg-white/60 border-white/60 text-gray-800 placeholder:text-gray-500 h-12 text-base"
              required
            />
          </div>

                  {/* Note */}
                  <div className="space-y-2">
                    <label htmlFor="note" className="text-sm font-medium text-gray-700">
                      Note (optional)
                    </label>
                    <textarea
              id="note"
                      placeholder="Add a message for the DJ..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
                      className="flex min-h-[80px] w-full rounded-lg border border-white/60 bg-white/60 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 disabled:cursor-not-allowed disabled:opacity-50 transition-colors resize-none"
                      maxLength={200}
            />
                    <p className="text-xs text-gray-600">{note.length}/200 characters</p>
          </div>

                  {/* Request Limit Warning */}
                  {pendingCount >= 3 && (
                    <div className="p-3 rounded-lg bg-yellow-100/80 border border-yellow-200 text-yellow-800 text-sm">
                      ⚠️ You have 3 pending requests. Wait for the DJ to respond before submitting more.
                    </div>
                  )}

          {/* Submit Button */}
          <Button
            type="submit"
                    className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold h-12 text-base shadow-lg touch-manipulation"
                    style={{ transition: 'background 0.3s ease, box-shadow 0.3s ease' }}
                    disabled={!user ? false : (!canSubmit || isSubmitting)}
          >
            {isSubmitting ? (
              <>
                        <Send className="w-4 h-4 animate-pulse" />
                        Sending...
              </>
            ) : !user ? (
              <>
                        <Mail className="w-4 h-4" />
                Quick Login to Request →
              </>
            ) : (
              <>
                        <Send className="w-4 h-4" />
                Submit Request
              </>
            )}
          </Button>

                  <p className="text-xs text-center text-gray-600">
                    {user ? `${pendingCount}/3 pending requests` : 'Login takes 30 seconds! 🚀'}
                  </p>
        </form>
              </CardContent>
            </Card>
          </section>

          {/* Tabs - Only show "My Requests" if logged in */}
          <section>
            {user ? (
              <div className="flex gap-2 mb-6 backdrop-blur-xl bg-white/40 p-1 rounded-xl border border-white/40 shadow-lg">
                <button
                  onClick={() => setActiveTab('my-requests')}
                  className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
                    activeTab === 'my-requests'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg'
                      : 'text-gray-700 hover:bg-white/60'
                  }`}
                >
                  <User className="w-5 h-5" />
                  My Requests
                  {requests.length > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      activeTab === 'my-requests'
                        ? 'bg-white/30 text-white'
                        : 'bg-purple-100 text-purple-700'
                    }`}>
                      {requests.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab('community')}
                  className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
                    activeTab === 'community'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg'
                      : 'text-gray-700 hover:bg-white/60'
                  }`}
                >
                  <Users className="w-5 h-5" />
                  Community
                  {communityRequests.length > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      activeTab === 'community'
                        ? 'bg-white/30 text-white'
                        : 'bg-orange-100 text-orange-700'
                    }`}>
                      {communityRequests.length}
                    </span>
                  )}
                </button>
              </div>
            ) : (
              <div className="mb-6 backdrop-blur-xl bg-white/40 p-1 rounded-xl border border-white/40 shadow-lg">
                <div className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg">
                  <Users className="w-5 h-5" />
                  Community Requests
                  {communityRequests.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-white/30 text-white">
                      {communityRequests.length}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* My Requests Tab Content - Only for logged in users */}
            {user && activeTab === 'my-requests' && (
        <div>

            {requests.length === 0 ? (
              <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl">
                <CardContent className="pt-6 pb-6 text-center">
                  <Music className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 font-medium">No requests yet</p>
                  <p className="text-sm text-gray-500 mt-1">Submit your first song request above!</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {requests.map((request) => (
                  <Card key={request.id} className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
                    <CardContent className="pt-4 pb-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-gray-800 text-lg">
                              {request.title}
                            </h3>
                            {/* Vote count badge */}
                            {request.vote_count > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-orange-400 to-red-500 text-white text-xs font-bold">
                                <Flame className="w-3 h-3" fill="currentColor" />
                                {request.vote_count}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mt-0.5">{request.artist}</p>
                          
                          {/* Metadata badges (NO BPM for guests) */}
                          {(request.genre || request.year) && (
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              {request.genre && (
                                <span className="px-2 py-1 rounded-md bg-purple-100 text-purple-700 text-xs font-medium">
                                  {request.genre}
                                </span>
                              )}
                              {request.year && (
                                <span className="px-2 py-1 rounded-md bg-gray-100 text-gray-700 text-xs">
                                  {request.year}
                                </span>
                              )}
        </div>
                          )}
                          
                          <p className="text-xs text-gray-500 mt-2">{getTimeAgo(new Date(request.created_at))}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {getStatusBadge(request.status)}
                          {request.status === 'pending' && (
                            <button
                              onClick={() => handleDeleteRequest(request.id)}
                              className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                              title="Delete request"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </button>
                          )}
                  </div>
                </div>
                      <p className="text-sm text-gray-700 mt-3 font-medium">
                        {getStatusMessage(request.status)}
                      </p>
                      {request.note && (
                        <p className="text-sm text-gray-600 mt-2 italic">
                          "{request.note}"
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
            )}

            {/* Community Requests Tab Content - Always show for non-logged users, show for logged users on community tab */}
            {(!user || activeTab === 'community') && (
              <div>

            {isLoadingCommunity ? (
              <div className="space-y-4">
                <SkeletonRequestCard />
                <SkeletonRequestCard />
                <SkeletonRequestCard />
              </div>
            ) : communityRequests.length === 0 ? (
              <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl">
                <CardContent className="pt-6 pb-6 text-center">
                  <Music className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 font-medium">No community requests yet</p>
                  <p className="text-sm text-gray-500 mt-1">Be the first to request a song!</p>
                </CardContent>
              </Card>
        ) : (
          <div className="space-y-3">
                {communityRequests
                  .sort((a, b) => b.vote_count - a.vote_count) // Sort by votes (most voted first)
                  .map((request) => (
                    <CommunityRequestCard
                key={request.id}
                      request={request}
                      userId={user?.id}
                      getTimeAgo={getTimeAgo}
              />
            ))}
          </div>
        )}
              </div>
            )}
          </section>
        </main>

                      {/* Footer */}
                      <footer className="max-w-2xl mx-auto px-4 py-6 text-center">
                        <p className="text-sm text-gray-700 font-medium">
                          🎵 Good vibes only! 🎉
                        </p>
                        <p className="text-xs text-gray-600 mt-2">
                          Developed by{' '}
                          <a 
                            href="https://instagram.com/deejay.dago" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="font-semibold text-purple-700 hover:text-purple-800 hover:underline transition-colors"
                          >
                            Yuri Dagot
                          </a>
                        </p>
                      </footer>
      </div>
    </div>
  )
}

/**
 * Community Request Card with Upvote Button
 */
function CommunityRequestCard({
  request,
  userId,
  getTimeAgo,
}: {
  request: Request & { user?: any }
  userId: string | undefined
  getTimeAgo: (date: Date) => string
}) {
  const [isVoting, setIsVoting] = useState(false)
  const { hasVoted, voteId } = useHasVoted(request.id, userId)
  const isOwnRequest = request.user_id === userId

  const handleUpvote = async () => {
    if (!userId || isOwnRequest) return // Can't vote on own requests

    setIsVoting(true)
    try {
      const result = await toggleVote(request.id, userId, hasVoted, request.vote_count || 0, voteId || undefined)
      if (!result.success) {
        console.error('Failed to vote:', result.error)
      }
    } catch (error) {
      console.error('Vote error:', error)
    } finally {
      setIsVoting(false)
    }
  }

  return (
    <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
      <CardContent className="pt-4 pb-4">
        <div className="flex items-start gap-3">
          {/* Upvote Button */}
          <div className="flex flex-col items-center gap-1 flex-shrink-0">
            <button
              onClick={handleUpvote}
              disabled={isVoting || isOwnRequest}
              className={`
                p-2 rounded-lg transition-all transform
                ${isOwnRequest
                  ? 'bg-gray-100 cursor-not-allowed opacity-50'
                  : hasVoted
                  ? 'bg-gradient-to-br from-orange-400 to-red-500 text-white shadow-lg scale-110'
                  : 'bg-white/60 hover:bg-gradient-to-br hover:from-orange-400 hover:to-red-500 hover:text-white hover:scale-105'
                }
                ${isVoting ? 'opacity-50 cursor-wait' : ''}
              `}
              title={isOwnRequest ? 'Your own request' : hasVoted ? 'Remove vote' : 'Upvote this request'}
            >
              <ThumbsUp className={`w-5 h-5 ${hasVoted ? 'fill-current' : ''}`} />
            </button>
            {/* Vote Count */}
            <span
              className={`
                text-sm font-bold px-2 py-0.5 rounded-full
                ${request.vote_count > 10
                  ? 'bg-gradient-to-r from-orange-400 to-red-500 text-white'
                  : request.vote_count > 5
                  ? 'bg-orange-100 text-orange-700'
                  : 'bg-gray-100 text-gray-700'
                }
              `}
            >
              {request.vote_count}
            </span>
          </div>

          {/* Song Info */}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-gray-800 text-lg">{request.title}</h3>
              {request.vote_count > 10 && (
                <Flame className="w-5 h-5 text-orange-500 animate-pulse" fill="currentColor" />
              )}
            </div>
            <p className="text-sm text-gray-600">{request.artist}</p>

            {/* Metadata badges (NO BPM for guests) */}
            {(request.genre || request.year) && (
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {request.genre && (
                  <span className="px-2 py-1 rounded-md bg-purple-100 text-purple-700 text-xs font-medium">
                    {request.genre}
                  </span>
                )}
                {request.year && (
                  <span className="px-2 py-1 rounded-md bg-gray-100 text-gray-700 text-xs">
                    {request.year}
                  </span>
                )}
              </div>
            )}

            {/* Requester & Time */}
            <p className="text-xs text-gray-500 mt-2">
              {isOwnRequest ? (
                <span className="font-semibold text-purple-600">Your request</span>
              ) : (
                <span>Requested by {getUserDisplayName(request.user)}</span>
              )}
              {' • '}
              {getTimeAgo(new Date(request.created_at))}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}


import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Music, LogOut, Calendar, MapPin, Clock, Users, Settings, Search, QrCode } from 'lucide-react'
import { SkeletonEventCard, SkeletonList, SkeletonCard } from '@/components/ui/skeleton'
import { NotificationCenter } from '@/components/NotificationCenter'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { QRCodeScanner } from '@/components/QRCodeScanner'
import { useLanguage } from '@/contexts/LanguageContext'
import { t } from '@/lib/i18n'
import type { Event } from '@/types'

export function HomePage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()
  const { language } = useLanguage()
  const [searchQuery, setSearchQuery] = useState('')
  const [showQRScanner, setShowQRScanner] = useState(false)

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

  // Query all active events
  const { data, isLoading } = db.useQuery({
    events: {
      $: {
        where: {
          is_active: true,
        },
      },
    },
  } as any)

  // Filter out private events (undefined/null = public by default)
  const allEvents = ((data as any)?.events || []) as Event[]
  let events = allEvents.filter(event => event.is_private !== true)
  
  // 🚫 GUESTS: Filter out past events (only show LIVE and UPCOMING)
  // DJs and Admins can see all events including past ones
  if (!isDJOrAdmin) {
    const now = new Date()
    events = events.filter(event => {
      const eventEnd = new Date(event.ends_at)
      return eventEnd >= now // Only show events that haven't ended yet
    })
  }

  // Filter events by search query
  const filteredEvents = events.filter(event => {
    const query = searchQuery.toLowerCase()
    return (
      event.name.toLowerCase().includes(query) ||
      event.venue.toLowerCase().includes(query) ||
      event.access_code.toLowerCase().includes(query)
    )
  })

  // Sort events: live first, then upcoming, then past
  const sortedEvents = [...filteredEvents].sort((a, b) => {
    const now = new Date()
    const aStart = new Date(a.starts_at)
    const aEnd = new Date(a.ends_at)
    const bStart = new Date(b.starts_at)
    const bEnd = new Date(b.ends_at)

    const aIsLive = now >= aStart && now <= aEnd
    const bIsLive = now >= bStart && now <= bEnd
    const aIsUpcoming = aStart > now
    const bIsUpcoming = bStart > now

    if (aIsLive && !bIsLive) return -1
    if (!aIsLive && bIsLive) return 1
    if (aIsUpcoming && !bIsUpcoming) return -1
    if (!aIsUpcoming && bIsUpcoming) return 1

    return bStart.getTime() - aStart.getTime()
  })

  const handleLogout = async () => {
    sessionStorage.clear()
    await db.auth.signOut()
    navigate('/auth')
  }

  const handleQRCodeScan = (decodedText: string) => {
    setShowQRScanner(false)
    
    // Extract event code from URL or direct code
    let eventCode = decodedText
    
    // If it's a full URL (e.g., https://app.com/e/ABC123)
    if (decodedText.includes('/e/')) {
      const parts = decodedText.split('/e/')
      eventCode = parts[parts.length - 1]
    }
    
    // Navigate to event landing page
    navigate(`/e/${eventCode.toUpperCase()}`)
  }

  const handleJoinEvent = (event: Event) => {
    // Navigate to join page where user must enter the code manually
    // Just seeing the event on HomePage doesn't grant access - user must prove they're at the party
    navigate('/join')
  }

  function isEventLive(event: Event): boolean {
    const now = new Date()
    const starts = new Date(event.starts_at)
    const ends = new Date(event.ends_at)
    return now >= starts && now <= ends
  }

  function formatDate(dateStr: string): string {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 relative overflow-hidden">
        {/* Background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-300/40 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-300/40 rounded-full blur-3xl" />
        </div>

        {/* Header */}
        <header className="relative z-10 max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center">
                <Music className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">{t('home', 'title', language)}</h1>
                <p className="text-sm text-gray-600">{t('home', 'subtitle', language)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gray-200/60 rounded-lg animate-pulse" />
              <div className="w-8 h-8 bg-gray-200/60 rounded-lg animate-pulse" />
              <div className="w-8 h-8 bg-gray-200/60 rounded-lg animate-pulse" />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="relative z-10 max-w-6xl mx-auto px-4 pb-8">
          {/* Search Bar Skeleton */}
          <div className="mb-8">
            <div className="relative max-w-md mx-auto">
              <div className="w-full h-12 bg-gray-200/60 rounded-xl animate-pulse" />
            </div>
          </div>

          {/* Events Grid Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <SkeletonEventCard />
            <SkeletonEventCard />
            <SkeletonEventCard />
          </div>

          {/* Help Card Skeleton */}
          <div className="mt-8">
            <SkeletonCard />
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
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg">
                <Music className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-800">{t('home', 'title', language)}</h1>
                <p className="text-xs sm:text-sm text-gray-600">{t('home', 'subtitle', language)}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <LanguageSwitcher />
              <NotificationCenter userId={user?.id || ''} />
              <button
                onClick={() => setShowQRScanner(true)}
                className="p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                title={t('home', 'scanQRCode', language)}
              >
                <QrCode className="w-5 h-5 text-gray-700" />
              </button>
              <button
                onClick={() => navigate('/join')}
                className="p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                title={t('home', 'enterEventCode', language)}
              >
                <Search className="w-5 h-5 text-gray-700" />
              </button>
              <button
                onClick={() => navigate('/settings')}
                className="p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                title={t('home', 'settings', language)}
              >
                <Settings className="w-5 h-5 text-gray-700" />
              </button>
              <button
                onClick={handleLogout}
                className="p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                title={t('home', 'logout', language)}
              >
                <LogOut className="w-5 h-5 text-gray-700" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
          {/* Search Bar */}
          <div className="backdrop-blur-xl bg-white/40 rounded-xl p-4 border border-white/40 shadow-lg">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
              <Input
                type="text"
                placeholder={t('home', 'searchPlaceholder', language)}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white/60 border-white/60 text-gray-800 placeholder:text-gray-500"
              />
            </div>
          </div>

          {/* Events List */}
          {sortedEvents.length === 0 ? (
            <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl">
              <CardContent className="pt-12 pb-12 text-center">
                <Music className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-gray-800 mb-2">
                  {searchQuery ? t('home', 'noEventsFound', language) : t('home', 'noEventsAvailable', language)}
                </h3>
                <p className="text-gray-600">
                  {searchQuery 
                    ? t('home', 'tryDifferentSearch', language)
                    : t('home', 'checkBackLater', language)}
                </p>
                {searchQuery && (
                  <Button
                    onClick={() => setSearchQuery('')}
                    className="mt-4"
                    variant="outline"
                  >
                    {t('home', 'clearSearch', language)}
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedEvents.map(event => {
                const isLive = isEventLive(event)
                const isUpcoming = new Date(event.starts_at) > new Date()
                const statusConfig = isLive
                  ? { color: 'bg-green-500', label: 'LIVE', textColor: 'text-green-600' }
                  : isUpcoming
                  ? { color: 'bg-blue-500', label: 'UPCOMING', textColor: 'text-blue-600' }
                  : { color: 'bg-gray-400', label: 'ENDED', textColor: 'text-gray-600' }

                return (
                  <Card 
                    key={event.id}
                    className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg hover:shadow-xl transition-shadow"
                  >
                    <CardContent className="pt-6">
                      <div className="space-y-4">
                        {/* Header */}
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-xl font-bold text-gray-800 flex-1 line-clamp-1">
                              {event.name}
                            </h3>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold text-white ${statusConfig.color}`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                              {statusConfig.label}
                            </span>
                          </div>
                        </div>

                        {/* Details */}
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2 text-gray-600">
                            <MapPin className="w-4 h-4 flex-shrink-0" />
                            <span className="line-clamp-1">{event.venue}</span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="w-4 h-4 flex-shrink-0" />
                            <span className="line-clamp-1">{formatDate(event.starts_at)}</span>
                          </div>
                          <div className="flex items-center gap-2 text-purple-700">
                            <Users className="w-4 h-4 flex-shrink-0" />
                            <span className="font-mono font-bold">{event.access_code}</span>
                          </div>
                        </div>

                        {/* Join Button */}
                        <Button
                          onClick={() => handleJoinEvent(event)}
                          className="w-full h-12 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold text-base touch-manipulation"
                          disabled={!isLive && !isUpcoming}
                        >
                          {isLive ? t('home', 'joinNow', language) : isUpcoming ? t('home', 'joinEvent', language) : t('home', 'eventEnded', language)}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}

          {/* Help Card */}
          <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
            <CardContent className="pt-6 pb-6">
              <div className="text-center space-y-3">
                <p className="text-sm text-gray-700 font-medium">
                  🔍 {t('home', 'cantFindEvent', language)}
                </p>
                <p className="text-xs text-gray-600">
                  {t('home', 'privateEventsNote', language)}
                </p>
                <Button
                  onClick={() => navigate('/join')}
                  variant="outline"
                  className="bg-white/60"
                >
                  {t('home', 'enterEventCode', language)}
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>

        {/* Footer */}
        <footer className="max-w-6xl mx-auto px-4 py-6 text-center">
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

      {/* QR Scanner Modal */}
      {showQRScanner && (
        <QRCodeScanner
          onScanSuccess={handleQRCodeScan}
          onClose={() => setShowQRScanner(false)}
        />
      )}
    </div>
  )
}


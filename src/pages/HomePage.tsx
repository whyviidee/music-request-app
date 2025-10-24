import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Music, LogOut, Calendar, MapPin, Users, Settings, Search, QrCode } from 'lucide-react'
import { SkeletonEventCard, SkeletonCard } from '@/components/ui/skeleton'
import { NotificationCenter } from '@/components/NotificationCenter'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ThemeToggle } from '@/components/ThemeToggle'
import { QRCodeScanner } from '@/components/QRCodeScanner'
import Logo from '@/components/Logo'
import { useLanguage } from '@/contexts/LanguageContext'
import { t } from '@/lib/i18n'
import { formatEventDateForDisplay } from '@/lib/eventTimeUtils'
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

  // Filter out private events and hidden events (undefined/null = public/visible by default)
  const allEvents = ((data as any)?.events || []) as Event[]
  let events = allEvents.filter(event => event.is_private !== true && event.is_visible !== false)
  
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
    
    // Clear any old event data
    sessionStorage.clear()
    
    // Store the event code and mark as joined via code
    sessionStorage.setItem('eventCode', eventCode.toUpperCase())
    sessionStorage.setItem('joinedViaCode', 'true')
    
    // Navigate directly to requests page with the code
    navigate(`/requests?code=${eventCode.toUpperCase()}`)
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


  if (isLoading) {
    return (
      <div className="min-h-screen relative overflow-hidden" style={{
        background: 'var(--gradient-primary)'
      }}>

        {/* Header */}
        <header className="relative z-10 max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Logo size="md" onClick={() => navigate('/home')} />
              <div>
                <h1 className="text-2xl font-bold theme-text-high-contrast">{t('home', 'title', language)}</h1>
                <p className="text-sm theme-text-medium-contrast">{t('home', 'subtitle', language)}</p>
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
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold theme-text-high-contrast">{t('home', 'title', language)}</h1>
                <p className="text-xs sm:text-sm theme-text-medium-contrast">{t('home', 'subtitle', language)}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <ThemeToggle />
              <LanguageSwitcher />
              <NotificationCenter userId={user?.id || ''} />
              <button
                onClick={() => setShowQRScanner(true)}
                className="p-2 hover:bg-white/20 dark:hover:bg-white/10 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                title={t('home', 'scanQRCode', language)}
              >
                <QrCode className="w-5 h-5 theme-text-medium-contrast" />
              </button>
              <button
                onClick={() => navigate('/join')}
                className="p-2 hover:bg-white/20 dark:hover:bg-white/10 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                title={t('home', 'enterEventCode', language)}
              >
                <Search className="w-5 h-5 theme-text-medium-contrast" />
              </button>
              <button
                onClick={() => navigate('/settings')}
                className="p-2 hover:bg-white/20 dark:hover:bg-white/10 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                title={t('home', 'settings', language)}
              >
                <Settings className="w-5 h-5 theme-text-medium-contrast" />
              </button>
              <button
                onClick={handleLogout}
                className="p-2 hover:bg-white/20 dark:hover:bg-white/10 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                title={t('home', 'logout', language)}
              >
                <LogOut className="w-5 h-5 theme-text-medium-contrast" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
          {/* Events List */}
          {sortedEvents.length === 0 ? (
            <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl">
              <CardContent className="pt-12 pb-12 text-center">
                <Music className="w-16 h-16 theme-text-low-contrast mx-auto mb-4" />
                <h3 className="text-xl font-bold theme-text-high-contrast mb-2">
                  {searchQuery ? t('home', 'noEventsFound', language) : t('home', 'noEventsAvailable', language)}
                </h3>
                <p className="theme-text-medium-contrast">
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
                    className="backdrop-blur-xl theme-card-enhanced shadow-lg hover:shadow-xl transition-shadow"
                  >
                    <CardContent className="pt-6">
                      <div className="space-y-4">
                        {/* Header */}
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-xl font-bold theme-text-high-contrast flex-1 break-words">
                              {event.name}
                            </h3>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold text-white ${statusConfig.color} flex-shrink-0`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                              {statusConfig.label}
                            </span>
                          </div>
                        </div>

                        {/* Details */}
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2 theme-text-medium-contrast">
                            <MapPin className="w-4 h-4 flex-shrink-0" />
                            <span className="break-words">{event.venue}</span>
                          </div>
                          <div className="flex items-center gap-2 theme-text-medium-contrast">
                            <Calendar className="w-4 h-4 flex-shrink-0" />
                            <span className="break-words">{formatEventDateForDisplay(event.starts_at)}</span>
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
          <Card className="backdrop-blur-xl theme-card-enhanced shadow-lg">
            <CardContent className="pt-6 pb-6">
              <div className="text-center space-y-3">
                <p className="text-sm theme-text-medium-contrast font-medium">
                  🔍 {t('home', 'cantFindEvent', language)}
                </p>
                <p className="text-xs theme-text-low-contrast">
                  {t('home', 'privateEventsNote', language)}
                </p>
                <Button
                  onClick={() => navigate('/join')}
                  variant="outline"
                  className="theme-card-secondary hover:theme-card-enhanced border theme-border"
                >
                  {t('home', 'enterEventCode', language)}
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>

        {/* Footer */}
        <footer className="max-w-6xl mx-auto px-4 py-6 text-center">
          <p className="text-sm theme-text-medium-contrast font-medium">
            🎵 Good vibes only! 🎉
          </p>
          <p className="text-xs theme-text-low-contrast mt-2">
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


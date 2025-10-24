import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Music, LogOut, QrCode } from 'lucide-react'
import { normalizeEventCode, isValidEventCode } from '@/lib/eventCodeGenerator'
import { QRCodeScanner } from '@/components/QRCodeScanner'
import { ThemeToggle } from '@/components/ThemeToggle'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { useLanguage } from '@/contexts/LanguageContext'
import { t } from '@/lib/i18n'

export function JoinEventPage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()
  const { language } = useLanguage()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [showQRScanner, setShowQRScanner] = useState(false)
  const [isCheckingSavedCode, setIsCheckingSavedCode] = useState(true)

  // Helper functions for localStorage
  const getSavedEventCode = () => {
    if (!user?.id) return null
    const saved = localStorage.getItem(`eventCode_${user.id}`)
    return saved ? JSON.parse(saved) : null
  }

  const saveEventCode = (eventCode: string) => {
    if (!user?.id) return
    const eventData = {
      code: eventCode,
      timestamp: new Date().toISOString(),
      userId: user.id
    }
    localStorage.setItem(`eventCode_${user.id}`, JSON.stringify(eventData))
  }

  const clearSavedEventCode = () => {
    if (!user?.id) return
    localStorage.removeItem(`eventCode_${user.id}`)
  }

  // Check for saved event code on component mount
  useEffect(() => {
    if (user?.id) {
      const savedEventData = getSavedEventCode()
      if (savedEventData && savedEventData.code) {
        // Auto-redirect to the saved event
        sessionStorage.setItem('eventCode', savedEventData.code)
        sessionStorage.setItem('joinedViaCode', 'true')
        navigate(`/requests?code=${savedEventData.code}`)
        return
      }
    }
    setIsCheckingSavedCode(false)
  }, [user?.id, navigate])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    const normalizedCode = normalizeEventCode(code)
    
    if (!isValidEventCode(normalizedCode)) {
      setError(t('joinEventPage', 'error', language))
      return
    }

    // Clear any old event data before joining new event
    sessionStorage.clear()
    
    // Store the event code for validation in requests page
    sessionStorage.setItem('eventCode', normalizedCode)
    sessionStorage.setItem('joinedViaCode', 'true')
    
    // Save the event code for future use (if user is logged in)
    if (user?.id) {
      saveEventCode(normalizedCode)
    }
    
    // Go directly to requests page (skip intermediate page)
    navigate(`/requests?code=${normalizedCode}`)
  }

  const handleLogout = async () => {
    sessionStorage.clear()
    clearSavedEventCode() // Clear saved event code on logout
    await db.auth.signOut()
    navigate('/auth')
  }

  const handleQRCodeScan = (decodedText: string) => {
    setShowQRScanner(false)
    sessionStorage.clear()
    
    let eventCode = decodedText
    if (decodedText.includes('/e/')) {
      const parts = decodedText.split('/e/')
      eventCode = parts[parts.length - 1]
    }
    
    const normalizedCode = eventCode.toUpperCase()
    
    // Store the event code for validation in requests page
    sessionStorage.setItem('eventCode', normalizedCode)
    sessionStorage.setItem('joinedViaCode', 'true')
    
    // Save the event code for future use (if user is logged in)
    if (user?.id) {
      saveEventCode(normalizedCode)
    }
    
    // Go directly to requests page (skip intermediate page)
    navigate(`/requests?code=${normalizedCode}`)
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
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg">
                <Music className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold theme-text-high-contrast">Music Request App</h1>
                <p className="text-xs sm:text-sm theme-text-medium-contrast">Join Event</p>
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <ThemeToggle />
              <LanguageSwitcher />
              {user && (
                <button
                  onClick={handleLogout}
                  className="p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5 theme-text-medium-contrast" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Loading State */}
        {isCheckingSavedCode ? (
          <main className="max-w-7xl mx-auto px-4 py-8 flex items-center justify-center min-h-[calc(100vh-80px)]">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="theme-text-medium-contrast font-medium">Checking saved event...</p>
            </div>
          </main>
        ) : (
          /* Main Content */
          <main className="max-w-7xl mx-auto px-4 py-8 flex items-center justify-center min-h-[calc(100vh-80px)]">
          <div className="w-full max-w-md">
            {/* Logo */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-3xl mb-4 shadow-2xl">
                <Music className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-4xl font-bold font-display text-gradient">
                {t('joinEventPage', 'title', language)}
              </h1>
              <p className="theme-text-primary mt-2 font-medium">
                {user ? t('joinEventPage', 'subtitle', language) : t('joinEventPage', 'subtitleGuest', language)}
              </p>
            </div>

            {/* Join Card */}
            <Card className="backdrop-blur-xl theme-card shadow-2xl">
          <CardHeader>
            <CardTitle className="text-2xl font-display theme-text-primary text-center">
              {t('joinEventPage', 'enterPartyCode', language)}
            </CardTitle>
            <CardDescription className="theme-text-secondary text-center">
              {user 
                ? t('joinEventPage', 'description', language)
                : t('joinEventPage', 'descriptionGuest', language)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Input
                  type="text"
                  placeholder={t('joinEventPage', 'placeholder', language)}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="text-center text-lg sm:text-xl font-bold tracking-widest theme-card-secondary theme-text-primary placeholder:theme-text-secondary h-12"
                  maxLength={4}
                  required
                  autoFocus
                />
                <p className="text-xs text-center theme-text-secondary">
                  {t('joinEventPage', 'example', language)}
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-100/80 border border-red-200 text-red-700 text-sm text-center">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={code.length !== 4}
                className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold h-12"
                style={{ transition: 'background 0.3s ease' }}
              >
                {t('joinEventPage', 'joinButton', language)}
              </Button>

              <div className="text-center pt-4">
                <p className="text-sm theme-text-secondary mb-3">{t('joinEventPage', 'or', language)}</p>
                <Button
                  type="button"
                  onClick={() => setShowQRScanner(true)}
                  variant="outline"
                  className="w-full theme-card-secondary"
                >
                  <QrCode className="w-4 h-4 mr-2" />
                  {t('joinEventPage', 'scanQRCode', language)}
                </Button>
              </div>

              {/* Info Box - Security Notice */}
              <div className="p-3 rounded-lg bg-blue-100/80 border border-blue-200">
                <p className="text-xs text-blue-800 text-center">
                  🔒 {t('joinEventPage', 'privacyNote', language)}
                </p>
              </div>
            </form>
          </CardContent>
        </Card>

            {/* Footer */}
            <div className="text-center mt-6 space-y-2">
              <p className="text-sm theme-text-medium-contrast font-medium">
                {t('joinEventPage', 'footer', language)}
              </p>
              <p className="text-xs text-gray-600">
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
            </div>
          </div>
        </main>
        )}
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


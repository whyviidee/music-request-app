import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Music, Mail, Sparkles } from 'lucide-react'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { useLanguage } from '@/contexts/LanguageContext'
import { t } from '@/lib/i18n'

export function AuthPage() {
  const navigate = useNavigate()
  const { language } = useLanguage()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [sentCode, setSentCode] = useState(false)

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      await db.auth.sendMagicCode({ email })
      setSentCode(true)
    } catch (err: any) {
      setError(err.message || 'Failed to send code')
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      await db.auth.signInWithMagicCode({ email, code })
      
      // Check if user came from an event link
      const eventId = sessionStorage.getItem('eventId')
      const joinedViaCode = sessionStorage.getItem('joinedViaCode')
      
      if (eventId && joinedViaCode === 'true') {
        // User has valid event access - go to requests
        window.location.href = `/requests?event=${eventId}`
      } else {
        // No event access - let App.tsx handle role-based routing
        // Guests will be sent to /join, DJs/Admins to their dashboards
        window.location.href = '/'
      }
    } catch (err: any) {
      setError(err.message || 'Invalid code')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-300/40 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-300/40 rounded-full blur-3xl" />
      </div>

      {/* Language Switcher - Top Right */}
      <div className="absolute top-4 right-4 z-20">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-3xl mb-4 shadow-2xl">
            <Music className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold font-display text-gradient">
            {t('auth', 'title', language)}
          </h1>
          <p className="text-gray-700 mt-2 font-medium">{t('auth', 'subtitle', language)}</p>
        </div>

        {/* Auth Card */}
        <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-2xl font-display text-gray-800">
              {sentCode ? t('auth', 'enterCode', language) : t('auth', 'welcome', language)}
            </CardTitle>
            <CardDescription className="text-gray-600">
              {sentCode 
                ? t('auth', 'codeSentMessage', language)
                : t('auth', 'welcomeMessage', language)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sentCode ? (
              <form onSubmit={handleVerifyCode} className="space-y-4">
                <div className="p-4 rounded-lg bg-green-100/80 border border-green-200 text-center">
                  <Mail className="w-12 h-12 text-green-600 mx-auto mb-3" />
                  <p className="text-green-800 font-semibold mb-2">{t('auth', 'codeSent', language)} ✨</p>
                  <p className="text-green-700 text-sm">
                    {t('auth', 'checkInbox', language)} <span className="font-semibold">{email}</span>
                  </p>
                </div>

                {/* Code Input */}
                <div className="space-y-2">
                  <label htmlFor="code" className="text-sm font-medium text-gray-700">
                    {t('auth', 'verificationCode', language)}
                  </label>
                  <Input
                    id="code"
                    type="text"
                    placeholder={t('auth', 'enterCode', language)}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="text-center text-lg font-bold tracking-widest bg-white/60 border-white/60 text-gray-800 placeholder:text-gray-400"
                    maxLength={6}
                    required
                    autoFocus
                  />
                </div>

                {/* Error Message */}
                {error && (
                  <div className="p-3 rounded-lg bg-red-100/80 border border-red-200 text-red-700 text-sm">
                    {error}
                  </div>
                )}

                {/* Verify Button */}
                <Button 
                  type="submit" 
                  className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold h-11 shadow-lg hover:shadow-2xl hover:shadow-purple-500/50"
                  style={{ transition: 'background 0.3s ease, box-shadow 0.3s ease' }}
                  disabled={isLoading || code.length !== 6}
                >
                  {isLoading ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-pulse" />
                      {t('auth', 'verifying', language)}
                    </>
                  ) : (
                    <>
                      {t('auth', 'verifyButton', language)}
                    </>
                  )}
                </Button>

                <p className="text-xs text-center text-gray-600">
                  {t('auth', 'didntReceive', language)}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setSentCode(false)
                      setCode('')
              setError('')
            }}
                    className="text-purple-600 hover:underline font-semibold"
                  >
                    {t('auth', 'tryAgain', language)}
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleSendCode} className="space-y-4">
            {/* Email */}
                <div className="space-y-2">
                  <label htmlFor="email" className="text-sm font-medium text-gray-700">
                    {t('auth', 'email', language)}
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                id="email"
                type="email"
                placeholder={t('auth', 'emailPlaceholder', language)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 bg-white/60 border-white/60 text-gray-800 placeholder:text-gray-500"
                required
                      autoFocus
                    />
                  </div>
                </div>

            {/* Error Message */}
            {error && (
                  <div className="p-3 rounded-lg bg-red-100/80 border border-red-200 text-red-700 text-sm">
                    {error}
              </div>
            )}

            {/* Submit Button */}
                <Button 
                  type="submit" 
                  className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold h-11 shadow-lg hover:shadow-2xl hover:shadow-purple-500/50"
                  style={{ transition: 'background 0.3s ease, box-shadow 0.3s ease' }}
                  disabled={isLoading}
                >
              {isLoading ? (
                <>
                      <Sparkles className="w-4 h-4 animate-pulse" />
                      {t('auth', 'sending', language)}
                </>
              ) : (
                    <>
                      <Mail className="w-4 h-4" />
                      {t('auth', 'sendMagicCode', language)}
                    </>
              )}
            </Button>

                <p className="text-xs text-center text-gray-600">
                  🪄 {t('auth', 'noPassword', language)}
                </p>
          </form>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-6 space-y-2">
          <p className="text-sm text-gray-700 font-medium">
            By continuing, you agree to our party vibes and good music taste 🎵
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
    </div>
  )
}

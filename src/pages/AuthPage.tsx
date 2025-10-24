import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Music, Mail, Sparkles } from 'lucide-react'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ThemeToggle } from '@/components/ThemeToggle'
import Logo from '@/components/Logo'
import { useLanguage } from '@/contexts/LanguageContext'
import { t } from '@/lib/i18n'

export function AuthPage() {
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
      
      // Always redirect to home page after login
      // Let App.tsx handle role-based routing and onboarding
      window.location.href = '/'
    } catch (err: any) {
      setError(err.message || 'Invalid code')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden" style={{
      background: 'var(--gradient-primary)'
    }}>

      {/* Language Switcher and Theme Toggle - Top Right */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <Logo size="xl" />
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold font-display text-gradient">
            {t('auth', 'title', language)}
          </h1>
          <p className="theme-text-medium-contrast mt-2 font-medium">{t('auth', 'subtitle', language)}</p>
        </div>

        {/* Auth Card */}
        <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl">
          <CardHeader>
            <CardTitle className="text-xl sm:text-2xl font-display theme-text-high-contrast">
              {sentCode ? t('auth', 'enterCode', language) : t('auth', 'welcome', language)}
            </CardTitle>
            <CardDescription className="theme-text-medium-contrast">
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
                  <label htmlFor="code" className="text-sm font-medium theme-text-medium-contrast">
                    {t('auth', 'verificationCode', language)}
                  </label>
                  <Input
                    id="code"
                    type="text"
                    placeholder={t('auth', 'enterCode', language)}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="text-center text-lg font-bold tracking-widest theme-input"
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

                <p className="text-xs text-center theme-text-low-contrast">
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
                  <label htmlFor="email" className="text-sm font-medium theme-text-medium-contrast">
                    {t('auth', 'email', language)}
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 theme-text-low-contrast" />
                    <Input
                      id="email"
                      type="email"
                      placeholder={t('auth', 'emailPlaceholder', language)}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 theme-input"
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

                <p className="text-xs text-center theme-text-low-contrast">
                  🪄 {t('auth', 'noPassword', language)}
                </p>
          </form>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-6 space-y-2">
          <p className="text-sm theme-text-medium-contrast font-medium">
            By continuing, you agree to our party vibes and good music taste 🎵
          </p>
          <p className="text-xs theme-text-low-contrast">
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

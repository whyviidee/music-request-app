import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Music, Sparkles } from 'lucide-react'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useLanguage } from '@/contexts/LanguageContext'
import { t } from '@/lib/i18n'

// Fun emoji avatars
const EMOJI_AVATARS = [
  '😎', '🎸', '🎤', '🎧', '🎵', '🎶', '🎹', '🥁',
  '🎺', '🎷', '🎻', '🎼', '🔥', '⚡', '✨', '💫',
  '🌟', '⭐', '🎯', '🎨', '🎭', '🦄', '🐉', '🦋',
  '🌈', '☄️', '🚀', '👑', '💎', '🎪', '🎰', '🎲'
]

export function OnboardingPage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()
  const { language } = useLanguage()
  const [name, setName] = useState('')
  const [selectedEmoji, setSelectedEmoji] = useState(EMOJI_AVATARS[0])
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate that name has at least first and last name (at least 2 words)
    const nameParts = name.trim().split(/\s+/)
    if (!user || !name.trim() || nameParts.length < 2) {
      alert('Por favor insere o teu primeiro e último nome (ex: João Silva)')
      return
    }

    setIsSubmitting(true)
    try {
      await db.transact([
        (db.tx as any).users[user.id].update({
          display_name: name.trim(),
          avatar_emoji: selectedEmoji,
          updated_at: new Date().toISOString(),
        }),
      ])
      
      // Redirect to home page (let App.tsx handle role-based routing)
      navigate('/')
    } catch (error) {
      console.error('Failed to update profile:', error)
      alert(t('onboarding', 'saveError', language))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden" style={{
      background: 'var(--gradient-primary)'
    }}>
      {/* Theme and Language Controls - Top Right */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>

      <div className="flex items-center justify-center p-4 min-h-screen">
        <Card className="w-full max-w-md backdrop-blur-xl theme-card-enhanced shadow-2xl relative z-10">
          <CardHeader className="text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg text-4xl">
              {selectedEmoji}
            </div>
            <CardTitle className="text-3xl font-bold theme-text-high-contrast">
              {t('onboarding', 'welcome', language)}
            </CardTitle>
            <CardDescription className="theme-text-medium-contrast text-base">
              {t('onboarding', 'subtitle', language)}
            </CardDescription>
          </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name Input */}
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium theme-text-medium-contrast">
                {t('onboarding', 'whatsYourName', language)} *
              </label>
              <Input
                id="name"
                type="text"
                placeholder="Ex: João Silva, Maria Santos, Pedro Costa"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="theme-input"
                required
                maxLength={50}
              />
              <p className="text-xs theme-text-low-contrast">{name.length}/50 {t('requests', 'characters', language)}</p>
              <p className="text-xs theme-text-low-contrast italic">
                💡 Insere o teu primeiro e último nome para te distinguirmos melhor
              </p>
            </div>

            {/* Emoji Picker */}
            <div className="space-y-2">
              <label className="text-sm font-medium theme-text-medium-contrast">
                {t('onboarding', 'chooseAvatar', language)}
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="w-full p-4 rounded-xl theme-card-secondary border-2 border-transparent hover:border-purple-300 transition-colors flex items-center justify-center gap-3"
                >
                  <span className="text-4xl">{selectedEmoji}</span>
                  <span className="text-sm theme-text-medium-contrast">{t('onboarding', 'clickToChange', language)}</span>
                </button>
                
                {showEmojiPicker && (
                  <>
                    {/* Backdrop */}
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => setShowEmojiPicker(false)}
                    />
                    
                    {/* Emoji Grid */}
                    <div className="absolute top-full mt-2 left-0 right-0 p-4 rounded-xl theme-card-enhanced border theme-border shadow-2xl z-20 max-h-64 overflow-y-auto">
                      <p className="text-xs font-semibold theme-text-low-contrast uppercase mb-3">{t('onboarding', 'pickYourVibe', language)}</p>
                      <div className="grid grid-cols-8 gap-2">
                        {EMOJI_AVATARS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                              setSelectedEmoji(emoji)
                              setShowEmojiPicker(false)
                            }}
                            className={`p-2 rounded-lg text-2xl hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors ${
                              selectedEmoji === emoji ? 'bg-purple-100 dark:bg-purple-900/30 ring-2 ring-purple-500' : ''
                            }`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold h-12 shadow-lg"
              disabled={!name.trim() || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Sparkles className="w-5 h-5 animate-pulse" />
                  {t('onboarding', 'saving', language)}...
                </>
              ) : (
                <>
                  <Music className="w-5 h-5" />
                  {t('onboarding', 'letsGo', language)}!
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
      </div>
    </div>
  )
}


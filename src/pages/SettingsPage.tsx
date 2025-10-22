import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Save, User, Globe, Bell } from 'lucide-react'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { useLanguage } from '@/contexts/LanguageContext'
import { t } from '@/lib/i18n'

// Fun emoji avatars
const EMOJI_AVATARS = [
  '😎', '🎸', '🎤', '🎧', '🎵', '🎶', '🎹', '🥁',
  '🎺', '🎷', '🎻', '🎼', '🔥', '⚡', '✨', '💫',
  '🌟', '⭐', '🎯', '🎨', '🎭', '🦄', '🐉', '🦋',
  '🌈', '☄️', '🚀', '👑', '💎', '🎪', '🎰', '🎲'
]

export function SettingsPage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()
  const { language } = useLanguage()
  const [name, setName] = useState('')
  const [selectedEmoji, setSelectedEmoji] = useState(EMOJI_AVATARS[0])
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')

  // Query user data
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

  // Load existing data
  useEffect(() => {
    if (userRecord) {
      setName(userRecord.display_name || '')
      setSelectedEmoji(userRecord.avatar_emoji || EMOJI_AVATARS[0])
    }
  }, [userRecord])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !name.trim()) return

    setIsSubmitting(true)
    setSuccessMessage('')
    
    try {
      await db.transact([
        (db.tx as any).users[user.id].update({
          display_name: name.trim(),
          avatar_emoji: selectedEmoji,
          updated_at: new Date().toISOString(),
        }),
      ])
      
      setSuccessMessage('✅ Profile updated successfully!')
      setTimeout(() => setSuccessMessage(''), 3000)
    } catch (error) {
      console.error('Failed to update profile:', error)
      alert('Failed to save your profile. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 relative">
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
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-gray-700 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">Back</span>
            </button>
            <h1 className="text-lg font-bold text-gray-800">Settings</h1>
            <div className="w-16" /> {/* Spacer for centering */}
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-2xl mx-auto px-4 py-8">
          <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl overflow-visible">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-purple-600" />
                Profile Settings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Current Avatar Display */}
                <div className="flex justify-center">
                  <div className="w-24 h-24 bg-gradient-to-br from-purple-500 to-blue-500 rounded-3xl flex items-center justify-center shadow-lg text-5xl">
                    {selectedEmoji}
                  </div>
                </div>

                {/* Name Input */}
                <div className="space-y-2">
                  <label htmlFor="name" className="text-sm font-medium text-gray-700">
                    Display Name *
                  </label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-white/60 border-white/60 text-gray-800 placeholder:text-gray-500"
                    required
                    maxLength={30}
                  />
                  <p className="text-xs text-gray-600">{name.length}/30 characters</p>
                </div>

                {/* Emoji Picker */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Avatar Emoji
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      className="w-full p-4 rounded-xl bg-white/60 border-2 border-white/60 hover:border-purple-300 transition-colors flex items-center justify-center gap-3"
                    >
                      <span className="text-4xl">{selectedEmoji}</span>
                      <span className="text-sm text-gray-600">Click to change</span>
                    </button>
                    
                    {showEmojiPicker && (
                      <>
                        {/* Backdrop */}
                        <div 
                          className="fixed inset-0 z-10" 
                          onClick={() => setShowEmojiPicker(false)}
                        />
                        
                        {/* Emoji Grid */}
                        <div className="absolute top-full mt-2 left-0 right-0 p-4 rounded-xl bg-white border border-gray-200 shadow-2xl z-20 max-h-64 overflow-y-auto">
                          <p className="text-xs font-semibold text-gray-500 uppercase mb-3">Pick your vibe</p>
                          <div className="grid grid-cols-8 gap-2">
                            {EMOJI_AVATARS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => {
                                  setSelectedEmoji(emoji)
                                  setShowEmojiPicker(false)
                                }}
                                className={`p-2 rounded-lg text-2xl hover:bg-purple-50 transition-colors ${
                                  selectedEmoji === emoji ? 'bg-purple-100 ring-2 ring-purple-500' : ''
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

                {/* Success Message */}
                {successMessage && (
                  <div className="p-3 rounded-lg bg-green-100/80 border border-green-200 text-green-800 text-sm text-center">
                    {successMessage}
                  </div>
                )}

                {/* Submit Button */}
                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold h-12 shadow-lg"
                  disabled={!name.trim() || isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Save className="w-5 h-5 animate-pulse" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-5 h-5" />
                      Save Changes
                    </>
                  )}
                </Button>
              </form>

              {/* Language Selector */}
              <div className="mt-8 pt-6 border-t border-white/40">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  {t('settings', 'language', language)}
                </h3>
                <div className="flex justify-center overflow-visible">
                  <LanguageSwitcher />
                </div>
              </div>

              {/* Account Info */}
              <div className="mt-6 pt-6 border-t border-white/40">
                <h3 className="text-sm font-semibold text-gray-700 mb-2">{t('settings', 'accountInformation', language)}</h3>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">{t('auth', 'email', language)}:</span> {user?.email}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings Card */}
          <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-purple-600" />
                Notification Settings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  Manage your notification preferences to stay updated on your requests and events.
                </p>
                <Button
                  onClick={() => navigate('/settings/notifications')}
                  variant="outline"
                  className="w-full justify-start"
                >
                  <Bell className="w-4 h-4 mr-2" />
                  Configure Notifications
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}


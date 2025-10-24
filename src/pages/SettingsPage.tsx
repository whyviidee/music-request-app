import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Save, User, Globe, Bell } from 'lucide-react'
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

export function SettingsPage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()
  const { language } = useLanguage()
  const [name, setName] = useState('')
  const [selectedEmoji, setSelectedEmoji] = useState(EMOJI_AVATARS[0])
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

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

  const handleDeleteProfile = async () => {
    if (!user) return

    setIsDeleting(true)
    try {
      // Delete user from database
      await db.transact([
        (db.tx as any).users[user.id].delete(),
      ])

      // Sign out the user
      await db.auth.signOut()
      
      // Navigate to auth page
      navigate('/auth')
    } catch (error) {
      console.error('Failed to delete profile:', error)
      alert('Failed to delete your profile. Please try again.')
    } finally {
      setIsDeleting(false)
      setShowDeleteModal(false)
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ background: 'var(--gradient-primary)' }}>
      <div className="relative z-10">
        {/* Header */}
        <header className="backdrop-blur-xl theme-card-secondary border-b shadow-lg sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 theme-text-medium-contrast hover:theme-text-high-contrast transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">{t('settings', 'back', language)}</span>
            </button>
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold theme-text-high-contrast">{t('settings', 'title', language)}</h1>
            <div className="flex items-center gap-1 sm:gap-2">
              <ThemeToggle />
              <LanguageSwitcher />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-2xl mx-auto px-4 py-8 space-y-8">
          <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl overflow-visible">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 theme-text-high-contrast">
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
                  <label htmlFor="name" className="text-sm font-medium theme-text-medium-contrast">
                    Display Name *
                  </label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="theme-card-secondary theme-text-high-contrast placeholder:theme-text-low-contrast"
                    required
                    maxLength={30}
                  />
                  <p className="text-xs theme-text-low-contrast">{name.length}/30 characters</p>
                </div>

                {/* Emoji Picker */}
                <div className="space-y-2">
                  <label className="text-sm font-medium theme-text-medium-contrast">
                    Avatar Emoji
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      className="w-full p-4 rounded-xl theme-card-secondary border-2 border-white/60 hover:border-purple-300 transition-colors flex items-center justify-center gap-3"
                    >
                      <span className="text-4xl">{selectedEmoji}</span>
                      <span className="text-sm theme-text-medium-contrast">Click to change</span>
                    </button>
                    
                    {showEmojiPicker && (
                      <>
                        {/* Backdrop */}
                        <div 
                          className="fixed inset-0 z-50" 
                          onClick={() => setShowEmojiPicker(false)}
                        />
                        
                        {/* Emoji Grid */}
                        <div className="absolute top-full mt-2 left-0 right-0 p-4 rounded-xl theme-card-enhanced border border-gray-200 shadow-2xl z-60 max-h-64 overflow-y-auto">
                          <p className="text-xs font-semibold theme-text-low-contrast uppercase mb-3">Pick your vibe</p>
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
                  <div className="p-3 rounded-lg bg-green-100/80 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-200 text-sm text-center">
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
                <h3 className="text-sm font-semibold theme-text-medium-contrast mb-3 flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  {t('settings', 'language', language)}
                </h3>
                <div className="flex justify-center overflow-visible">
                  <LanguageSwitcher />
                </div>
              </div>

              {/* Account Info */}
              <div className="mt-6 pt-6 border-t border-white/40">
                <h3 className="text-sm font-semibold theme-text-medium-contrast mb-2">{t('settings', 'accountInformation', language)}</h3>
                <p className="text-sm theme-text-low-contrast">
                  <span className="font-medium">{t('auth', 'email', language)}:</span> {user?.email}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings Card */}
          <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 theme-text-high-contrast">
                <Bell className="w-5 h-5 text-purple-600" />
                Notification Settings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm theme-text-medium-contrast">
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

          {/* Danger Zone */}
          <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl border-red-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <User className="w-5 h-5" />
                {t('settings', 'dangerZone', language)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm theme-text-medium-contrast">
                  {t('settings', 'deleteProfileWarning', language)}
                </p>
                <Button
                  onClick={() => setShowDeleteModal(true)}
                  variant="outline"
                  className="w-full justify-start border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400"
                >
                  <User className="w-4 h-4 mr-2" />
                  {t('settings', 'deleteProfile', language)}
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>

      {/* Delete Profile Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                {t('settings', 'deleteProfileTitle', language)}
              </h3>
              
              <div className="space-y-4">
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                  <p className="text-sm text-red-800 dark:text-red-200 font-medium mb-2">
                    ⚠️ This action cannot be undone!
                  </p>
                  <p className="text-sm text-red-700 dark:text-red-300">
                    Deleting your profile will permanently remove:
                  </p>
                  <ul className="text-sm text-red-700 dark:text-red-300 mt-2 list-disc list-inside space-y-1">
                    <li>Your account and profile information</li>
                    <li>All your song requests</li>
                    <li>All your votes</li>
                    <li>Your event participation history</li>
                  </ul>
                </div>

                <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    <span className="font-medium">Email:</span> {user?.email}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    <span className="font-medium">Display Name:</span> {name || 'Not set'}
                  </p>
                </div>

                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {t('settings', 'deleteProfileConfirm', language)}
                </p>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={handleDeleteProfile}
                  disabled={isDeleting}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isDeleting ? t('settings', 'deleting', language) : t('settings', 'yesDeleteProfile', language)}
                </button>
                <button
                  onClick={() => setShowDeleteModal(false)}
                  disabled={isDeleting}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-md transition-colors"
                >
                  {t('settings', 'cancel', language)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


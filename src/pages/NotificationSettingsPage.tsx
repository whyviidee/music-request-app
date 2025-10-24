import { useState, useEffect } from 'react'
import { Bell, Settings, ArrowLeft, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { 
  requestNotificationPermission, 
  updateNotificationPreferences,
  getUserNotificationPreferences,
  type NotificationPreferences 
} from '@/services/notificationService'
import { ThemeToggle } from '@/components/ThemeToggle'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'

export function NotificationSettingsPage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission>('default')

  useEffect(() => {
    if (user?.id) {
      loadPreferences()
    }
  }, [user?.id])

  useEffect(() => {
    if ('Notification' in window) {
      setBrowserPermission(Notification.permission)
    }
  }, [])

  const loadPreferences = async () => {
    if (!user?.id) return

    try {
      const prefs = await getUserNotificationPreferences(user.id)
      setPreferences(prefs)
    } catch (error) {
      console.error('Failed to load notification preferences:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    if (!user?.id || !preferences) return

    setIsSaving(true)
    try {
      await updateNotificationPreferences(user.id, preferences)
      // Show success feedback
      const button = document.querySelector('[data-save-button]') as HTMLButtonElement
      if (button) {
        const originalText = button.textContent
        button.textContent = 'Saved!'
        button.classList.add('bg-green-500')
        setTimeout(() => {
          button.textContent = originalText
          button.classList.remove('bg-green-500')
        }, 2000)
      }
    } catch (error) {
      console.error('Failed to save preferences:', error)
      alert('Failed to save preferences. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const requestPermission = async () => {
    const granted = await requestNotificationPermission()
    if (granted) {
      setBrowserPermission('granted')
      if (preferences) {
        setPreferences({ ...preferences, browser_notifications: true })
      }
    } else {
      setBrowserPermission('denied')
    }
  }

  const updatePreference = (key: keyof NotificationPreferences, value: boolean) => {
    if (preferences) {
      setPreferences({ ...preferences, [key]: value })
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-700 font-medium">Loading notification settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 relative overflow-hidden">
      {/* Header */}
      <header className="backdrop-blur-xl theme-card-secondary border-b shadow-lg sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/settings')}
              className="p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5 theme-text-medium-contrast" />
            </button>
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg">
              <Bell className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl md:text-2xl font-bold theme-text-high-contrast">Notification Settings</h1>
              <p className="text-xs sm:text-sm theme-text-medium-contrast">Manage your notification preferences</p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-4xl mx-auto px-4 pb-8">
        <div className="space-y-6">
          {/* Browser Notifications */}
          <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-purple-600" />
                Browser Notifications
              </CardTitle>
              <CardDescription>
                Control whether you receive browser notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-800">Enable Browser Notifications</p>
                  <p className="text-sm text-gray-600">
                    Show notifications in your browser when events happen
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {browserPermission === 'denied' && (
                    <span className="text-xs text-red-600 bg-red-100 px-2 py-1 rounded">
                      Blocked by browser
                    </span>
                  )}
                  {browserPermission === 'default' && (
                    <Button
                      onClick={requestPermission}
                      size="sm"
                      variant="outline"
                    >
                      Enable
                    </Button>
                  )}
                  {browserPermission === 'granted' && (
                    <button
                      onClick={() => updatePreference('browser_notifications', !preferences?.browser_notifications)}
                      className={`w-12 h-6 rounded-full transition-colors ${
                        preferences?.browser_notifications ? 'bg-purple-500' : 'bg-gray-300'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                          preferences?.browser_notifications ? 'translate-x-6' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notification Types */}
          <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-purple-600" />
                Notification Types
              </CardTitle>
              <CardDescription>
                Choose which types of notifications you want to receive
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                {
                  key: 'request_notifications' as keyof NotificationPreferences,
                  title: 'Request Status Updates',
                  description: 'When your song requests are accepted or rejected',
                  icon: '🎵',
                },
                {
                  key: 'vote_notifications' as keyof NotificationPreferences,
                  title: 'Vote Notifications',
                  description: 'When someone votes for your requests',
                  icon: '👍',
                },
                {
                  key: 'event_notifications' as keyof NotificationPreferences,
                  title: 'Event Updates',
                  description: 'Important updates about events you\'re attending',
                  icon: '🎉',
                },
              ].map(({ key, title, description, icon }) => (
                <div key={key} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{icon}</span>
                    <div>
                      <p className="font-medium text-gray-800">{title}</p>
                      <p className="text-sm text-gray-600">{description}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => updatePreference(key, !preferences?.[key])}
                    className={`w-12 h-6 rounded-full transition-colors ${
                      preferences?.[key] ? 'bg-purple-500' : 'bg-gray-300'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        preferences?.[key] ? 'translate-x-6' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-center">
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold px-8 py-3"
              data-save-button
            >
              {isSaving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  Save Preferences
                </>
              )}
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}

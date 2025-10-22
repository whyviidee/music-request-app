import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Music, Sparkles } from 'lucide-react'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'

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
  const [name, setName] = useState('')
  const [selectedEmoji, setSelectedEmoji] = useState(EMOJI_AVATARS[0])
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !name.trim() || name.trim().length < 2) {
      alert('Please enter a name with at least 2 characters.')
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
      alert('Failed to save your profile. Please try again.')
    } finally {
      setIsSubmitting(false)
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

      <Card className="w-full max-w-md backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl relative z-10">
        <CardHeader className="text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg text-4xl">
            {selectedEmoji}
          </div>
          <CardTitle className="text-3xl font-bold text-gray-800">Welcome! 🎉</CardTitle>
          <CardDescription className="text-gray-600 text-base">
            Let's personalize your profile
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name Input */}
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium text-gray-700">
                What's your name? *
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
                Choose your avatar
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

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold h-12 shadow-lg"
              disabled={!name.trim() || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Sparkles className="w-5 h-5 animate-pulse" />
                  Saving...
                </>
              ) : (
                <>
                  <Music className="w-5 h-5" />
                  Let's Go!
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}


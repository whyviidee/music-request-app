import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Music, LogOut, QrCode } from 'lucide-react'
import { normalizeEventCode, isValidEventCode } from '@/lib/eventCodeGenerator'
import { QRCodeScanner } from '@/components/QRCodeScanner'

export function JoinEventPage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [showQRScanner, setShowQRScanner] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    const normalizedCode = normalizeEventCode(code)
    
    if (!isValidEventCode(normalizedCode)) {
      setError('Invalid code format. Please enter a 6-character code.')
      return
    }

    // Clear any old event data before joining new event
    sessionStorage.clear()
    
    // Redirect to the event landing page
    // It will handle the validation and show error if event doesn't exist
    navigate(`/e/${normalizedCode}`)
  }

  const handleLogout = async () => {
    sessionStorage.clear()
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
    
    navigate(`/e/${eventCode.toUpperCase()}`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-300/40 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-300/40 rounded-full blur-3xl" />
      </div>

      {/* Logout button for logged-in users */}
      {user && (
        <div className="absolute top-4 right-4 z-20">
          <button
            onClick={handleLogout}
            className="p-2 backdrop-blur-xl bg-white/40 hover:bg-white/60 rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5 text-gray-700" />
          </button>
        </div>
      )}

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-3xl mb-4 shadow-2xl">
            <Music className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold font-display text-gradient">
            Music Request App
          </h1>
          <p className="text-gray-700 mt-2 font-medium">
            {user ? 'Which party are you attending?' : 'Join a party'}
          </p>
        </div>

        {/* Join Card */}
        <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-2xl font-display text-gray-800 text-center">
              Enter Party Code
            </CardTitle>
            <CardDescription className="text-gray-600 text-center">
              {user 
                ? 'You must have an event code to continue'
                : 'Got a code from the DJ? Enter it below'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Input
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="text-center text-3xl font-bold tracking-widest bg-white/60 border-white/60 text-gray-800 placeholder:text-gray-400"
                  maxLength={6}
                  required
                  autoFocus
                />
                <p className="text-xs text-center text-gray-600">
                  Example: REM90K
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-100/80 border border-red-200 text-red-700 text-sm text-center">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={code.length !== 6}
                className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold h-12"
                style={{ transition: 'background 0.3s ease' }}
              >
                Join Party →
              </Button>

              <div className="text-center pt-4">
                <p className="text-sm text-gray-600 mb-3">or</p>
                <Button
                  type="button"
                  onClick={() => setShowQRScanner(true)}
                  variant="outline"
                  className="w-full bg-white/60"
                >
                  <QrCode className="w-4 h-4 mr-2" />
                  Scan QR Code
                </Button>
              </div>

              {/* Info Box - Security Notice */}
              <div className="p-3 rounded-lg bg-blue-100/80 border border-blue-200">
                <p className="text-xs text-blue-800 text-center">
                  🔒 Only guests with the event code can request songs
                </p>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-6 space-y-2">
          <p className="text-sm text-gray-700 font-medium">
            Request your favorite tracks at the party! 🎵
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


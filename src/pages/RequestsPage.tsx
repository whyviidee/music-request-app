// Página principal onde os utilizadores fazem pedidos de música
import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { db } from '@/lib/instant'
// Componentes de UI
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
// Ícones
import { Music, User, LogOut, Send, Clock, CheckCircle2, XCircle, Trash2, Flame, Users, Settings, Home, Mail, Share2, Copy } from 'lucide-react'
// Componentes de skeleton para loading
import { SkeletonRequestCard } from '@/components/ui/skeleton'
// Componentes personalizados
import { NotificationCenter } from '@/components/NotificationCenter'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ThemeToggle } from '@/components/ThemeToggle'
import Logo from '@/components/Logo'
// Tipos e serviços
import type { Request, Event } from '@/types'
import { id } from '@instantdb/react'
import { fetchSongMetadata } from '@/services/metadataService'
import { toggleVote, useHasVoted } from '@/services/votingService'
import { isIntelligentDuplicate } from '@/services/songMatchingService'
// Contextos e utilitários
import { useLanguage } from '@/contexts/LanguageContext'
import { t } from '@/lib/i18n'
import { getUserDisplayName } from '@/lib/userUtils'

// Componente principal da página de pedidos de música
export function RequestsPage() {
  // Hooks para navegação e autenticação
  const navigate = useNavigate()
  const { user } = db.useAuth()
  const [searchParams] = useSearchParams()
  const { language } = useLanguage()
  
  // Estados para o formulário de pedido de música
  const [eventId, setEventId] = useState<string | null>(null)
  const [eventName, setEventName] = useState<string>('Event')
  const [eventCode, setEventCode] = useState<string>('')
  const [songTitle, setSongTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [note, setNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false)
  const [duplicateCheckResult, setDuplicateCheckResult] = useState<{
    isDuplicate: boolean;
    confidence: number;
    matchedSong?: any;
    reasoning: string;
  } | null>(null)
  
  // Estados para controlar as abas (meus pedidos vs comunidade)
  const [activeTab, setActiveTab] = useState<'my-requests' | 'community'>('my-requests')
  const [isValidatingAccess, setIsValidatingAccess] = useState(false)
  
  // Estados para o sistema de login rápido inline
  const [showQuickLogin, setShowQuickLogin] = useState(false)
  const [loginEmail, setLoginEmail] = useState('')
  const [loginCode, setLoginCode] = useState('')
  const [sentLoginCode, setSentLoginCode] = useState(false)
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [loginError, setLoginError] = useState('')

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
  
  // Função para submeter pedido de música (usando useCallback para evitar problemas de dependências)
  const submitRequest = useCallback(async (title: string, artistName: string, noteText: string) => {
    // Verificar se temos utilizador e evento
    if (!user || !eventId) return { success: false, error: 'Missing user or event' }
    
    setIsSubmitting(true)
    try {
      const now = new Date().toISOString()
      const requestId = id()
      
      // Criar pedido na base de dados InstantDB
      await db.transact([
        (db.tx as any).requests[requestId].update({
          user_id: user.id,                    // ID do utilizador
          event_id: eventId,                   // ID do evento
          input_title: title,                  // Título original inserido
          input_artist: artistName,            // Artista original inserido
          note: noteText || null,              // Nota opcional
          title: title,                        // Título final
          artist: artistName,                  // Artista final
          status: 'pending',                   // Status inicial
          metadata_status: 'none',             // Status dos metadados
          bpm_source: 'unknown',               // Fonte do BPM
          bpm_confidence: 'low',               // Confiança do BPM
          bpm_flags: [],                       // Flags do BPM
          external_ids: {},                    // IDs externos
          vote_count: 1,                       // Contador de votos (inicia com 1)
          created_at: now,                     // Data de criação
          updated_at: now,                     // Data de atualização
        }),
      ])

      // Limpar formulário após submissão bem-sucedida
      setSongTitle('')
      setArtist('')
      setNote('')
      setIsSubmitting(false)

      // Buscar metadados em background (não bloqueia o utilizador)
      fetchSongMetadata(title, artistName, { requestId }).then(result => {
        if (result.success) {
          console.log('✅ Metadados obtidos com sucesso')
        } else {
          console.warn('⚠️ Metadados não encontrados:', result.error)
        }
      }).catch(err => {
        console.error('❌ Erro ao obter metadados:', err)
      })
      
      return { success: true }
    } catch (error) {
      console.error('Falha ao submeter pedido:', error)
      setIsSubmitting(false)
      return { success: false, error }
    }
  }, [user, eventId])
  
  // 🎵 AUTO-SUBMIT: Check for pending request after login
  useEffect(() => {
    if (user && eventId && !isSubmitting) {
      const pendingRequestData = sessionStorage.getItem('pendingRequest')
      if (pendingRequestData) {
        try {
          const pending = JSON.parse(pendingRequestData)
          
          // Verify it's for the same event
          if (pending.eventId === eventId) {
            // Submit automatically
            submitRequest(pending.songTitle, pending.artist, pending.note).then(result => {
              if (result.success) {
                sessionStorage.removeItem('pendingRequest')
                alert('✅ Your song request has been submitted!')
              } else {
                console.error('Failed to submit pending request')
              }
            })
          } else {
            // Different event, clear old pending request
            sessionStorage.removeItem('pendingRequest')
          }
        } catch (error) {
          console.error('Error processing pending request:', error)
          sessionStorage.removeItem('pendingRequest')
        }
      }
    }
  }, [user, eventId, isSubmitting, submitRequest])

  // 🔒 Event Access Logic - Now accepts CODE from URL
  useEffect(() => {
    const codeFromUrl = searchParams.get('code') // 🆕 Accept code directly
    const eventFromUrl = searchParams.get('event')
    const eventFromStorage = sessionStorage.getItem('eventId')
    const joinedViaCode = sessionStorage.getItem('joinedViaCode')
    
    // 🆕 If code in URL, we'll load event by code (handled by separate query below)
    if (codeFromUrl) {
      sessionStorage.setItem('eventCode', codeFromUrl.toUpperCase())
      sessionStorage.setItem('joinedViaCode', 'true')
      setIsValidatingAccess(false)
      // eventId will be set by the event query below
      return
    }
    
    const foundEventId = eventFromUrl || eventFromStorage
    
    // DJs and Admins can access any event without code
    if (isDJOrAdmin && foundEventId) {
      setEventId(foundEventId)
      if (eventFromUrl) {
        sessionStorage.setItem('eventId', eventFromUrl)
      }
      setIsValidatingAccess(false)
      return
    }
    
    // GUESTS: Must have event AND must have joined via code
    if (!foundEventId || joinedViaCode !== 'true') {
      // No valid event access
      sessionStorage.clear()
      navigate('/join')
      return
    }
    
    setEventId(foundEventId)
    
    if (eventFromUrl) {
      sessionStorage.setItem('eventId', eventFromUrl)
    }
    
    setIsValidatingAccess(false)
  }, [searchParams, navigate, isDJOrAdmin])
  
  // 🆕 Query event by CODE if code is in URL
  const codeFromUrl = searchParams.get('code')
  const { data: eventByCodeData } = db.useQuery(
    codeFromUrl
      ? ({
          events: {
            $: {
              where: {
                access_code: codeFromUrl.toUpperCase(),
                is_active: true,
              },
            },
          },
        } as any)
      : null
  )
  
  // Set eventId from code query
  useEffect(() => {
    if (eventByCodeData) {
      const events = (eventByCodeData as any)?.events || []
      if (events.length > 0) {
        // Sort by starts_at descending and take the most recent
        const sortedEvents = events.sort((a: any, b: any) => 
          new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()
        )
        const event = sortedEvents[0]
        setEventId(event.id)
        sessionStorage.setItem('eventId', event.id)
      }
    }
  }, [eventByCodeData])

  // Query event details
  const { data: eventData } = db.useQuery(
    eventId
      ? ({
    events: {
            $: {
              where: {
                id: eventId,
              },
            },
          },
        } as any)
      : null
  )

  useEffect(() => {
    if ((eventData as any)?.events?.length > 0) {
      const event = (eventData as any).events[0]
      setEventName(event.name)
      setEventCode(event.access_code)
    }
  }, [eventData])

  // Query user's requests from InstantDB (only for THIS active event)
  const { data, isLoading: isLoadingRequests } = db.useQuery(
    user?.id && eventId
      ? ({
          requests: {
            $: {
              where: {
                user_id: user.id,
                event_id: eventId,
              },
            },
          },
          events: {
            $: {
              where: {
                id: eventId,
                is_active: true,
                is_visible: { $ne: false }, // Show if undefined/null (default visible) or true
              },
            },
          },
        } as any)
      : null
  )

  // Query ALL pending requests for this event (community view) - only if event is active and visible
  const { data: communityData, isLoading: isLoadingCommunity } = db.useQuery(
    eventId
      ? ({
          requests: {
            $: {
              where: {
                event_id: eventId,
                status: 'pending',
              },
            },
          },
          events: {
            $: {
              where: {
                id: eventId,
                is_active: true,
                is_visible: { $ne: false }, // Show if undefined/null (default visible) or true
              },
            },
          },
        } as any)
      : null
  )

  const requests = ((data as any)?.requests || []) as Request[]
  const communityRequests = ((communityData as any)?.requests || []) as (Request & { user?: any })[]
  
  // Check if the current event is active and visible
  const dataEvents = (data as any)?.events || []
  const communityEvents = (communityData as any)?.events || []
  const currentEvent = (dataEvents[0] || communityEvents[0]) as Event | null
  const isEventActiveAndVisible = currentEvent ? (currentEvent.is_active === true && currentEvent.is_visible !== false) : false
  
  // Only show requests if the event is active and visible
  const filteredRequests = isEventActiveAndVisible ? requests : []
  const filteredCommunityRequests = isEventActiveAndVisible ? communityRequests : []
  
  const pendingCount = filteredRequests.filter(r => r.status === 'pending').length
  
  // Accept AI correction and update form fields
  const acceptAICorrection = useCallback(() => {
    if (duplicateCheckResult?.matchedSong) {
      setSongTitle(duplicateCheckResult.matchedSong.title);
      setArtist(duplicateCheckResult.matchedSong.artist);
      setDuplicateCheckResult(null); // Clear the duplicate warning
    }
  }, [duplicateCheckResult]);

  // Check for intelligent duplicates using AI
  const checkIntelligentDuplicate = useCallback(async () => {
    if (!songTitle.trim() || !artist.trim() || filteredRequests.length === 0) {
      setDuplicateCheckResult(null);
      return;
    }

    setIsCheckingDuplicate(true);
    
    try {
      const result = await isIntelligentDuplicate(
        songTitle,
        artist,
        note,
        filteredRequests.map(r => ({
          title: r.title,
          artist: r.artist,
          status: r.status
        }))
      );
      
      setDuplicateCheckResult(result);
    } catch (error) {
      console.error('Error checking intelligent duplicate:', error);
      setDuplicateCheckResult(null);
    } finally {
      setIsCheckingDuplicate(false);
    }
  }, [songTitle, artist, note, filteredRequests]);

  // Debounced intelligent duplicate check
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      checkIntelligentDuplicate();
    }, 1000); // Wait 1 second after user stops typing

    return () => clearTimeout(timeoutId);
  }, [checkIntelligentDuplicate]);

  // Check for duplicate requests
  const isDuplicateRequest = (title: string, artist: string) => {
    const normalizedTitle = title.toLowerCase().trim()
    const normalizedArtist = artist.toLowerCase().trim()
    
    return filteredRequests.some(request => 
      request.title.toLowerCase().trim() === normalizedTitle &&
      request.artist.toLowerCase().trim() === normalizedArtist &&
      request.status === 'pending'
    )
  }
  
  const canSubmit = pendingCount < 3 && songTitle.trim() && artist.trim() && 
    !(duplicateCheckResult?.isDuplicate && duplicateCheckResult.confidence > 0.7) &&
    !isCheckingDuplicate

  // Debug logging removed for production

  // 🆕 Quick Login Functions
  const handleSendLoginCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    setIsLoggingIn(true)

    try {
      await db.auth.sendMagicCode({ email: loginEmail })
      setSentLoginCode(true)
    } catch (err: any) {
      setLoginError(err.message || 'Failed to send code')
    } finally {
      setIsLoggingIn(false)
    }
  }

  const handleVerifyLoginCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    setIsLoggingIn(true)

    try {
      await db.auth.signInWithMagicCode({ email: loginEmail, code: loginCode })
      
      // Close quick login
      setShowQuickLogin(false)
      setSentLoginCode(false)
      setLoginEmail('')
      setLoginCode('')
      
      // The useEffect will automatically detect the user and submit the pending request
    } catch (err: any) {
      setLoginError(err.message || 'Invalid code')
    } finally {
      setIsLoggingIn(false)
    }
  }


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // 🆕 If no user, save data and show quick login
    if (!user) {
      // Save pending request data to sessionStorage
      sessionStorage.setItem('pendingRequest', JSON.stringify({
        songTitle,
        artist,
        note,
        eventId,
      }))
      setShowQuickLogin(true)
      return
    }
    
    if (!canSubmit) return

    // User is logged in, submit directly
    const result = await submitRequest(songTitle, artist, note)
    if (!result.success) {
      alert('Failed to submit request. Please try again.')
    }
  }

  const handleLogout = async () => {
    await db.auth.signOut()
    navigate('/auth')
  }

  const handleShareEvent = async () => {
    const shareData = {
      title: `${eventName} - Music Request App`,
      text: `Join the party! Use code: ${eventCode}`,
      url: window.location.origin + `/join?code=${eventCode}`
    }

    try {
      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData)
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`)
        alert('Event code copied to clipboard!')
      }
    } catch (error) {
      console.error('Error sharing:', error)
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`)
        alert('Event code copied to clipboard!')
      } catch (clipboardError) {
        console.error('Clipboard error:', clipboardError)
      }
    }
  }

  const copyEventCode = async () => {
    try {
      await navigator.clipboard.writeText(eventCode)
      alert('Event code copied to clipboard!')
    } catch (error) {
      console.error('Error copying code:', error)
    }
  }

  const handleDeleteRequest = async (requestId: string) => {
    if (!confirm('Are you sure you want to delete this request?')) {
      return
    }

    try {
      await db.transact([
        (db.tx as any).requests[requestId].delete(),
      ])
    } catch (error) {
      console.error('Failed to delete request:', error)
      alert('Failed to delete request. Please try again.')
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-700 text-sm font-medium">
            <Clock className="w-3.5 h-3.5" />
            Pending
          </div>
        )
      case 'accepted':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-500/20 text-green-700 text-sm font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Accepted
          </div>
        )
      case 'rejected':
    return (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 text-red-700 text-sm font-medium">
            <XCircle className="w-3.5 h-3.5" />
            Rejected
      </div>
    )
      default:
        return null
    }
  }

  const getStatusMessage = (status: string) => {
    switch (status) {
      case 'pending':
        return '⏳ Waiting for DJ response...'
      case 'accepted':
        return '🎉 DJ will try to play it!'
      case 'rejected':
        return '😅 Try another track'
      default:
        return ''
    }
  }

  const getTimeAgo = (date: Date) => {
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
    if (seconds < 60) return 'Just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes} min ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`
    return date.toLocaleDateString()
  }

  // Show minimal loading screen while validating access
  if (isValidatingAccess || !eventId) {
    return (
      <div className="min-h-screen relative overflow-hidden flex items-center justify-center" style={{
        background: 'var(--gradient-primary)'
      }}>
        <div className="text-center space-y-4 flex flex-col items-center">
          <div className="flex justify-center">
            <Logo size="lg" />
          </div>
          <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
          <p className="theme-text-medium-contrast font-medium">Loading event...</p>
        </div>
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
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold theme-text-high-contrast">{eventName}</h1>
                <p className="text-xs sm:text-sm theme-text-medium-contrast">Request your favorite tracks</p>
                {eventCode && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs theme-text-low-contrast">Code:</span>
                    <button
                      onClick={copyEventCode}
                      className="text-xs font-mono bg-white/20 px-2 py-1 rounded theme-text-high-contrast hover:bg-white/30 transition-colors flex items-center gap-1"
                      title="Click to copy"
                    >
                      {eventCode}
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      onClick={handleShareEvent}
                      className="p-1 hover:bg-white/30 rounded transition-colors flex items-center justify-center"
                      title="Share Event"
                    >
                      <Share2 className="w-3 h-3 theme-text-medium-contrast" />
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <ThemeToggle />
              <LanguageSwitcher />
              {user && (
                <>
                  <NotificationCenter userId={user.id} />
                  {!isDJOrAdmin && (
                    <button
                      onClick={() => navigate('/home')}
                      className="p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                      title="Back to Home"
                    >
                      <Home className="w-5 h-5 theme-text-medium-contrast" />
                    </button>
                  )}
                  <button
                    onClick={() => navigate('/settings')}
                    className="p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Settings"
                  >
                    <Settings className="w-5 h-5 theme-text-medium-contrast" />
                  </button>
                  <button
                    onClick={handleLogout}
                    className="p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Logout"
                  >
                    <LogOut className="w-5 h-5 theme-text-medium-contrast" />
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
          {/* 🆕 Quick Login Banner (shown when not logged in) */}
          {!user && (
            <Card className="backdrop-blur-xl bg-gradient-to-r from-purple-500/40 to-blue-500/40 border-purple-300 shadow-2xl">
              <CardContent className="pt-6 pb-6">
                {!showQuickLogin ? (
                  <div className="text-center">
                    <h3 className="text-lg sm:text-xl font-bold text-white mb-2">
                      🎵 Welcome to {eventName}!
                    </h3>
                    <p className="text-white/90 mb-4">
                      Request your favorite songs! Quick login below to get started.
                    </p>
                    <Button
                      onClick={() => setShowQuickLogin(true)}
                      className="bg-white text-purple-600 hover:bg-gray-100 font-semibold"
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Quick Login (30 seconds)
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {!sentLoginCode ? (
                      <form onSubmit={handleSendLoginCode} className="space-y-3">
                        <div className="text-center mb-3">
                          <h3 className="text-lg font-bold text-white mb-1">
                            ⚡ Super Quick Login
                          </h3>
                          <p className="text-white/90 text-sm">
                            Enter your email, we'll send you a magic code!
                          </p>
                        </div>
                        
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                          <Input
                            type="email"
                            placeholder="your@email.com"
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            className="pl-10 bg-white/90 border-white text-gray-800 h-12 text-base"
                            required
                            autoFocus
                          />
                        </div>
                        
                        {loginError && (
                          <div className="p-2 rounded-lg bg-red-100 border border-red-200 text-red-700 text-sm">
                            {loginError}
                          </div>
                        )}
                        
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            onClick={() => setShowQuickLogin(false)}
                            variant="outline"
                            className="flex-1 bg-white/20 text-white border-white/40 hover:bg-white/30"
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            disabled={isLoggingIn}
                            className="flex-1 bg-white text-purple-600 hover:bg-gray-100 font-semibold"
                          >
                            {isLoggingIn ? 'Sending...' : 'Send Code →'}
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <form onSubmit={handleVerifyLoginCode} className="space-y-3">
                        <div className="text-center mb-3 p-3 bg-white/20 rounded-lg">
                          <p className="text-white font-semibold mb-1">
                            ✅ Code Sent!
                          </p>
                          <p className="text-white/90 text-sm">
                            Check <span className="font-bold">{loginEmail}</span>
                          </p>
                        </div>
                        
                        <Input
                          type="text"
                          placeholder="Enter 6-digit code"
                          value={loginCode}
                          onChange={(e) => setLoginCode(e.target.value)}
                          className="text-center text-lg font-bold tracking-widest bg-white/90 border-white text-gray-800 h-12"
                          maxLength={6}
                          required
                          autoFocus
                        />
                        
                        {loginError && (
                          <div className="p-2 rounded-lg bg-red-100 border border-red-200 text-red-700 text-sm">
                            {loginError}
                          </div>
                        )}
                        
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            onClick={() => {
                              setSentLoginCode(false)
                              setLoginCode('')
                              setLoginError('')
                            }}
                            variant="outline"
                            className="flex-1 bg-white/20 text-white border-white/40 hover:bg-white/30"
                          >
                            Back
                          </Button>
                          <Button
                            type="submit"
                            disabled={isLoggingIn || loginCode.length !== 6}
                            className="flex-1 bg-white text-purple-600 hover:bg-gray-100 font-semibold"
                          >
                            {isLoggingIn ? 'Verifying...' : 'Verify & Start →'}
                          </Button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
          
      {/* Request Form */}
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Music className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
              <h2 className="text-xl sm:text-2xl font-bold theme-text-high-contrast">Request a Song</h2>
        </div>

            <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl">
              <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Song Title */}
                  <div className="space-y-2">
                    <label htmlFor="songTitle" className="text-sm font-medium theme-text-medium-contrast">
                      Song Title *
                    </label>
            <Input
                      id="songTitle"
                      type="text"
                      placeholder="Enter song title"
                      value={songTitle}
                      onChange={(e) => setSongTitle(e.target.value)}
                      className="theme-card-secondary theme-text-high-contrast placeholder:theme-text-low-contrast h-12 text-base"
              required
            />
          </div>

          {/* Artist */}
                  <div className="space-y-2">
                    <label htmlFor="artist" className="text-sm font-medium theme-text-medium-contrast">
                      Artist *
                    </label>
            <Input
              id="artist"
                      type="text"
                      placeholder="Enter artist name"
                      value={artist}
                      onChange={(e) => setArtist(e.target.value)}
                      className="theme-card-secondary theme-text-high-contrast placeholder:theme-text-low-contrast h-12 text-base"
              required
            />
          </div>

                  {/* Note */}
                  <div className="space-y-3">
                    <label htmlFor="note" className="text-sm font-medium theme-text-medium-contrast">
                      {t('requests', 'noteOptional', language)}
                    </label>
                    <textarea
              id="note"
                      placeholder={t('requests', 'addMessageForDJ', language)}
              value={note}
              onChange={(e) => setNote(e.target.value)}
                      className="flex min-h-[80px] w-full rounded-lg border theme-card-secondary theme-text-high-contrast placeholder:theme-text-low-contrast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 disabled:cursor-not-allowed disabled:opacity-50 transition-colors resize-none px-3 py-3"
                      maxLength={200}
            />
                    <p className="text-xs theme-text-low-contrast">{note.length}/200 {t('requests', 'characters', language)}</p>
          </div>

                  {/* Request Limit Warning */}
                  {pendingCount >= 3 && (
                    <div className="p-3 rounded-lg bg-yellow-100/80 border border-yellow-200 text-yellow-800 text-sm">
                      ⚠️ You have 3 pending requests. Wait for the DJ to respond before submitting more.
                    </div>
                  )}

                  {/* Duplicate Request Warning */}
                  {songTitle.trim() && artist.trim() && (
                    <>
                      {/* AI-powered duplicate detection */}
                      {duplicateCheckResult?.isDuplicate && duplicateCheckResult.confidence > 0.7 && (
                        <div className="p-3 rounded-lg bg-orange-100/80 border border-orange-200 text-orange-800 text-sm">
                          <div className="flex items-start gap-2">
                            <span className="text-orange-600">🎵</span>
                            <div className="flex-1">
                              <div className="font-medium">This song is already in the queue!</div>
                              <div className="text-xs mt-1 opacity-80">
                                Matched: "{duplicateCheckResult.matchedSong?.title}" by "{duplicateCheckResult.matchedSong?.artist}"
                              </div>
                              <div className="text-xs mt-1 opacity-70">
                                Confidence: {Math.round(duplicateCheckResult.confidence * 100)}% • {duplicateCheckResult.reasoning}
                              </div>
                              
                              {/* Accept Correction Button */}
                              {duplicateCheckResult.matchedSong && (
                                <div className="mt-3 flex gap-2">
                                  <Button
                                    onClick={acceptAICorrection}
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-1 h-auto"
                                  >
                                    ✅ Accept Correction
                                  </Button>
                                  <Button
                                    onClick={() => setDuplicateCheckResult(null)}
                                    size="sm"
                                    variant="outline"
                                    className="text-xs px-3 py-1 h-auto border-orange-300 text-orange-700 hover:bg-orange-50"
                                  >
                                    ✏️ Keep My Version
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {/* AI suggestion for corrections (not duplicates) */}
                      {duplicateCheckResult?.isDuplicate === false && duplicateCheckResult.confidence > 0.5 && duplicateCheckResult.matchedSong && (
                        <div className="p-3 rounded-lg bg-blue-100/80 border border-blue-200 text-blue-800 text-sm">
                          <div className="flex items-start gap-2">
                            <span className="text-blue-600">🤖</span>
                            <div className="flex-1">
                              <div className="font-medium">AI Suggestion</div>
                              <div className="text-xs mt-1 opacity-80">
                                Did you mean: "{duplicateCheckResult.matchedSong.title}" by "{duplicateCheckResult.matchedSong.artist}"?
                              </div>
                              <div className="text-xs mt-1 opacity-70">
                                Confidence: {Math.round(duplicateCheckResult.confidence * 100)}% • {duplicateCheckResult.reasoning}
                              </div>
                              
                              <div className="mt-3 flex gap-2">
                                <Button
                                  onClick={acceptAICorrection}
                                  size="sm"
                                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1 h-auto"
                                >
                                  ✅ Use Suggestion
                                </Button>
                                <Button
                                  onClick={() => setDuplicateCheckResult(null)}
                                  size="sm"
                                  variant="outline"
                                  className="text-xs px-3 py-1 h-auto border-blue-300 text-blue-700 hover:bg-blue-50"
                                >
                                  ✏️ Keep Original
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {/* AI checking indicator */}
                      {isCheckingDuplicate && (
                        <div className="p-3 rounded-lg bg-blue-100/80 border border-blue-200 text-blue-800 text-sm">
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                            <span>🤖 Checking for similar songs...</span>
                          </div>
                        </div>
                      )}
                    </>
                  )}

          {/* Submit Button */}
          <Button
            type="submit"
                    className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold h-12 text-base shadow-lg touch-manipulation"
                    style={{ transition: 'background 0.3s ease, box-shadow 0.3s ease' }}
                    disabled={!user ? false : (!canSubmit || isSubmitting)}
          >
            {isSubmitting ? (
              <>
                        <Send className="w-4 h-4 animate-pulse" />
                        Sending...
              </>
            ) : !user ? (
              <>
                        <Mail className="w-4 h-4" />
                Quick Login to Request →
              </>
            ) : isCheckingDuplicate ? (
              <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Checking...
              </>
            ) : (duplicateCheckResult?.isDuplicate && duplicateCheckResult.confidence > 0.7) ? (
              <>
                        <XCircle className="w-4 h-4" />
                Song Already in Queue
              </>
            ) : (
              <>
                        <Send className="w-4 h-4" />
                Submit Request
              </>
            )}
          </Button>

                  <p className="text-xs text-center theme-text-low-contrast">
                    {user ? `${pendingCount}/3 pending requests` : 'Login takes 30 seconds! 🚀'}
                  </p>
        </form>
              </CardContent>
            </Card>
          </section>

          {/* Tabs - Only show "My Requests" if logged in */}
          <section>
            {user ? (
              <div className="flex gap-2 mb-6 backdrop-blur-xl bg-white/40 p-1 rounded-xl border border-white/40 shadow-lg">
                <button
                  onClick={() => setActiveTab('my-requests')}
                  className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
                    activeTab === 'my-requests'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg'
                      : 'text-gray-700 hover:bg-white/60'
                  }`}
                >
                  <User className="w-5 h-5" />
                  My Requests
                  {filteredRequests.length > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      activeTab === 'my-requests'
                        ? 'bg-white/30 text-white'
                        : 'bg-purple-100 text-purple-700'
                    }`}>
                      {filteredRequests.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab('community')}
                  className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
                    activeTab === 'community'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg'
                      : 'text-gray-700 hover:bg-white/60'
                  }`}
                >
                  <Users className="w-5 h-5" />
                  Community
                  {filteredCommunityRequests.length > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      activeTab === 'community'
                        ? 'bg-white/30 text-white'
                        : 'bg-orange-100 text-orange-700'
                    }`}>
                      {filteredCommunityRequests.length}
                    </span>
                  )}
                </button>
              </div>
            ) : (
              <div className="mb-6 backdrop-blur-xl bg-white/40 p-1 rounded-xl border border-white/40 shadow-lg">
                <div className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg">
                  <Users className="w-5 h-5" />
                  Community Requests
                  {filteredCommunityRequests.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-white/30 text-white">
                      {filteredCommunityRequests.length}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* My Requests Tab Content - Only for logged in users */}
            {user && activeTab === 'my-requests' && (
        <div>

            {filteredRequests.length === 0 ? (
              <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl">
                <CardContent className="pt-6 pb-6 text-center">
                  <Music className="w-12 h-12 theme-text-low-contrast mx-auto mb-3" />
                  <p className="theme-text-medium-contrast font-medium">No requests yet</p>
                  <p className="text-sm theme-text-low-contrast mt-1">Submit your first song request above!</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {filteredRequests.map((request) => (
                  <Card key={request.id} className="backdrop-blur-xl theme-card-enhanced shadow-lg">
                    <CardContent className="pt-4 pb-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold theme-text-high-contrast text-lg">
                              {request.title}
                            </h3>
                            {/* Vote count badge */}
                            {request.vote_count > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-orange-400 to-red-500 text-white text-xs font-bold">
                                <Flame className="w-3 h-3" fill="currentColor" />
                                {request.vote_count}
                              </span>
                            )}
                          </div>
                          <p className="text-sm theme-text-medium-contrast mt-0.5">{request.artist}</p>
                          
                          {/* Metadata badges (NO BPM for guests) */}
                          {(request.genre || request.year) && (
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              {request.genre && (
                                <span className="px-2 py-1 rounded-md bg-purple-100 text-purple-700 text-xs font-medium">
                                  {request.genre}
                                </span>
                              )}
                              {request.year && (
                                <span className="px-2 py-1 rounded-md theme-card-secondary theme-text-medium-contrast text-xs">
                                  {request.year}
                                </span>
                              )}
        </div>
                          )}
                          
                          <p className="text-xs theme-text-low-contrast mt-2">{getTimeAgo(new Date(request.created_at))}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {getStatusBadge(request.status)}
                          {request.status === 'pending' && (
                            <button
                              onClick={() => handleDeleteRequest(request.id)}
                              className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                              title="Delete request"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </button>
                          )}
                  </div>
                </div>
                      <p className="text-sm text-gray-700 mt-3 font-medium">
                        {getStatusMessage(request.status)}
                      </p>
                      {request.note && (
                        <p className="text-sm text-gray-600 mt-2 italic">
                          "{request.note}"
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
            )}

            {/* Community Requests Tab Content - Always show for non-logged users, show for logged users on community tab */}
            {(!user || activeTab === 'community') && (
              <div>

            {isLoadingCommunity ? (
              <div className="space-y-4">
                <SkeletonRequestCard />
                <SkeletonRequestCard />
                <SkeletonRequestCard />
              </div>
            ) : filteredCommunityRequests.length === 0 ? (
              <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl">
                <CardContent className="pt-6 pb-6 text-center">
                  <Music className="w-12 h-12 theme-text-low-contrast mx-auto mb-3" />
                  <p className="theme-text-medium-contrast font-medium">No community requests yet</p>
                  <p className="text-sm theme-text-low-contrast mt-1">Be the first to request a song!</p>
                </CardContent>
              </Card>
        ) : (
          <div className="space-y-3">
                {filteredCommunityRequests
                  .sort((a, b) => b.vote_count - a.vote_count) // Sort by votes (most voted first)
                  .map((request) => (
                    <CommunityRequestCard
                key={request.id}
                      request={request}
                      userId={user?.id}
                      getTimeAgo={getTimeAgo}
              />
            ))}
          </div>
        )}
              </div>
            )}
          </section>
        </main>

                      {/* Footer */}
                      <footer className="max-w-2xl mx-auto px-4 py-6 text-center">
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
                        <p className="text-xs theme-text-low-contrast mt-3 opacity-60">
                          💡 Tip: Vote for songs you love! The DJ will play the most popular requests.
                        </p>
                        <p className="text-xs theme-text-low-contrast mt-1 opacity-40">
                          Note: DJs have limited music libraries, so popular votes help prioritize songs.
                        </p>
                      </footer>
      </div>
    </div>
  )
}

/**
 * Community Request Card with Upvote Button
 */
function CommunityRequestCard({
  request,
  userId,
  getTimeAgo,
}: {
  request: Request & { user?: any }
  userId: string | undefined
  getTimeAgo: (date: Date) => string
}) {
  const [isVoting, setIsVoting] = useState(false)
  const { hasVoted, voteId } = useHasVoted(request.id, userId)
  const isOwnRequest = request.user_id === userId

  const handleUpvote = async () => {
    if (!userId || isOwnRequest) return // Can't vote on own requests

    setIsVoting(true)
    try {
      const result = await toggleVote(request.id, userId, hasVoted, request.vote_count || 0, voteId || undefined, request)
      if (!result.success) {
        console.error('Failed to vote:', result.error)
      }
    } catch (error) {
      console.error('Vote error:', error)
    } finally {
      setIsVoting(false)
    }
  }

  return (
    <Card className="backdrop-blur-xl theme-card-enhanced shadow-lg">
      <CardContent className="pt-4 pb-4">
        <div className="flex items-start gap-3">
          {/* Vote Button */}
          <div className="flex flex-col items-center gap-1 flex-shrink-0">
            <button
              onClick={handleUpvote}
              disabled={isVoting || isOwnRequest}
              className={`
                p-2 rounded-lg transition-all transform
                ${isOwnRequest
                  ? 'theme-card-secondary cursor-not-allowed opacity-50'
                  : hasVoted
                  ? 'bg-gradient-to-br from-pink-400 to-red-500 text-white shadow-lg scale-110'
                  : 'theme-card-secondary hover:bg-gradient-to-br hover:from-pink-400 hover:to-red-500 hover:text-white hover:scale-105'
                }
                ${isVoting ? 'opacity-50 cursor-wait' : ''}
              `}
              title={isOwnRequest ? 'Your own request' : hasVoted ? 'Remove vote' : 'Vote for this song!'}
            >
              <span className="text-lg">
                {hasVoted ? '❤️' : '🤍'}
              </span>
            </button>
            {/* Vote Count */}
            <span
              className={`
                text-sm font-bold px-2 py-0.5 rounded-full flex items-center gap-1
                ${request.vote_count > 10
                  ? 'bg-gradient-to-r from-pink-400 to-red-500 text-white'
                  : request.vote_count > 5
                  ? 'theme-card-secondary theme-text-medium-contrast'
                  : 'theme-card-secondary theme-text-low-contrast'
                }
              `}
            >
              ❤️ {request.vote_count}
            </span>
          </div>

          {/* Song Info */}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold theme-text-high-contrast text-lg">{request.title}</h3>
              {request.vote_count > 10 && (
                <Flame className="w-5 h-5 text-orange-500 animate-pulse" fill="currentColor" />
              )}
            </div>
            <p className="text-sm theme-text-medium-contrast">{request.artist}</p>

            {/* Metadata badges (NO BPM for guests) */}
            {(request.genre || request.year) && (
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {request.genre && (
                  <span className="px-2 py-1 rounded-md bg-purple-100 text-purple-700 text-xs font-medium">
                    {request.genre}
                  </span>
                )}
                {request.year && (
                  <span className="px-2 py-1 rounded-md theme-card-secondary theme-text-medium-contrast text-xs">
                    {request.year}
                  </span>
                )}
              </div>
            )}

            {/* Requester & Time */}
            <p className="text-xs theme-text-low-contrast mt-2">
              {isOwnRequest ? (
                <span className="font-semibold text-purple-600">Your request</span>
              ) : (
                <span>Requested by {getUserDisplayName(request.user)}</span>
              )}
              {' • '}
              {getTimeAgo(new Date(request.created_at))}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}


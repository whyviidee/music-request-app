import { useState, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Modal } from '@/components/ui/modal'
import { 
  Music, LogOut, ArrowLeft, Search, Filter, Clock, 
  CheckCircle2, XCircle, Info, RotateCw, ChevronDown,
  TrendingUp, Users as UsersIcon, Plus, Send, AlertCircle, Play,
  Flame, X, Edit3
} from 'lucide-react'
import { NotificationCenter } from '@/components/NotificationCenter'
import type { Request, Event } from '@/types'
import { id } from '@instantdb/react'
import { refreshRequestMetadata } from '@/services/metadataService'
import { fetchBPMFromOpenAI } from '@/services/openaiAPI'
import { notifyRequestStatusChange } from '@/services/notificationService'
import { getUserDisplayName } from '@/lib/userUtils'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useLanguage } from '@/contexts/LanguageContext'
import { t, type Language } from '@/lib/i18n'
import { saveBPMToCache } from '@/services/bpmCacheService'

export function DJDashboardPage() {
  const navigate = useNavigate()
  const { eventId } = useParams<{ eventId: string }>()
  const { user } = db.useAuth()
  const { language } = useLanguage()

  // State
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('pending')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'bpm' | 'title' | 'artist' | 'most_voted'>('newest')
  const [bpmSortDirection, setBpmSortDirection] = useState<'asc' | 'desc'>('desc')
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [customReason, setCustomReason] = useState('')
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [djRequestTitle, setDjRequestTitle] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [showErrorModal, setShowErrorModal] = useState(false)
  const [djRequestArtist, setDjRequestArtist] = useState('')
  const [djRequestNote, setDjRequestNote] = useState('')
  const [isSubmittingDjRequest, setIsSubmittingDjRequest] = useState(false)
  const [showMetadataModal, setShowMetadataModal] = useState(false)
  const [metadataResult, setMetadataResult] = useState<any>(null)
  const [isRefreshingMetadata, setIsRefreshingMetadata] = useState(false)
  const [showBPMEditModal, setShowBPMEditModal] = useState(false)
  const [selectedBPMRequest, setSelectedBPMRequest] = useState<Request | null>(null)
  const [showInfoModal, setShowInfoModal] = useState(false)
  const [selectedInfoRequest, setSelectedInfoRequest] = useState<Request | null>(null)

  // Query data
  const { data, isLoading } = db.useQuery(
    eventId
      ? ({
          events: {
            $: {
              where: {
                id: eventId,
              },
            },
          },
          requests: {
            $: {
              where: {
                event_id: eventId,
              },
            },
          },
          users: {
            $: {}
          }
        } as any)
      : null
  )

  const event = ((data as any)?.events?.[0] || null) as Event | null
  const allEvents = ((data as any)?.events || []) as Event[]
  const requests = ((data as any)?.requests || []) as (Request & { user?: any })[]
  const allUsers = ((data as any)?.users || []) as any[]

  // Query votes separately to avoid circular dependency
  const { data: votesData } = db.useQuery(
    eventId && requests.length > 0
      ? ({
          votes: {
            $: {
              where: {
                request_id: {
                  $in: requests.map(r => r.id)
                }
              }
            }
          }
        } as any)
      : null
  )

  const allVotes = ((votesData as any)?.votes || []) as any[]

  // Rejection presets
  const rejectReasons = [
    'Not in library',
    'Already played tonight',
    "Doesn't fit the vibe",
    'Technical issues',
    'Duplicate request',
    'Custom reason...',
  ]

  // Filter and sort requests
  const filteredRequests = useMemo(() => {
    let filtered = requests

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(r => r.status === statusFilter)
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        r =>
          r.title.toLowerCase().includes(query) ||
          r.artist.toLowerCase().includes(query)
      )
    }

    // Sort
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'most_voted':
          return (b.vote_count || 0) - (a.vote_count || 0)
        case 'newest':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        case 'oldest':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        case 'bpm':
          // Sort by BPM, with songs without BPM at the end
          if (!a.bpm && !b.bpm) return 0
          if (!a.bpm) return 1
          if (!b.bpm) return -1
          return bpmSortDirection === 'desc' 
            ? (b.bpm || 0) - (a.bpm || 0)
            : (a.bpm || 0) - (b.bpm || 0)
        case 'title':
          return a.title.localeCompare(b.title)
        case 'artist':
          return a.artist.localeCompare(b.artist)
        default:
          return 0
      }
    })

    return sorted
  }, [requests, statusFilter, searchQuery, sortBy, bpmSortDirection])

  // Stats
  const stats = useMemo(() => {
    const pending = requests.filter(r => r.status === 'pending').length
    const accepted = requests.filter(r => r.status === 'accepted').length
    const rejected = requests.filter(r => r.status === 'rejected').length
    const uniqueUsers = new Set(requests.map(r => r.user_id)).size

    return { pending, accepted, rejected, total: requests.length, uniqueUsers }
  }, [requests])

  const handleAccept = async (request: Request) => {
    try {
      await db.transact([
        (db.tx as any).requests[request.id].update({
          status: 'accepted',
          decision_by: user?.id,
          decision_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      ])

      // Send notification to user
      await notifyRequestStatusChange(request, 'accepted')
    } catch (error) {
      console.error('Failed to accept request:', error)
      setErrorMessage('Failed to accept request. Please try again.')
      setShowErrorModal(true)
    }
  }

  const handleReject = async () => {
    if (!selectedRequest) return

    const finalReason = rejectReason === 'Custom reason...' ? customReason : rejectReason

    try {
      await db.transact([
        (db.tx as any).requests[selectedRequest.id].update({
          status: 'rejected',
          decision_by: user?.id,
          decision_at: new Date().toISOString(),
          decision_note: finalReason || undefined,
          updated_at: new Date().toISOString(),
        }),
      ])

      // Send notification to user
      await notifyRequestStatusChange(selectedRequest, 'rejected', finalReason)

      setShowRejectModal(false)
      setSelectedRequest(null)
      setRejectReason('')
      setCustomReason('')
    } catch (error) {
      console.error('Failed to reject request:', error)
      setErrorMessage('Failed to reject request. Please try again.')
      setShowErrorModal(true)
    }
  }

  const handleLogout = async () => {
    await db.auth.signOut()
    navigate('/auth')
  }

  const handleRefreshMetadata = async (request: Request) => {
    try {
      setIsRefreshingMetadata(true)
      console.log('🔄 Refreshing metadata for:', request.title)
      
      // First, check if we already have similar metadata in our database
      const existingRequest = findSimilarRequestInDatabase(request.title, request.artist)
      if (existingRequest && existingRequest.bpm) {
        console.log('✅ Found similar request in database with BPM:', existingRequest.bpm)
        
        // Update the current request with the found BPM
        await db.transact([
          (db.tx as any).requests[request.id].update({
            bpm: existingRequest.bpm,
            bpm_source: existingRequest.bpm_source,
            bpm_confidence: existingRequest.bpm_confidence,
            updated_at: new Date().toISOString(),
          }),
        ])
        
        setMetadataResult({
          request: request,
          success: true,
          metadata: {
            title: request.title,
            artist: request.artist,
            bpm: existingRequest.bpm,
            confidence: existingRequest.bpm_confidence,
            source: 'database_cache',
            reasoning: 'Found similar song in database'
          },
          error: null,
          searchedFor: {
            title: request.title,
            artist: request.artist
          }
        })
        setShowMetadataModal(true)
        return
      }
      
      // If no database match, try Spotify
      const result = await refreshRequestMetadata(request.id, request)
      
      // If Spotify didn't find it, try OpenAI as fallback
      if (!result.success && result.error?.includes('not found')) {
        console.log('🤖 Spotify failed, trying OpenAI fallback...')
        
        const openaiResult = await fetchBPMFromOpenAI(
          request.input_title || request.title,
          request.input_artist || request.artist
        )
        
        if (openaiResult && openaiResult.bpm) {
          // Update the request with OpenAI BPM data
          await db.transact([
            (db.tx as any).requests[request.id].update({
              bpm: openaiResult.bpm,
              bpm_source: 'openai',
              bpm_confidence: openaiResult.confidence,
              metadata_status: 'openai_fallback',
              updated_at: new Date().toISOString(),
            }),
          ])
          
          // Show success with OpenAI data
          setMetadataResult({
            request: request,
            success: true,
            metadata: {
              title: request.input_title || request.title,
              artist: request.input_artist || request.artist,
              bpm: openaiResult.bpm,
              confidence: openaiResult.confidence,
              source: 'openai',
              reasoning: openaiResult.reasoning
            },
            error: null,
            searchedFor: {
              title: request.input_title || request.title,
              artist: request.input_artist || request.artist
            }
          })
          setShowMetadataModal(true)
          return
        }
      }
      
      // Show modal with results (Spotify success or both failed)
      setMetadataResult({
        request: request,
        success: result.success,
        metadata: result.metadata,
        error: result.error,
        searchedFor: {
          title: request.input_title || request.title,
          artist: request.input_artist || request.artist
        }
      })
      setShowMetadataModal(true)
      
    } catch (error) {
      console.error('Failed to refresh metadata:', error)
      setMetadataResult({
        request: request,
        success: false,
        error: 'Failed to connect to metadata service',
        searchedFor: {
          title: request.input_title || request.title,
          artist: request.input_artist || request.artist
        }
      })
      setShowMetadataModal(true)
    } finally {
      setIsRefreshingMetadata(false)
    }
  }

  // Helper function to find similar requests in database
  const findSimilarRequestInDatabase = (title: string, artist: string): Request | null => {
    const normalizedTitle = title.toLowerCase().trim()
    const normalizedArtist = artist.toLowerCase().trim()
    
    // Look for requests with similar title and artist that have BPM data
    const similarRequest = requests.find(req => {
      const reqTitle = req.title.toLowerCase().trim()
      const reqArtist = req.artist.toLowerCase().trim()
      
      // Check for exact match or very similar match
      const titleMatch = reqTitle === normalizedTitle || 
                       reqTitle.includes(normalizedTitle) || 
                       normalizedTitle.includes(reqTitle)
      
      const artistMatch = reqArtist === normalizedArtist || 
                        reqArtist.includes(normalizedArtist) || 
                        normalizedArtist.includes(reqArtist)
      
      return titleMatch && artistMatch && req.bpm
    })
    
    return similarRequest || null
  }

  const handleSubmitDjRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !eventId) return

    setIsSubmittingDjRequest(true)
    try {
      const now = new Date().toISOString()
      
      await db.transact([
        (db.tx as any).requests[id()].update({
          user_id: user.id,
          event_id: eventId,
          input_title: djRequestTitle,
          input_artist: djRequestArtist,
          note: djRequestNote || 'DJ Request',
          title: djRequestTitle,
          artist: djRequestArtist,
          status: 'pending',
          metadata_status: 'none',
          bpm_source: 'unknown',
          bpm_confidence: 'low',
          bpm_flags: [],
          external_ids: {},
          vote_count: 1, // DJ's own request = 1 vote
          created_at: now,
          updated_at: now,
        }),
      ])
      
      // Reset form and close modal
      setDjRequestTitle('')
      setDjRequestArtist('')
      setDjRequestNote('')
      setShowRequestModal(false)
    } catch (error) {
      console.error('Failed to submit DJ request:', error)
      setErrorMessage('Failed to submit request. Please try again.')
      setShowErrorModal(true)
    } finally {
      setIsSubmittingDjRequest(false)
    }
  }

  const handleSaveBPM = async (requestId: string, bpm: number) => {
    try {
      await db.transact([
        (db.tx as any).requests[requestId].update({
          bpm: bpm,
          bpm_source: 'dj_manual',
          bpm_confidence: 'high',
          updated_at: new Date().toISOString(),
        }),
      ])
      
      // Save to global cache for future requests
      const request = requests.find(r => r.id === requestId)
      if (request) {
        await saveBPMToCache(request.title, request.artist, bpm, 'dj_manual')
      }
      
      console.log('✅ BPM saved successfully:', { requestId, bpm })
    } catch (error) {
      console.error('Failed to save BPM:', error)
      setErrorMessage('Failed to save BPM. Please try again.')
      setShowErrorModal(true)
    }
  }

  // Helper functions for user and voter data
  const getUserById = (userId: string) => {
    return allUsers.find(user => user.id === userId)
  }

  const getRequester = (request: Request) => {
    return getUserById(request.user_id)
  }

  const getVoters = (requestId: string) => {
    const votes = allVotes.filter(vote => vote.request_id === requestId)
    return votes.map(vote => getUserById(vote.user_id)).filter(Boolean)
  }

  function getBPMColor(bpm?: number): string {
    if (!bpm) return 'bg-gray-100 text-gray-600'
    if (bpm < 90) return 'bg-red-100 text-red-700'
    if (bpm < 130) return 'bg-blue-100 text-blue-700'
    return 'bg-green-100 text-green-700'
  }

  function getBPMLabel(bpm?: number): string {
    if (!bpm) return 'Unknown'
    if (bpm < 90) return 'Slow'
    if (bpm < 130) return 'Medium'
    return 'Fast'
  }

  function getTimeAgo(date: string): string {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
    if (seconds < 60) return 'Just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    return new Date(date).toLocaleDateString()
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--gradient-primary)' }}>
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="theme-text-medium-contrast font-medium">{t('djDashboard', 'loadingDashboard', language)}</p>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--gradient-primary)' }}>
        <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl max-w-md">
          <CardContent className="pt-12 pb-12 text-center">
            <h2 className="text-xl sm:text-2xl font-bold theme-text-high-contrast mb-4">{t('djDashboard', 'eventNotFound', language)}</h2>
            <p className="theme-text-medium-contrast mb-6">{t('djDashboard', 'eventNotFoundDescription', language)}</p>
            <Button onClick={() => navigate('/dj/events')}>{t('djDashboard', 'backToEvents', language)}</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ background: 'var(--gradient-primary)' }}>
      <div className="relative z-10">
        {/* Header */}
        <header className="backdrop-blur-xl theme-card-secondary border-b shadow-lg sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/dj/events')}
                className="p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <ArrowLeft className="w-5 h-5 theme-text-medium-contrast" />
              </button>
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg">
                <Music className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold theme-text-high-contrast">{event.name}</h1>
                <p className="text-xs sm:text-sm theme-text-medium-contrast">{event.venue}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
                <ThemeToggle />
                <LanguageSwitcher />
                <NotificationCenter userId={user?.id || ''} />
              <Button
                onClick={() => setShowRequestModal(true)}
                className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white"
                size="sm"
              >
                <Plus className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">{t('djDashboard', 'requestSong', language)}</span>
                <span className="sm:hidden">Request</span>
              </Button>
              <button
                onClick={handleLogout}
                className="p-2 hover:bg-white/40 rounded-lg transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                title="Logout"
              >
                <LogOut className="w-5 h-5 theme-text-medium-contrast" />
              </button>
            </div>
          </div>
        </header>

        {/* Stats Bar */}
        <div className="backdrop-blur-xl theme-card-secondary border-b border-white/40">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-yellow-600" />
                <div>
                  <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
                  <p className="text-xs theme-text-medium-contrast">{t('djDashboard', 'pending', language)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <div>
                  <p className="text-2xl font-bold text-green-600">{stats.accepted}</p>
                  <p className="text-xs theme-text-medium-contrast">{t('djDashboard', 'accepted', language)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="w-5 h-5 text-red-600" />
                <div>
                  <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
                  <p className="text-xs theme-text-medium-contrast">{t('djDashboard', 'rejected', language)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-purple-600" />
                <div>
                  <p className="text-2xl font-bold text-purple-600">{stats.total}</p>
                  <p className="text-xs theme-text-medium-contrast">Total Requests</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <UsersIcon className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold text-blue-600">{stats.uniqueUsers}</p>
                  <p className="text-xs theme-text-medium-contrast">Unique Users</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Status Filter */}
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-600 pointer-events-none z-10" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="pl-10 pr-10 py-2.5 rounded-xl theme-card-secondary backdrop-blur-sm border-2 border-purple-200 theme-text-high-contrast font-semibold text-sm shadow-sm hover:bg-white hover:border-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all cursor-pointer appearance-none"
                style={{ minWidth: '160px' }}
              >
                <option value="pending">{t('djDashboard', 'pendingOnly', language)}</option>
                <option value="all">{t('djDashboard', 'allRequests', language)}</option>
                <option value="accepted">{t('djDashboard', 'acceptedOnly', language)}</option>
                <option value="rejected">{t('djDashboard', 'rejectedOnly', language)}</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-600 pointer-events-none" />
            </div>

            {/* Sort */}
            <div className="relative">
              <TrendingUp className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-600 pointer-events-none z-10" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="pl-10 pr-10 py-2.5 rounded-xl theme-card-secondary backdrop-blur-sm border-2 border-blue-200 theme-text-high-contrast font-semibold text-sm shadow-sm hover:bg-white hover:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all cursor-pointer appearance-none"
                style={{ minWidth: '180px' }}
              >
                <option value="most_voted">🔥 Most Voted</option>
                <option value="newest">🆕 Newest First</option>
                <option value="oldest">📅 Oldest First</option>
                <option value="bpm">⚡ Sort by BPM</option>
                <option value="title">🎵 Sort by Title</option>
                <option value="artist">👤 Sort by Artist</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-600 pointer-events-none" />
            </div>

            {/* BPM Sort Direction Toggle */}
            {sortBy === 'bpm' && (
              <button
                onClick={() => setBpmSortDirection(bpmSortDirection === 'desc' ? 'asc' : 'desc')}
                className="px-3 py-2.5 rounded-xl theme-card-secondary backdrop-blur-sm border-2 border-blue-200 theme-text-high-contrast font-semibold text-sm shadow-sm hover:bg-white hover:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                title={`Sort BPM ${bpmSortDirection === 'desc' ? 'Ascending' : 'Descending'}`}
              >
                {bpmSortDirection === 'desc' ? '⬇️' : '⬆️'}
              </button>
            )}

            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 theme-text-low-contrast z-10" />
              <Input
                type="search"
                placeholder={t('djDashboard', 'searchPlaceholder', language)}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 py-2.5 rounded-xl theme-card-secondary backdrop-blur-sm border-2 border-gray-200 theme-text-high-contrast placeholder:theme-text-low-contrast font-medium shadow-sm hover:bg-white hover:border-gray-300 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Request Cards */}
        <main className="max-w-7xl mx-auto px-4 pb-8">
          {filteredRequests.length === 0 ? (
            <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl">
              <CardContent className="pt-12 pb-12 text-center">
                <Music className="w-16 h-16 theme-text-low-contrast mx-auto mb-4" />
                <h3 className="text-xl font-bold theme-text-high-contrast mb-2">No Requests Found</h3>
                <p className="theme-text-medium-contrast">
                  {searchQuery ? 'Try a different search term' : 'Requests will appear here'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredRequests.map((request) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  onAccept={() => handleAccept(request)}
                  onReject={() => {
                    setSelectedRequest(request)
                    setShowRejectModal(true)
                  }}
                  onRefreshMetadata={() => handleRefreshMetadata(request)}
                  getBPMColor={getBPMColor}
                  getBPMLabel={getBPMLabel}
                  getTimeAgo={getTimeAgo}
                  language={language}
                  onEditBPM={(request) => {
                    setSelectedBPMRequest(request)
                    setShowBPMEditModal(true)
                  }}
                  onShowInfo={(request) => {
                    setSelectedInfoRequest(request)
                    setShowInfoModal(true)
                  }}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Reject Modal */}
      {showRejectModal && selectedRequest && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl max-w-md w-full">
            <CardContent className="pt-6">
              <h3 className="text-xl font-bold theme-text-high-contrast mb-2">Reject Request</h3>
              <p className="theme-text-medium-contrast mb-4">
                <span className="font-semibold">{selectedRequest.title}</span> - {selectedRequest.artist}
              </p>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Reason (optional)
                  </label>
                  <select
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg bg-white/60 border border-white/60 text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Select reason...</option>
                    {rejectReasons.map((reason) => (
                      <option key={reason} value={reason}>
                        {reason}
                      </option>
                    ))}
                  </select>
                </div>

                {rejectReason === 'Custom reason...' && (
                  <div>
                    <Input
                      placeholder="Write your reason here..."
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      className="bg-white/60 border-white/60 text-gray-800"
                    />
                  </div>
                )}

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowRejectModal(false)
                      setSelectedRequest(null)
                      setRejectReason('')
                      setCustomReason('')
                    }}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleReject}
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white"
                  >
                    Confirm Reject
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* DJ Request Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl max-w-md w-full">
            <CardContent className="pt-6">
              <h3 className="text-xl font-bold theme-text-high-contrast mb-2">Request a Song (DJ)</h3>
              <p className="theme-text-medium-contrast mb-4 text-sm">
                Submit a song request for this event
              </p>

              <form onSubmit={handleSubmitDjRequest} className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Song Title *
                  </label>
                  <Input
                    type="text"
                    placeholder="Enter song title"
                    value={djRequestTitle}
                    onChange={(e) => setDjRequestTitle(e.target.value)}
                    className="bg-white/60 border-white/60 text-gray-800"
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Artist *
                  </label>
                  <Input
                    type="text"
                    placeholder="Enter artist name"
                    value={djRequestArtist}
                    onChange={(e) => setDjRequestArtist(e.target.value)}
                    className="bg-white/60 border-white/60 text-gray-800"
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Note (optional)
                  </label>
                  <textarea
                    placeholder="Add a note..."
                    value={djRequestNote}
                    onChange={(e) => setDjRequestNote(e.target.value)}
                    className="flex min-h-[80px] w-full rounded-lg border border-white/60 bg-white/60 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 resize-none"
                    maxLength={200}
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowRequestModal(false)
                      setDjRequestTitle('')
                      setDjRequestArtist('')
                      setDjRequestNote('')
                    }}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmittingDjRequest || !djRequestTitle.trim() || !djRequestArtist.trim()}
                    className="flex-1 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white"
                  >
                    {isSubmittingDjRequest ? (
                      <>
                        <Send className="w-4 h-4 animate-pulse mr-2" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Submit Request
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Error Modal */}
      <Modal 
        isOpen={showErrorModal} 
        onClose={() => setShowErrorModal(false)}
        title="Error"
        size="sm"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <p className="text-gray-700">{errorMessage}</p>
        </div>
        <div className="mt-6 flex justify-end">
          <Button onClick={() => setShowErrorModal(false)}>
            Close
          </Button>
        </div>
      </Modal>

      {/* Metadata Result Modal */}
      {showMetadataModal && metadataResult && (
        <MetadataResultModal
          result={metadataResult}
          onClose={() => {
            setShowMetadataModal(false)
            setMetadataResult(null)
          }}
        />
      )}

      {/* BPM Edit Modal */}
      {showBPMEditModal && selectedBPMRequest && (
        <BPMEditModal
          request={selectedBPMRequest}
          onClose={() => {
            setShowBPMEditModal(false)
            setSelectedBPMRequest(null)
          }}
          onSave={handleSaveBPM}
        />
      )}

      {/* Request Info Modal */}
      {showInfoModal && selectedInfoRequest && (
        <RequestInfoModal
          request={selectedInfoRequest}
          requester={getRequester(selectedInfoRequest)}
          voters={getVoters(selectedInfoRequest.id)}
          onClose={() => {
            setShowInfoModal(false)
            setSelectedInfoRequest(null)
          }}
          getTimeAgo={getTimeAgo}
        />
      )}
    </div>
  )
}

// Request Card Component
function RequestCard({
  request,
  onAccept,
  onReject,
  onRefreshMetadata,
  getBPMColor,
  getBPMLabel,
  getTimeAgo,
  language,
  onEditBPM,
  onShowInfo,
}: {
  request: Request & { user?: any }
  onAccept: () => void
  onReject: () => void
  onRefreshMetadata: () => void
  getBPMColor: (bpm?: number) => string
  getBPMLabel: (bpm?: number) => string
  getTimeAgo: (date: string) => string
  language: Language
  onEditBPM: (request: Request) => void
  onShowInfo: (request: Request) => void
}) {
  const [showUserInfo, setShowUserInfo] = useState(false)

  const getStatusBadge = () => {
    switch (request.status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-yellow-100 text-yellow-700 text-sm font-medium">
            <Clock className="w-3.5 h-3.5" />
{t('djDashboard', 'pending', language)}
          </span>
        )
      case 'accepted':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 text-green-700 text-sm font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
{t('djDashboard', 'accepted', language)}
          </span>
        )
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-100 text-red-700 text-sm font-medium">
            <XCircle className="w-3.5 h-3.5" />
{t('djDashboard', 'rejected', language)}
          </span>
        )
    }
  }

  return (
    <Card className="backdrop-blur-xl theme-card-enhanced shadow-lg">
      <CardContent className="pt-4 pb-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-bold theme-text-high-contrast text-lg">{request.title}</h3>
              
              {/* Spotify Preview Button */}
              {request.spotify_url && (
                <a
                  href={request.spotify_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 hover:bg-green-100 rounded-full transition-colors group"
                  title="Preview on Spotify"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Play className="w-3.5 h-3.5 text-green-600 group-hover:text-green-700" fill="currentColor" />
                </a>
              )}
            </div>
            
            <div className="flex items-center gap-2 mt-1">
              <p className="text-sm theme-text-medium-contrast">{request.artist}</p>
              
              {/* Vote Count Badge - Prominent */}
              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm ${
                request.vote_count > 10 
                  ? 'bg-gradient-to-r from-orange-400 to-red-500 text-white animate-pulse' 
                  : request.vote_count > 5
                  ? 'bg-orange-100 text-orange-700 border border-orange-200'
                  : 'bg-gray-100 text-gray-700 border border-gray-200'
              }`}>
                <Flame className="w-3.5 h-3.5" fill={request.vote_count > 10 ? "currentColor" : "none"} />
                {request.vote_count} {request.vote_count === 1 ? 'vote' : 'votes'}
              </span>
              
              {/* Requester Icon (hover to see name) */}
              {request.user && (
                <div className="relative group">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-purple-50 text-purple-700 border border-purple-100 hover:bg-purple-100 transition-colors cursor-help">
                    <UsersIcon className="w-3.5 h-3.5" />
                  </span>
                  {/* Hover tooltip */}
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 px-3 py-1.5 bg-gray-800 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-20">
                    <div className="font-semibold">{getUserDisplayName(request.user)}</div>
                    <div className="text-gray-300 text-[10px]">{request.user.email}</div>
                    {/* Arrow */}
                    <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-800" />
                  </div>
                </div>
              )}

              {/* Info Icon (click to see full details) */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onShowInfo(request)
                }}
                className="p-1.5 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-600 transition-colors"
                title="View request details"
              >
                <Info className="w-4 h-4" />
              </button>
            </div>
          </div>
          {getStatusBadge()}
        </div>

        {/* Metadata */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {request.bpm ? (
            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-bold ${getBPMColor(request.bpm)}`}>
              {request.bpm} BPM • {getBPMLabel(request.bpm)}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onEditBPM(request)
                }}
                className="ml-1 p-0.5 hover:bg-white/20 rounded transition-colors"
                title="Edit BPM"
              >
                <Edit3 className="w-3 h-3" />
              </button>
            </span>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onEditBPM(request)
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition-colors"
              title="Add BPM"
            >
              <Plus className="w-3 h-3" />
              Add BPM
            </button>
          )}
          {request.bpm && request.bpm_source === 'dj_manual' && (
            <span className="px-2 py-1 rounded-md bg-blue-100 text-blue-700 text-xs font-medium">
              ✏️ Manual
            </span>
          )}
          {request.genre && (
            <span className="px-2 py-1 rounded-md bg-purple-100 text-purple-700 text-xs font-medium">
              🎵 {request.genre}
            </span>
          )}
          {request.year && (
            <span className="px-2 py-1 rounded-md bg-blue-100 text-blue-700 text-xs font-medium">
              📅 {request.year}
            </span>
          )}
          {request.album && (
            <span className="px-2 py-1 rounded-md bg-gray-100 text-gray-700 text-xs">
              💿 {request.album}
            </span>
          )}
          {request.metadata_status === 'found' && (
            <span className="px-2 py-1 rounded-md bg-green-100 text-green-700 text-xs font-medium">
              ✓ Spotify
            </span>
          )}
          {request.metadata_status === 'openai_fallback' && (
            <span className="px-2 py-1 rounded-md bg-blue-100 text-blue-700 text-xs font-medium">
              🤖 OpenAI
            </span>
          )}
          {request.metadata_status === 'none' && (
            <span className="px-2 py-1 rounded-md bg-yellow-100 text-yellow-700 text-xs font-medium">
              ⚠️ No metadata
            </span>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation()
              onRefreshMetadata()
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/60 hover:bg-white text-gray-700 text-xs font-medium transition-colors"
            title="Refresh metadata from Spotify"
          >
            <RotateCw className="w-3 h-3" />
            Refresh
          </button>
        </div>

        {/* Note */}
        {request.note && (
          <p className="text-sm text-gray-700 italic mb-3 p-2 bg-white/40 rounded">
            "{request.note}"
          </p>
        )}

        {/* Time */}
        <p className="text-xs text-gray-500 mb-3">{getTimeAgo(request.created_at)}</p>

        {/* Actions */}
        {request.status === 'pending' && (
          <div className="flex gap-2">
            <Button
              onClick={onAccept}
              className="flex-1 bg-green-500 hover:bg-green-600 text-white"
            >
              <CheckCircle2 className="w-4 h-4 mr-1" />
              Accept
            </Button>
            <Button
              onClick={onReject}
              variant="outline"
              className="flex-1 border-red-300 text-red-600 hover:bg-red-50"
            >
              <XCircle className="w-4 h-4 mr-1" />
              Reject
            </Button>
          </div>
        )}

        {request.status === 'rejected' && request.decision_note && (
          <p className="text-sm text-red-600 mt-2">
            <strong>Reason:</strong> {request.decision_note}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

// Metadata Result Modal Component
function MetadataResultModal({ result, onClose }: { result: any; onClose: () => void }) {
  if (!result) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={onClose}>
      <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <CardContent className="pt-6">
          <div className="flex items-start justify-between mb-4">
            <h3 className="text-xl sm:text-2xl font-bold theme-text-high-contrast">
              {result.success ? '✅ Metadata Found!' : '❌ Metadata Not Found'}
            </h3>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Searched For */}
          <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-semibold text-blue-900 mb-2">🔍 Searched For:</h4>
            <p className="text-blue-800">
              <strong>Title:</strong> {result.searchedFor.title}
            </p>
            <p className="text-blue-800">
              <strong>Artist:</strong> {result.searchedFor.artist}
            </p>
          </div>

          {result.success && result.metadata ? (
            <>
              {/* Found Results */}
              <div className="mb-4 p-4 bg-green-50 rounded-lg border border-green-200">
                <h4 className="font-semibold text-green-900 mb-3">✨ Found on Spotify:</h4>
                
                <div className="space-y-2">
                  <p className="text-green-800">
                    <strong>Title:</strong> {result.metadata.title}
                  </p>
                  <p className="text-green-800">
                    <strong>Artist:</strong> {result.metadata.artist}
                  </p>
                  {result.metadata.album && (
                    <p className="text-green-800">
                      <strong>Album:</strong> {result.metadata.album}
                    </p>
                  )}
                  {result.metadata.year && (
                    <p className="text-green-800">
                      <strong>Year:</strong> {result.metadata.year}
                    </p>
                  )}
                  {result.metadata.genre && (
                    <p className="text-green-800">
                      <strong>Genre:</strong> {result.metadata.genre}
                    </p>
                  )}
                </div>

                {/* BPM Info */}
                {result.metadata.bpm && (
                  <div className="mt-3 pt-3 border-t border-green-200">
                    <div className="flex items-center gap-2 mb-2">
                      <p className="text-green-900 font-semibold">
                        🎵 BPM: {result.metadata.bpm} {result.metadata.confidence && `(${result.metadata.confidence} confidence)`}
                      </p>
                      {result.metadata.source === 'openai' && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                          🤖 OpenAI
                        </span>
                      )}
                    </div>
                    {result.metadata.reasoning && (
                      <p className="text-green-800 text-sm italic mb-2">
                        "{result.metadata.reasoning}"
                      </p>
                    )}
                    {result.metadata.energy && (
                      <p className="text-green-800 text-sm">
                        Energy: {Math.round(result.metadata.energy * 100)}% • 
                        Danceability: {Math.round((result.metadata.danceability || 0) * 100)}%
                      </p>
                    )}
                  </div>
                )}

                {/* Spotify Link */}
                {result.metadata.spotify_url && (
                  <div className="mt-3">
                    <a
                      href={result.metadata.spotify_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
                    >
                      <Play className="w-4 h-4" fill="currentColor" />
                      Preview on Spotify
                    </a>
                  </div>
                )}
              </div>

              {/* Album Art */}
              {result.metadata.cover_url && (
                <div className="mb-4">
                  <img
                    src={result.metadata.cover_url}
                    alt="Album cover"
                    className="w-48 h-48 rounded-lg shadow-lg mx-auto"
                  />
                </div>
              )}
            </>
          ) : (
            /* Not Found */
            <div className="mb-4 p-4 bg-red-50 rounded-lg border border-red-200">
              <h4 className="font-semibold text-red-900 mb-2">😔 No Results Found</h4>
              <p className="text-red-800 mb-3">
                {result.error || 'Could not find this song on Spotify or OpenAI'}
              </p>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
                <p className="font-semibold mb-1">💡 Tips:</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>Check if the song title and artist are spelled correctly</li>
                  <li>Try searching with just the main artist name</li>
                  <li>Some very new or very old songs might not be available</li>
                  <li>Live versions or remixes might need specific keywords</li>
                  <li>We tried both Spotify and OpenAI - this song might not be in any database</li>
                </ul>
              </div>
            </div>
          )}

          {/* Close Button */}
          <div className="flex justify-end">
            <Button onClick={onClose} className="bg-gray-600 hover:bg-gray-700">
              Close
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// Request Info Modal Component
function RequestInfoModal({ 
  request, 
  requester, 
  voters, 
  onClose,
  getTimeAgo
}: { 
  request: Request | null
  requester: any
  voters: any[]
  onClose: () => void
  getTimeAgo: (date: string) => string
}) {
  if (!request) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-50" 
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full max-h-[80vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Request Details
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Song Info */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {request.title}
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                by {request.artist}
              </p>
              
              {/* Metadata */}
              <div className="flex flex-wrap gap-2 mb-4">
                {request.bpm && (
                  <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-md text-xs">
                    {request.bpm} BPM
                  </span>
                )}
                {request.genre && (
                  <span className="px-2 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 rounded-md text-xs">
                    {request.genre}
                  </span>
                )}
                {request.year && (
                  <span className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-md text-xs">
                    {request.year}
                  </span>
                )}
                {request.bpm_source === 'dj_manual' && (
                  <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-md text-xs">
                    ✏️ Manual BPM
                  </span>
                )}
              </div>
            </div>

            {/* Requester Info */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Requested by:
              </h4>
              <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white text-lg">
                  {requester?.avatar_emoji || '🎵'}
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {getUserDisplayName(requester)}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {requester?.email}
                  </p>
                </div>
              </div>
            </div>

            {/* Voters Info */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Voted by ({voters.length}):
              </h4>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {voters.length > 0 ? (
                  voters.map((voter, index) => (
                    <div key={voter.id || index} className="flex items-center gap-3 p-2 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div className="w-8 h-8 bg-gradient-to-br from-pink-500 to-red-500 rounded-full flex items-center justify-center text-white text-sm">
                        {voter?.avatar_emoji || '❤️'}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">
                          {getUserDisplayName(voter)}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {voter?.email}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 text-sm italic">
                    No votes yet
                  </p>
                )}
              </div>
            </div>

            {/* Note */}
            {request.note && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Note:
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                  "{request.note}"
                </p>
              </div>
            )}

            {/* Timestamp */}
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Requested {getTimeAgo(request.created_at)}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

// BPM Edit Modal Component
function BPMEditModal({ 
  request, 
  onClose, 
  onSave 
}: { 
  request: Request | null
  onClose: () => void
  onSave: (requestId: string, bpm: number) => void
}) {
  const [bpm, setBpm] = useState(request?.bpm?.toString() || '')
  const [isSaving, setIsSaving] = useState(false)

  const handleSave = async () => {
    const bpmNumber = parseInt(bpm.toString())
    if (bpmNumber > 0 && bpmNumber < 300 && request) {
      setIsSaving(true)
      await onSave(request.id, bpmNumber)
      setIsSaving(false)
      onClose()
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave()
    }
  }

  if (!request) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-50" 
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-sm w-full">
          <div className="p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Edit BPM
            </h3>
            
            <div className="space-y-4">
              {/* Song Info */}
              <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <p className="font-medium text-gray-900 dark:text-white text-sm">
                  {request.title}
                </p>
                <p className="text-gray-600 dark:text-gray-300 text-xs">
                  by {request.artist}
                </p>
              </div>

              {/* BPM Input */}
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  BPM (Beats Per Minute)
                </label>
                <input
                  type="number"
                  value={bpm}
                  onChange={(e) => setBpm(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., 128"
                  min="1"
                  max="300"
                  autoFocus
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Enter BPM between 1-300
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  disabled={isSaving || !bpm || parseInt(bpm) < 1 || parseInt(bpm) > 300}
                  className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isSaving ? 'Saving...' : 'Save BPM'}
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-md transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}


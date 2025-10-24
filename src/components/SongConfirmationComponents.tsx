/**
 * Song Confirmation Components
 * Enhanced UI for DJ song confirmation with smart suggestions
 */

import React, { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  Music, CheckCircle2, XCircle, User, Play, Clock, 
  TrendingUp, Info, Sparkles
} from 'lucide-react'
import type { SongMatch } from '@/services/songMatchingService'
import { getConfidenceLevel, getConfidenceLevelProperties } from '@/services/songMatchingService'

export interface SongConfirmationCardProps {
  match: SongMatch
  originalInput: {
    title: string
    artist: string
  }
  onAccept: (match: SongMatch) => void
  onReject: (match: SongMatch) => void
  onAskUser: (match: SongMatch) => void
  onPreview: (match: SongMatch) => void
  onSkip: (match: SongMatch) => void
  showPreview?: boolean
  showBPMInfo?: boolean
  compact?: boolean
}

export function SongConfirmationCard({
  match,
  originalInput,
  onAccept,
  onReject,
  onAskUser,
  onPreview,
  onSkip,
  showPreview = true,
  showBPMInfo = true,
  compact = false
}: SongConfirmationCardProps) {
  const [isPreviewing, setIsPreviewing] = useState(false)
  const confidenceLevel = getConfidenceLevel(match.confidence)
  const confidenceProps = getConfidenceLevelProperties(confidenceLevel)

  const handlePreview = () => {
    setIsPreviewing(true)
    onPreview(match)
    setTimeout(() => setIsPreviewing(false), 2000)
  }

  if (compact) {
    return (
      <div className="bg-white rounded-lg p-3 border border-gray-200 hover:border-purple-300 transition-colors">
        <div className="flex items-center gap-3">
          {match.albumArt && (
            <img 
              src={match.albumArt} 
              alt="Album cover" 
              className="w-12 h-12 rounded object-cover"
            />
          )}
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-gray-800 truncate">
              {match.title}
            </h4>
            <p className="text-sm text-gray-600 truncate">
              {match.artist}
            </p>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-xs font-medium ${confidenceProps.color}`}>
                {confidenceProps.icon} {Math.round(match.confidence)}%
              </span>
              <span className="text-xs text-gray-500">
                {match.source}
              </span>
            </div>
          </div>
          <div className="flex gap-1">
            <Button size="sm" onClick={() => onAccept(match)} className="h-8 px-2">
              <CheckCircle2 className="w-3 h-3" />
            </Button>
            <Button size="sm" variant="outline" onClick={() => onReject(match)} className="h-8 px-2">
              <XCircle className="w-3 h-3" />
            </Button>
            <Button size="sm" variant="outline" onClick={() => onAskUser(match)} className="h-8 px-2">
              <User className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Card className="bg-white border border-gray-200 hover:border-purple-300 transition-colors">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          {/* Album Art */}
          {match.albumArt && (
            <div className="flex-shrink-0">
              <img 
                src={match.albumArt} 
                alt="Album cover" 
                className="w-20 h-20 rounded-lg object-cover shadow-sm"
              />
            </div>
          )}

          {/* Song Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-gray-800 text-lg leading-tight">
                  {match.title}
                </h3>
                <p className="text-gray-600 font-medium">
                  {match.artist}
                </p>
                
                {/* Metadata */}
                <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-500">
                  {match.year && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {match.year}
                    </span>
                  )}
                  {showBPMInfo && match.bpm && (
                    <span className="flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      {match.bpm} BPM
                    </span>
                  )}
                  {match.genre && (
                    <span className="flex items-center gap-1">
                      <Music className="w-3 h-3" />
                      {match.genre}
                    </span>
                  )}
                  {match.requestCount && (
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Requested {match.requestCount} times
                    </span>
                  )}
                </div>
              </div>

              {/* Confidence Score */}
              <div className="flex-shrink-0">
                <div className={`px-3 py-1 rounded-full text-sm font-bold ${confidenceProps.color} bg-gray-50`}>
                  {confidenceProps.icon} {Math.round(match.confidence)}%
                </div>
                <p className="text-xs text-gray-500 mt-1 text-center">
                  {match.source}
                </p>
              </div>
            </div>

            {/* Original Input Comparison */}
            <div className="mt-3 p-2 bg-gray-50 rounded text-sm">
              <p className="text-gray-600">
                <span className="font-medium">User requested:</span> "{originalInput.title}" - "{originalInput.artist}"
              </p>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-2 mt-4">
              <Button 
                onClick={() => onAccept(match)}
                className="bg-green-500 hover:bg-green-600 text-white"
                size="sm"
              >
                <CheckCircle2 className="w-4 h-4 mr-1" />
                Accept
              </Button>
              
              <Button 
                onClick={() => onReject(match)}
                variant="outline"
                className="border-red-300 text-red-600 hover:bg-red-50"
                size="sm"
              >
                <XCircle className="w-4 h-4 mr-1" />
                Try Online
              </Button>
              
              <Button 
                onClick={() => onAskUser(match)}
                variant="outline"
                className="border-blue-300 text-blue-600 hover:bg-blue-50"
                size="sm"
              >
                <User className="w-4 h-4 mr-1" />
                Ask User
              </Button>
              
              {showPreview && match.spotifyUrl && (
                <Button 
                  onClick={handlePreview}
                  variant="outline"
                  className="border-green-300 text-green-600 hover:bg-green-50"
                  size="sm"
                  disabled={isPreviewing}
                >
                  <Play className="w-4 h-4 mr-1" />
                  {isPreviewing ? 'Previewing...' : 'Preview'}
                </Button>
              )}
              
              <Button 
                onClick={() => onSkip(match)}
                variant="outline"
                className="border-gray-300 text-gray-600 hover:bg-gray-50"
                size="sm"
              >
                Skip
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export interface BatchConfirmationModalProps {
  isOpen: boolean
  onClose: () => void
  confirmations: Array<{
    id: string
    match: SongMatch
    originalInput: { title: string; artist: string }
  }>
  onAcceptAll: () => void
  onAcceptSelected: (ids: string[]) => void
  onRejectAll: () => void
  onReviewEach: () => void
}

export function BatchConfirmationModal({
  isOpen,
  onClose,
  confirmations,
  onAcceptAll,
  onAcceptSelected,
  onRejectAll,
  onReviewEach
}: BatchConfirmationModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  useEffect(() => {
    if (isOpen) {
      setSelectedIds([])
    }
  }, [isOpen])

  const handleSelectAll = () => {
    setSelectedIds(confirmations.map(c => c.id))
  }

  const handleSelectNone = () => {
    setSelectedIds([])
  }

  const handleToggleSelection = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) 
        ? prev.filter(i => i !== id)
        : [...prev, id]
    )
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <Card className="backdrop-blur-xl bg-white/90 border-white/60 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h3 className="text-2xl font-bold text-gray-800">
                🎵 Batch Song Confirmation
              </h3>
              <p className="text-gray-600 mt-1">
                {confirmations.length} songs need confirmation
              </p>
            </div>
            <Button onClick={onClose} variant="outline" size="sm">
              ✕
            </Button>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <Button 
              onClick={onAcceptAll}
              className="bg-green-500 hover:bg-green-600 text-white"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Accept All
            </Button>
            
            <Button 
              onClick={() => onAcceptSelected(selectedIds)}
              disabled={selectedIds.length === 0}
              className="bg-blue-500 hover:bg-blue-600 text-white"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Accept Selected ({selectedIds.length})
            </Button>
            
            <Button 
              onClick={onRejectAll}
              variant="outline"
              className="border-red-300 text-red-600 hover:bg-red-50"
            >
              <XCircle className="w-4 h-4 mr-2" />
              Try All Online
            </Button>
            
            <Button 
              onClick={onReviewEach}
              variant="outline"
              className="border-purple-300 text-purple-600 hover:bg-purple-50"
            >
              <Info className="w-4 h-4 mr-2" />
              Review Each
            </Button>
          </div>

          {/* Selection Controls */}
          <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-lg">
            <Button onClick={handleSelectAll} size="sm" variant="outline">
              Select All
            </Button>
            <Button onClick={handleSelectNone} size="sm" variant="outline">
              Select None
            </Button>
            <span className="text-sm text-gray-600">
              {selectedIds.length} of {confirmations.length} selected
            </span>
          </div>

          {/* Confirmation List */}
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {confirmations.map((confirmation) => (
              <div key={confirmation.id} className="flex items-center gap-3 p-3 bg-white rounded-lg border">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(confirmation.id)}
                  onChange={() => handleToggleSelection(confirmation.id)}
                  className="w-4 h-4 text-purple-600 rounded"
                />
                
                {confirmation.match.albumArt && (
                  <img 
                    src={confirmation.match.albumArt} 
                    alt="Album cover" 
                    className="w-12 h-12 rounded object-cover"
                  />
                )}
                
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-gray-800 truncate">
                    {confirmation.match.title}
                  </h4>
                  <p className="text-sm text-gray-600 truncate">
                    {confirmation.match.artist}
                  </p>
                  <p className="text-xs text-gray-500">
                    User: "{confirmation.originalInput.title}" - "{confirmation.originalInput.artist}"
                  </p>
                </div>
                
                <div className="flex-shrink-0 text-right">
                  <div className={`text-sm font-bold ${getConfidenceLevelProperties(getConfidenceLevel(confirmation.match.confidence)).color}`}>
                    {Math.round(confirmation.match.confidence)}%
                  </div>
                  <div className="text-xs text-gray-500">
                    {confirmation.match.source}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

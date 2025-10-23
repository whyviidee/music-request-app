import { Music2, Check, X, RotateCw, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface DJRequestRowProps {
  id: string
  title: string
  artist: string
  coverUrl?: string
  bpm?: number
  genre?: string
  timeAgo: string
  status: 'pending' | 'accepted' | 'rejected'
  metadataSource?: 'spotify' | 'partial' | 'estimated'
  onAccept: (id: string) => void
  onReject: (id: string) => void
  onRefreshMetadata: (id: string) => void
  isRefreshing?: boolean
}

export function DJRequestRow({
  id,
  title,
  artist,
  coverUrl,
  bpm,
  genre,
  timeAgo,
  status,
  metadataSource = 'estimated',
  onAccept,
  onReject,
  onRefreshMetadata,
  isRefreshing = false,
}: DJRequestRowProps) {
  const metadataIndicator = {
    spotify: { color: 'bg-success', label: 'Verified' },
    partial: { color: 'bg-warning', label: 'Partial' },
    estimated: { color: 'bg-muted-foreground', label: 'Estimated' },
  }

  return (
    <tr
      className={cn(
        'border-b transition-colors hover:bg-muted/50',
        status === 'accepted' && 'bg-success/5',
        status === 'rejected' && 'bg-destructive/5'
      )}
    >
      {/* Cover */}
      <td className="p-3">
        <div className="w-10 h-10 rounded overflow-hidden bg-muted">
          {coverUrl ? (
            <img src={coverUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Music2 className="w-4 h-4 text-muted-foreground" />
            </div>
          )}
        </div>
      </td>

      {/* Title */}
      <td className="p-3">
        <span className="text-sm font-medium">{title}</span>
      </td>

      {/* Artist */}
      <td className="p-3">
        <span className="text-sm text-muted-foreground">{artist}</span>
      </td>

      {/* BPM */}
      <td className="p-3">
        {bpm ? (
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono">{bpm}</span>
            <div
              className={cn(
                'w-2 h-2 rounded-full',
                metadataIndicator[metadataSource].color
              )}
              title={metadataIndicator[metadataSource].label}
            />
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </td>

      {/* Genre */}
      <td className="p-3">
        <span className="text-sm text-muted-foreground">{genre || '—'}</span>
      </td>

      {/* Time */}
      <td className="p-3">
        <span className="text-xs text-muted-foreground">{timeAgo}</span>
      </td>

      {/* Status */}
      <td className="p-3">
        <span
          className={cn(
            'inline-flex items-center px-2 py-0.5 rounded-sm text-2xs font-medium uppercase tracking-wide',
            status === 'pending' && 'bg-warning/10 text-warning',
            status === 'accepted' && 'bg-success/10 text-success',
            status === 'rejected' && 'bg-destructive/10 text-destructive'
          )}
        >
          {status}
        </span>
      </td>

      {/* Actions */}
      <td className="p-3">
        <div className="flex items-center gap-1">
          {status === 'pending' && (
            <>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-success hover:bg-success/10"
                onClick={() => onAccept(id)}
                aria-label="Accept request"
              >
                <Check className="w-4 h-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                onClick={() => onReject(id)}
                aria-label="Reject request"
              >
                <X className="w-4 h-4" />
              </Button>
            </>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={() => onRefreshMetadata(id)}
            disabled={isRefreshing}
            aria-label="Refresh metadata"
          >
            {isRefreshing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RotateCw className="w-4 h-4" />
            )}
          </Button>
        </div>
      </td>
    </tr>
  )
}

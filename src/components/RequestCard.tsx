// New design system version - replaces old RequestCard.tsx
import { Music2, Clock, Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'

type RequestStatus = 'pending' | 'accepted' | 'rejected'

interface RequestCardProps {
  title: string
  artist: string
  album?: string
  coverUrl?: string
  bpm?: number
  genre?: string
  status: RequestStatus
  metadataSource?: 'spotify' | 'partial' | 'estimated'
  timeAgo: string
  className?: string
}

export function RequestCard({
  title,
  artist,
  album,
  coverUrl,
  bpm,
  genre,
  status,
  metadataSource = 'estimated',
  timeAgo,
  className,
}: RequestCardProps) {
  const statusConfig = {
    pending: {
      icon: Clock,
      label: 'Pending',
      className: 'bg-warning/10 text-warning',
    },
    accepted: {
      icon: Check,
      label: 'Accepted',
      className: 'bg-success/10 text-success',
    },
    rejected: {
      icon: X,
      label: 'Rejected',
      className: 'bg-destructive/10 text-destructive',
    },
  }

  const metadataColor = {
    spotify: 'text-success',
    partial: 'text-warning',
    estimated: 'text-muted-foreground',
  }

  const StatusIcon = statusConfig[status].icon

  return (
    <article
      className={cn(
        'flex gap-3 p-3 rounded-lg bg-card border border-border',
        'transition-colors hover:border-[hsl(var(--border-hover))]',
        className
      )}
    >
      {/* Album Art */}
      <div className="w-12 h-12 rounded overflow-hidden bg-muted flex-shrink-0">
        {coverUrl ? (
          <img src={coverUrl} alt={`${title} album art`} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Music2 className="w-5 h-5 text-muted-foreground" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-medium truncate">{title}</h3>
        <p className="text-xs text-muted-foreground truncate">{artist}</p>

        {/* Metadata badges */}
        <div className="flex items-center gap-2 mt-1">
          {album && (
            <span className="text-xs text-muted-foreground truncate">{album}</span>
          )}
          {bpm && (
            <span
              className={cn(
                'inline-flex items-center px-1.5 py-0.5 rounded-sm',
                'text-2xs font-mono font-medium bg-muted',
                metadataColor[metadataSource]
              )}
            >
              {bpm} BPM
            </span>
          )}
          {genre && (
            <span className="text-xs text-muted-foreground">{genre}</span>
          )}
        </div>

        {/* Time */}
        <p className="text-xs text-muted-foreground mt-1">{timeAgo}</p>
      </div>

      {/* Status chip */}
      <div className="flex-shrink-0">
        <span
          className={cn(
            'inline-flex items-center gap-1 px-2 py-1 rounded-sm text-2xs font-medium',
            statusConfig[status].className
          )}
        >
          <StatusIcon className="w-3 h-3" />
          {statusConfig[status].label}
        </span>
      </div>
    </article>
  )
}

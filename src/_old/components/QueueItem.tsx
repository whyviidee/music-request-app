
interface QueueItemProps {
  request: {
    id: string;
    title: string;
    artist: string;
    bpm?: number;
    key?: string;
    energy?: number;
    danceability?: number;
    status: 'accepted' | 'playing' | 'played';
    created_at: string;
    user_name?: string;
  };
  index: number;
  onRemove: (id: string) => void;
  onMarkPlaying: (id: string) => void;
  onMarkPlayed: (id: string) => void;
  isDragging?: boolean;
  dragHandleProps?: any;
}

export function QueueItem({
  request,
  index,
  onRemove,
  onMarkPlaying,
  onMarkPlayed,
  isDragging = false,
  dragHandleProps,
}: QueueItemProps) {
  const statusStyles = {
    accepted: 'border-primary-500/20 bg-primary-500/10 text-primary-100',
    playing: 'border-emerald-400/30 bg-emerald-500/15 text-emerald-100',
    played: 'border-slate-400/25 bg-slate-400/10 text-slate-200',
  } as const;

  const statusLabel = {
    accepted: 'Queued',
    playing: 'Now Playing',
    played: 'Played',
  } as const;

  return (
    <div
      className={`mb-3 overflow-hidden rounded-3xl bg-white/[0.08] p-4 transition-all duration-300 ${
        isDragging ? 'scale-95 opacity-60' : 'hover:-translate-y-0.5 hover:bg-white/12'
      } ${request.status === 'playing' ? 'shadow-glow' : ''}`}
      style={{ border: '1px solid rgba(32, 52, 96, 0.3)' }}
      {...dragHandleProps}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
        <div className="flex items-center gap-4">
          <div className="flex flex-col gap-1 text-slate-500">
            <span className="h-1 w-1 rounded-full bg-current" />
            <span className="h-1 w-1 rounded-full bg-current" />
            <span className="h-1 w-1 rounded-full bg-current" />
            <span className="h-1 w-1 rounded-full bg-current" />
          </div>
          <div
            className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.1] text-lg font-semibold text-slate-100"
            style={{ border: '1px solid rgba(36, 58, 108, 0.32)' }}
          >
            {request.status === 'playing' ? (
              <span className="animate-pulse-slow text-emerald-200">▶</span>
            ) : (
              index + 1
            )}
            <div
              className={`absolute inset-0 rounded-2xl border ${statusStyles[request.status]} opacity-25`}
            />
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-semibold text-slate-50">{request.title}</h3>
            <span
              className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.36em] ${statusStyles[request.status]}`}
            >
              {statusLabel[request.status]}
            </span>
          </div>
          <p className="truncate text-sm font-medium text-slate-300">{request.artist}</p>
          {request.user_name && (
            <p className="text-xs text-slate-500">Requested by {request.user_name}</p>
          )}
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-3">
          <div className="flex items-center gap-4 text-xs text-slate-300">
            {request.bpm && (
              <div className="text-center">
                <p className="text-sm font-semibold text-slate-50">{request.bpm}</p>
                <p className="uppercase tracking-[0.3em] text-slate-500">BPM</p>
              </div>
            )}
            {request.key && (
              <div className="text-center">
                <p className="text-sm font-semibold text-slate-50">{request.key}</p>
                <p className="uppercase tracking-[0.3em] text-slate-500">Key</p>
              </div>
            )}
            {request.energy && (
              <div className="text-center">
                <p className="text-sm font-semibold text-slate-50">
                  {Math.round(request.energy * 100)}%
                </p>
                <p className="uppercase tracking-[0.3em] text-slate-500">Energy</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {request.status === 'accepted' && (
              <>
                <button
                  onClick={() => onMarkPlaying(request.id)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-100 transition hover:border-emerald-400/60 hover:text-emerald-50"
                  title="Mark as Playing"
                >
                  ▶
                </button>
                <button
                  onClick={() => onRemove(request.id)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-400/40 bg-rose-500/15 text-rose-100 transition hover:border-rose-400/60 hover:text-rose-50"
                  title="Remove from queue"
                >
                  ✕
                </button>
              </>
            )}

            {request.status === 'playing' && (
              <button
                onClick={() => onMarkPlayed(request.id)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary-500/45 bg-primary-500/15 text-primary-100 transition hover:border-primary-500/60 hover:text-primary-50"
                title="Mark as Played"
              >
                ✓
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

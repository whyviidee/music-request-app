import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, db } from '../lib/instant';

export function JoinEventPage() {
  const { qrSlug } = useParams<{ qrSlug: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const { data: eventsData } = useQuery({ events: {} } as any);

  const event = useMemo(
    () => eventsData?.events?.find((e: any) => e.qr_slug === qrSlug),
    [eventsData?.events, qrSlug]
  );

  useEffect(() => {
    if (!eventsData) return;
    setStatus(event ? 'ready' : 'error');
  }, [event, eventsData]);

  if (status === 'loading') {
    return (
      <div className="mx-auto mt-16 max-w-xl">
        <div className="premium-card text-center">
          <div className="loading-spinner mx-auto" />
          <p className="mt-4 text-sm text-slate-300">Checking the QR code…</p>
        </div>
      </div>
    );
  }

  if (status === 'error' || !event) {
    return (
      <div className="mx-auto mt-16 max-w-xl">
        <div className="premium-card text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/15 text-2xl text-rose-200">
            ✖
          </div>
          <h1 className="text-xl font-semibold text-slate-50">Event not found</h1>
          <p className="mt-2 text-sm text-slate-300">
            This QR code might be invalid or the event has been closed.
          </p>
          <button onClick={() => navigate('/events')} className="btn-primary mx-auto mt-6">
            Return to events
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-8 max-w-2xl space-y-8">
      <div
        className="rounded-3xl bg-white/[0.08] p-6 sm:p-8 text-center shadow-[0_28px_48px_rgba(3,7,18,0.45)]"
        style={{ border: '1px solid rgba(32, 52, 96, 0.32)' }}
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-500/20 text-3xl">
          🎉
        </div>
        <h1 className="mt-4 text-3xl font-semibold text-slate-50">{event.name}</h1>
        <p className="mt-2 text-sm text-slate-300">
          Join the party and send your favourite tracks to the DJ.
        </p>
      </div>

      <div
        className="grid gap-4 rounded-3xl bg-white/[0.08] p-6 sm:grid-cols-3 sm:p-8 shadow-[0_24px_44px_rgba(3,7,18,0.45)]"
        style={{ border: '1px solid rgba(32, 52, 96, 0.32)' }}
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">Venue</p>
          <p className="mt-2 text-lg font-semibold text-slate-50">{event.venue}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">Date</p>
          <p className="mt-2 text-lg font-semibold text-slate-50">
            {new Date(event.starts_at).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">Time</p>
          <p className="mt-2 text-lg font-semibold text-slate-50">
            {new Date(event.starts_at).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
      </div>

      <div className="premium-card text-center">
        <h2 className="text-xl font-semibold text-slate-50">Step inside</h2>
        <p className="mt-2 text-sm text-slate-300">
          You&apos;ll be redirected to the request deck to drop your favourite tracks.
        </p>
        <button
          onClick={() => navigate(`/events/${event.id}/requests`)}
          className="btn-primary mx-auto mt-6"
        >
          Enter event
        </button>
      </div>
    </div>
  );
}


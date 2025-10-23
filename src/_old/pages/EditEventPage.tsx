import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, db } from '../lib/instant';

interface EventFormState {
  name: string;
  venue: string;
  starts_at: string;
  description: string;
  qr_slug: string;
}

export function EditEventPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { user } = db.useAuth();
  const [formData, setFormData] = useState<EventFormState>({
    name: '',
    venue: '',
    starts_at: '',
    description: '',
    qr_slug: '',
  });
  const [isSaving, setIsSaving] = useState(false);

  const { data: eventData, isLoading: isEventLoading } = useQuery({
    events: {
      $: {
        where: {
          id: eventId || '',
        },
      },
    },
  } as any);

  const { data: userData } = useQuery({
    users: {
      $: {
        where: {
          id: user?.id || '',
        },
      },
    },
  } as any);

  const currentUser = userData?.users?.[0];
  const isDJ = useMemo(
    () => currentUser?.role === 'dj' || currentUser?.role === 'admin',
    [currentUser?.role]
  );

  const event = eventData?.events?.[0];

  useEffect(() => {
    if (event) {
      setFormData({
        name: event.name || '',
        venue: event.venue || '',
        starts_at: event.starts_at ? new Date(event.starts_at).toISOString().slice(0, 16) : '',
        description: event.description || '',
        qr_slug: event.qr_slug || '',
      });
    }
  }, [event]);

  const handleChange = (field: keyof EventFormState, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId || !user?.id) return;

    setIsSaving(true);
    try {
      await db.transact([
        (db.tx as any).events[eventId].update({
          name: formData.name,
          venue: formData.venue,
          starts_at: new Date(formData.starts_at).toISOString(),
          description: formData.description,
          qr_slug: formData.qr_slug,
          updated_at: new Date().toISOString(),
        }),
      ]);
      navigate('/events');
    } catch (error) {
      console.error('Failed to update event:', error);
      alert('Failed to update event. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!eventId || !user?.id) return;
    if (!window.confirm('Are you sure you want to delete this event? This action cannot be undone.')) {
      return;
    }

    setIsSaving(true);
    try {
      await db.transact([(db.tx as any).events[eventId].delete()]);
      navigate('/events');
    } catch (error) {
      console.error('Failed to delete event:', error);
      alert('Failed to delete event. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isDJ) {
    return (
      <div className="mx-auto mt-16 max-w-xl">
        <div className="premium-card text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.12] text-2xl">
            ⛔
          </div>
          <h1 className="text-xl font-semibold text-slate-50">DJ access required</h1>
          <p className="mt-2 text-sm text-slate-300">
            Only DJs and admins can edit event details. Switch to a DJ role to continue.
          </p>
          <button onClick={() => navigate('/events')} className="btn-primary mx-auto mt-6">
            Return to events
          </button>
        </div>
      </div>
    );
  }

  if (isEventLoading || !event) {
    return (
      <div className="mx-auto mt-16 max-w-xl">
        <div className="premium-card text-center">
          <div className="loading-spinner mx-auto" />
          <p className="mt-4 text-sm text-slate-300">Loading event details…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-6 max-w-3xl space-y-8">
      <div
        className="rounded-3xl bg-white/[0.08] p-6 sm:p-8 shadow-[0_28px_48px_rgba(3,7,18,0.45)]"
        style={{ border: '1px solid rgba(32, 52, 96, 0.32)' }}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="pill pill--active">Edit</span>
            <h1 className="mt-3 text-3xl font-semibold text-slate-50">Tune your event</h1>
            <p className="mt-1 text-sm text-slate-300">Adjust the essentials before doors open.</p>
          </div>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isSaving}
            className="flex items-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-100 transition hover:border-rose-400/55 hover:bg-rose-500/20 disabled:opacity-50"
          >
            <span className="text-lg leading-none">🗑</span>
            <span>Delete event</span>
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl bg-white/[0.08] p-6 sm:p-8 shadow-[0_28px_48px_rgba(3,7,18,0.45)]"
        style={{ border: '1px solid rgba(32, 52, 96, 0.32)' }}
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
              Event name
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Night Session"
            />
          </div>
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
              Venue
            </label>
            <input
              type="text"
              required
              value={formData.venue}
              onChange={(e) => handleChange('venue', e.target.value)}
              placeholder="Main Hall"
            />
          </div>
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
              Date & time
            </label>
            <input
              type="datetime-local"
              required
              value={formData.starts_at}
              onChange={(e) => handleChange('starts_at', e.target.value)}
            />
          </div>
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
              QR slug
            </label>
            <input
              type="text"
              value={formData.qr_slug}
              onChange={(e) => handleChange('qr_slug', e.target.value)}
              placeholder="party-night"
            />
            <p className="text-xs text-slate-400">
              Guests join via remember.app/join/<span className="text-slate-200">{formData.qr_slug || 'slug'}</span>
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
            Description
          </label>
          <textarea
            rows={4}
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder="Share the vibe, theme, or special requests."
          />
        </div>

        <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('/events')}
            className="btn-ghost order-2 justify-center sm:order-1"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="btn-primary order-1 justify-center sm:order-2 disabled:opacity-60"
          >
            {isSaving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}


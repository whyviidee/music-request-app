import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'react-qr-code';
import { db } from '../lib/instant';
import { Modal } from '../components/Modal';

interface EventFormData {
  name: string;
  venue: string;
  starts_at: string;
  ends_at: string;
  description: string;
}

export function CreateEventPage() {
  const navigate = useNavigate();
  const { user } = db.useAuth();
  const [formData, setFormData] = useState<EventFormData>({
    name: '',
    venue: '',
    starts_at: '',
    ends_at: '',
    description: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdEvent, setCreatedEvent] = useState<{ qrSlug: string; eventName: string } | null>(
    null,
  );
  const [showQRModal, setShowQRModal] = useState(false);

  const { data: userData } = db.useQuery({
    users: {
      $: {
        where: {
          id: user?.id || '',
        },
      },
    },
  });

  const currentUser = userData?.users?.[0];
  const isDJ = useMemo(
    () => currentUser?.role === 'dj' || currentUser?.role === 'admin',
    [currentUser?.role],
  );

  const handleChange = (field: keyof EventFormData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const getQRCodeURL = (qrSlug: string) => `${window.location.origin}/join/${qrSlug}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!user?.id) {
        throw new Error('You must be logged in to create an event');
      }

      const eventId = crypto.randomUUID();
      const qrSlug = Math.random().toString(36).substring(2, 10);
      const now = new Date().toISOString();

      await db.transact([
        db.tx.events[eventId].update({
          id: eventId,
          name: formData.name,
          venue: formData.venue,
          starts_at: new Date(formData.starts_at).toISOString(),
          ends_at: formData.ends_at ? new Date(formData.ends_at).toISOString() : null,
          description: formData.description || null,
          is_active: true,
          qr_slug: qrSlug,
          created_at: now,
          updated_at: now,
        }),
      ]);

      setCreatedEvent({ qrSlug, eventName: formData.name });
      setShowQRModal(true);
    } catch (err: any) {
      setError(err.message || 'Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  const handleShareQR = async () => {
    if (!createdEvent) return;
    const qrURL = getQRCodeURL(createdEvent.qrSlug);

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Join ${createdEvent.eventName}`,
          text: `Scan this code or open ${qrURL} to join the event.`,
          url: qrURL,
        });
      } catch (err) {
        console.log('Share cancelled', err);
      }
    } else {
      await navigator.clipboard.writeText(qrURL);
      alert('Event link copied to clipboard!');
    }
  };

  const handleDownloadQR = () => {
    if (!createdEvent) return;
    const svg = document.getElementById('new-event-qr');
    if (!svg) return;

    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `qr-${createdEvent.eventName.replace(/\s+/g, '-')}.svg`;
    link.click();

    URL.revokeObjectURL(url);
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
            Switch to a DJ role to start hosting events and sharing QR codes.
          </p>
          <button onClick={() => navigate('/events')} className="btn-primary mx-auto mt-6">
            Return to events
          </button>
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
            <span className="pill pill--active">Launch</span>
            <h1 className="mt-3 text-3xl font-semibold text-slate-50">Create a new event</h1>
            <p className="mt-1 text-sm text-slate-300">
              Set your venue, schedule, and share a QR in seconds.
            </p>
          </div>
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
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Remember Sessions"
              required
            />
          </div>
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
              Venue
            </label>
            <input
              type="text"
              value={formData.venue}
              onChange={(e) => handleChange('venue', e.target.value)}
              placeholder="Main Room"
              required
            />
          </div>
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
              Starts at
            </label>
            <input
              type="datetime-local"
              value={formData.starts_at}
              onChange={(e) => handleChange('starts_at', e.target.value)}
              required
            />
          </div>
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
              Ends at
            </label>
            <input
              type="datetime-local"
              value={formData.ends_at}
              onChange={(e) => handleChange('ends_at', e.target.value)}
            />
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
            placeholder="Optional: add a vibe check, dress code, or special announcements."
          />
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-400/40 bg-rose-500/15 p-4 text-sm text-rose-100">
            {error}
          </div>
        )}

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
            disabled={loading}
            className="btn-primary order-1 justify-center sm:order-2 disabled:opacity-60"
          >
            {loading ? 'Creating…' : 'Create event'}
          </button>
        </div>
      </form>

      <Modal
        isOpen={showQRModal && !!createdEvent}
        onClose={() => setShowQRModal(false)}
        title="Your event QR code"
        size="md"
      >
        <div className="space-y-6 text-center">
          <p className="text-sm text-slate-300">
            Share the QR or link so guests can join instantly. You can access this QR anytime from your
            events list.
          </p>
          {createdEvent && (
            <div className="mx-auto inline-flex flex-col items-center gap-4 rounded-3xl bg-white/[0.08] p-6 shadow-[0_20px_36px_rgba(3,7,18,0.45)]">
              <QRCode id="new-event-qr" value={getQRCodeURL(createdEvent.qrSlug)} size={220} />
              <p className="text-sm text-slate-200">{getQRCodeURL(createdEvent.qrSlug)}</p>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button onClick={handleShareQR} className="btn-secondary">
              Share link
            </button>
            <button onClick={handleDownloadQR} className="btn-primary">
              Download SVG
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}


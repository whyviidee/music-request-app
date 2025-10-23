import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, db } from '../lib/instant';
import type { MetadataResponse } from '../types';
import { musicAPI } from '../services/musicAPI';
import { Modal } from '../components/Modal';

export function RequestsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { user } = db.useAuth();

  const [inputTitle, setInputTitle] = useState('');
  const [inputArtist, setInputArtist] = useState('');
  const [note, setNote] = useState('');
  const [metadata, setMetadata] = useState<MetadataResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [searchProgress, setSearchProgress] = useState(0);
  const [searchStatus, setSearchStatus] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPreview, setCurrentPreview] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [showYouTubePlayer, setShowYouTubePlayer] = useState(false);
  const [currentYouTubeId, setCurrentYouTubeId] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<MetadataResponse[]>([]);
  const [showSelectionModal, setShowSelectionModal] = useState(false);

  const { data } = useQuery({
    requests: {
      $: {
        where: {
          event_id: eventId || '',
          user_id: user?.id || '',
        },
      },
    },
  } as any);

  const myRequests = (data as any)?.requests || [];

  useEffect(() => {
    return () => {
      setShowYouTubePlayer(false);
      setCurrentYouTubeId(null);
    };
  }, []);

  const stopPreview = () => {
    setIsPlaying(false);
    setCurrentPreview(null);
    setPreviewError(null);
    setShowYouTubePlayer(false);
    setCurrentYouTubeId(null);
  };

  const getYouTubeVideoId = async (title: string, artist: string): Promise<string | undefined> => {
    try {
      const searchQuery = `${title} ${artist} official audio`;
      console.log('Searching for YouTube video:', searchQuery);

      const commonSongs: Record<string, string> = {
        'crazy in love': 'ViwtNLUqkMY',
        'sandstorm': 'y6120QOlsfU',
        juicy: '_JZom_gVfuw',
        'one more time': 'FGBhQbmPwH8',
        'billie jean': 'Zi_XLOBDo_Y',
        thriller: 'sOnqjkJTMaA',
        'smooth criminal': 'h_D3VFfhvs4',
        'beat it': 'oRdxUFDoQe0',
        'like a prayer': '79fzeNUqQbQ',
        'material girl': '6p-lDYPR2P8',
        'bohemian rhapsody': 'fJ9rUzIMcZQ',
        'staying alive': 'I_izvAbhExY',
        'dancing queen': 'xFrGuyw1V8s',
        'hot stuff': 'r0U0AlLVqpk',
        'i will survive': 'ARt9HVW0xGU',
      };

      const songKey = `${title.toLowerCase()} ${artist.toLowerCase()}`;
      const foundSong = Object.keys(commonSongs).find(
        (key) => songKey.includes(key) || key.includes(title.toLowerCase()),
      );

      if (foundSong) {
        console.log('Found YouTube video ID for:', foundSong);
        return commonSongs[foundSong];
      }

      console.log('No YouTube video available for:', searchQuery);
      return undefined;
    } catch (error) {
      console.error('YouTube search error:', error);
      return undefined;
    }
  };

  const handlePreviewSong = async (title: string, artist: string) => {
    if (isPlaying && currentPreview === `${title}-${artist}`) {
      stopPreview();
      return;
    }

    setPreviewError(null);
    setIsPlaying(true);
    setCurrentPreview(`${title}-${artist}`);

    try {
      const youtubeId = await getYouTubeVideoId(title, artist);

      if (youtubeId) {
        setCurrentYouTubeId(youtubeId);
        setShowYouTubePlayer(true);
        console.log('Opening YouTube player for:', youtubeId);
      } else {
        setPreviewError('Preview not available for this song');
        stopPreview();
      }
    } catch (error) {
      console.error('Preview error:', error);
      setPreviewError('Failed to load preview');
      stopPreview();
    }
  };

  const handleFetchMetadata = async () => {
    if (!inputTitle || !inputArtist) return;

    setLoading(true);
    setSearchProgress(0);
    setSearchStatus('');
    setMetadata(null);
    setSearchResults([]);

    try {
      setSearchStatus('Searching music databases...');
      setSearchProgress(25);

      const apiSearchResults = await musicAPI.searchMetadata(inputTitle, inputArtist);

      setSearchProgress(75);
      setSearchStatus('Analyzing results...');

      if (apiSearchResults.length > 0) {
        setSearchProgress(90);
        setSearchStatus('Processing matches...');

        const allResults: MetadataResponse[] = [];

        for (const result of apiSearchResults) {
          const bpm = result.metadata.bpm;

          const metadataResponse: MetadataResponse = {
            title: result.metadata.title,
            artist: result.metadata.artist,
            album: result.metadata.album || 'Unknown Album',
            year: result.metadata.year || new Date().getFullYear(),
            genre: result.metadata.genre || 'Unknown',
            bpm,
            bpm_source: bpm ? 'web_search' : 'not_found',
            bpm_confidence: bpm ? 'high' : 'low',
            bpm_flags: [],
            key: result.metadata.key || 'Unknown',
            energy: result.metadata.energy ?? 0.7,
            danceability: result.metadata.danceability ?? 0.7,
            cover_url: result.metadata.cover_url || undefined,
            external_ids: result.metadata.external_ids || {},
            confidence: result.confidence,
            processing_time_ms: result.metadata.processing_time_ms,
            source: result.source,
          };

          allResults.push(metadataResponse);
        }

        setSearchProgress(100);
        setSearchStatus('Found matches!');

        await new Promise((resolve) => setTimeout(resolve, 500));

        if (allResults.length > 1) {
          setSearchResults(allResults);
          setShowSelectionModal(true);
        } else {
          setMetadata(allResults[0]);
        }
      } else {
        setSearchStatus('No results found');
        alert('No metadata found for this song. Please check the spelling and try again.');
      }
    } catch (err) {
      console.error('Failed to fetch metadata:', err);
      setSearchStatus('Search failed');
      alert('Failed to search for metadata. Please try again.');
    } finally {
      setLoading(false);
      setSearchProgress(0);
      setSearchStatus('');
    }
  };

  const handleSelectSong = (selectedMetadata: MetadataResponse) => {
    setMetadata(selectedMetadata);
    setShowSelectionModal(false);
    setSearchResults([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !eventId) return;

    try {
      const now = new Date().toISOString();
      const requestId = crypto.randomUUID();

      await db.transact([
        (db.tx as any).requests[requestId].update({
          id: requestId,
          event_id: eventId,
          user_id: user.id,
          input_title: inputTitle,
          input_artist: inputArtist,
          note: note || undefined,
          title: metadata?.title || inputTitle,
          artist: metadata?.artist || inputArtist,
          album: metadata?.album,
          year: metadata?.year,
          genre: metadata?.genre,
          bpm: metadata?.bpm,
          bpm_source: metadata?.bpm_source || 'unknown',
          bpm_confidence: metadata?.bpm_confidence || 'low',
          bpm_flags: metadata?.bpm_flags || [],
          bpm_alternatives: metadata?.bpm_alternatives,
          key: metadata?.key,
          energy: metadata?.energy,
          danceability: metadata?.danceability,
          cover_url: metadata?.cover_url,
          external_ids: metadata?.external_ids || {},
          metadata_status: metadata ? 'found' : 'none',
          metadata_last_checked_at: metadata ? now : undefined,
          status: 'pending',
          created_at: now,
          updated_at: now,
        }),
      ]);

      setSubmitted(true);
      setInputTitle('');
      setInputArtist('');
      setNote('');
      setMetadata(null);

      setTimeout(() => setSubmitted(false), 3000);
    } catch (err) {
      console.error('Failed to submit request:', err);
    }
  };

  const handleCloseSelectionModal = () => {
    setShowSelectionModal(false);
    setSearchResults([]);
  };

  const handleClosePreviewModal = () => {
    stopPreview();
  };

  return (
    <div className="space-y-10 pb-12">
      <section
        className="rounded-3xl bg-white/10 p-6 sm:p-8 shadow-[0_24px_48px_rgba(6,10,22,0.45)] backdrop-blur-2xl"
        style={{ border: '1px solid rgba(32, 52, 96, 0.35)' }}
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="pill pill--active">Requests</span>
            <h1 className="mt-4 text-3xl font-semibold text-slate-50">Bring your track to the floor</h1>
            <p className="mt-3 max-w-xl text-sm text-slate-300">
              Suggest the next song, add a note for the DJ, and keep the crowd moving with your picks.
            </p>
          </div>
          <div
            className="rounded-2xl bg-white/[0.08] px-5 py-4 text-sm text-slate-200 shadow-[0_16px_32px_rgba(4,8,18,0.35)]"
            style={{ border: '1px solid rgba(30, 48, 88, 0.32)' }}
          >
            <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Requests sent</p>
            <p className="mt-2 text-2xl font-semibold text-slate-50">{myRequests.length}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <section
          className="rounded-3xl bg-white/[0.08] p-6 sm:p-8 shadow-[0_24px_48px_rgba(3,7,18,0.45)]"
          style={{ border: '1px solid rgba(28, 46, 86, 0.3)' }}
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-400">
                  Song title *
                </label>
                <input
                  type="text"
                  value={inputTitle}
                  onChange={(e) => setInputTitle(e.target.value)}
                  placeholder="e.g., Sandstorm"
                  required
                  className="mt-2"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-400">
                  Artist *
                </label>
                <input
                  type="text"
                  value={inputArtist}
                  onChange={(e) => setInputArtist(e.target.value)}
                  placeholder="e.g., Darude"
                  required
                  className="mt-2"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-400">
                Message (optional)
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Leave a quick dedication or note for the DJ."
                rows={3}
                className="mt-2 resize-none"
              />
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleFetchMetadata}
                disabled={!inputTitle || !inputArtist || loading}
                className={`flex w-full items-center justify-center gap-3 rounded-2xl border border-primary-500/35 bg-primary-500/12 py-3 text-sm font-semibold text-primary-100 transition hover:border-primary-500/50 hover:bg-primary-500/18 ${
                  (!inputTitle || !inputArtist || loading) ? 'cursor-not-allowed opacity-70' : ''
                }`}
              >
                {loading ? (
                  <>
                    <svg className="h-4 w-4 animate-spin text-primary-100" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                      <path
                        className="opacity-80"
                        d="M4 12a8 8 0 0 1 8-8"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>{searchStatus || 'Searching metadata...'}</span>
                  </>
                ) : (
                  <>
                    <span className="text-base">🔍</span>
                    <span>Search metadata</span>
                  </>
                )}
              </button>
              {loading && searchProgress > 0 && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary-500 via-secondary-400 to-primary-500 transition-all duration-300"
                    style={{ width: `${searchProgress}%` }}
                  />
                </div>
              )}
            </div>

            {previewError && (
              <div className="flex items-start gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/15 p-4 text-sm text-rose-100">
                <span className="mt-0.5 text-base">⚠</span>
                <span className="flex-1">{previewError}</span>
                <button
                  type="button"
                  onClick={() => setPreviewError(null)}
                  className="rounded-full border border-rose-400/40 px-2 py-1 text-xs text-rose-200 transition hover:border-rose-400/60 hover:text-rose-50"
                >
                  Close
                </button>
              </div>
            )}

            {metadata && (
              <div
                className="space-y-5 rounded-3xl bg-white/[0.08] p-5 shadow-[0_18px_32px_rgba(3,7,18,0.4)]"
                style={{ border: '1px solid rgba(32, 52, 96, 0.32)' }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Preview</p>
                    <h3 className="mt-2 text-lg font-semibold text-slate-50">{metadata.title}</h3>
                    <p className="text-sm text-slate-300">{metadata.artist}</p>
                    <p className="text-xs text-slate-500">
                      {metadata.album} • {metadata.year}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePreviewSong(metadata.title, metadata.artist)}
                    className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] transition ${
                      isPlaying && currentPreview === `${metadata.title}-${metadata.artist}`
                        ? 'border-rose-400/40 bg-rose-500/15 text-rose-100'
                        : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                    }`}
                  >
                    {isPlaying && currentPreview === `${metadata.title}-${metadata.artist}` ? 'Stop' : 'Preview'}
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div
                    className="rounded-2xl bg-white/[0.07] p-3 text-sm text-slate-200 shadow-inner shadow-black/20"
                    style={{ border: '1px solid rgba(30, 48, 88, 0.3)' }}
                  >
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400">BPM</p>
                    <p className="mt-1 text-sm font-semibold text-slate-50">
                      {metadata.bpm ? `${metadata.bpm} bpm` : 'Not found'}
                    </p>
                  </div>
                  <div
                    className="rounded-2xl bg-white/[0.07] p-3 text-sm text-slate-200 shadow-inner shadow-black/20"
                    style={{ border: '1px solid rgba(30, 48, 88, 0.3)' }}
                  >
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Key</p>
                    <p className="mt-1 text-sm font-semibold text-slate-50">{metadata.key}</p>
                  </div>
                  <div
                    className="rounded-2xl bg-white/[0.07] p-3 text-sm text-slate-200 shadow-inner shadow-black/20"
                    style={{ border: '1px solid rgba(30, 48, 88, 0.3)' }}
                  >
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Genre</p>
                    <p className="mt-1 text-sm font-semibold text-slate-50">{metadata.genre}</p>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Match confidence</p>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full ${
                          metadata.confidence > 0.8
                            ? 'bg-emerald-400'
                            : metadata.confidence > 0.6
                            ? 'bg-amber-400'
                            : 'bg-rose-400'
                        }`}
                        style={{ width: `${Math.round(metadata.confidence * 100)}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-300">
                      {Math.round(metadata.confidence * 100)}% confidence
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="pill">
                      ⚡ {Math.round((metadata.energy ?? 0.7) * 100)}% energy
                    </span>
                    <span className="pill">
                      💃 {Math.round((metadata.danceability ?? 0.7) * 100)}% danceability
                    </span>
                  </div>
                </div>
              </div>
            )}

            {submitted && (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-100">
                <span className="text-lg">✅</span>
                <span>Request sent! We&apos;ll queue it soon.</span>
              </div>
            )}

            <button type="submit" className="btn-primary w-full justify-center">
              <span className="text-lg">⬆</span>
              <span>Submit request</span>
            </button>
          </form>
        </section>

        <aside
          className="rounded-3xl bg-white/[0.08] p-6 sm:p-7 shadow-[0_22px_42px_rgba(3,7,18,0.45)]"
          style={{ border: '1px solid rgba(32, 52, 96, 0.32)' }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-50">Your submissions</h2>
              <p className="text-xs text-slate-400">Keep track of what you&apos;ve asked for tonight.</p>
            </div>
            <span
              className="rounded-full bg-white/[0.08] px-3 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-slate-300"
              style={{ border: '1px solid rgba(36, 54, 96, 0.32)' }}
            >
              Live
            </span>
          </div>

          {myRequests.length === 0 ? (
            <div
              className="mt-6 rounded-2xl bg-white/[0.08] p-6 text-sm text-slate-300 shadow-[0_16px_28px_rgba(3,7,18,0.38)]"
              style={{ border: '1px solid rgba(30, 48, 88, 0.32)' }}
            >
              <p>No requests yet. Drop your first song and watch it hit the queue.</p>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {myRequests.map((request: any) => (
                <div
                  key={request.id}
                  className="space-y-3 rounded-2xl bg-white/[0.08] p-4 shadow-[0_18px_28px_rgba(3,7,18,0.4)]"
                  style={{ border: '1px solid rgba(30, 48, 88, 0.3)' }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-slate-50">{request.title}</h3>
                      <p className="truncate text-xs text-slate-400">{request.artist}</p>
                      {request.note && (
                        <p className="mt-2 text-xs text-slate-300">“{request.note}”</p>
                      )}
                    </div>
                    <span
                      className={`status-${request.status} text-[10px] font-semibold uppercase tracking-[0.3em]`}
                    >
                      {request.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-slate-500">
                    <span>
                      {new Date(request.created_at).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {request.bpm && <span>{request.bpm} bpm</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      <Modal
        isOpen={showSelectionModal && searchResults.length > 0}
        onClose={handleCloseSelectionModal}
        title="Choose the right song"
        size="xl"
      >
        <div className="space-y-4">
          {searchResults.map((result, index) => (
            <div
              key={`${result.title}-${result.artist}-${index}`}
              className="flex flex-col gap-4 rounded-2xl bg-white/[0.09] p-5 transition hover:bg-white/[0.14]"
              style={{ border: '1px solid rgba(32, 54, 102, 0.38)' }}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                {result.cover_url && (
                  <img
                    src={result.cover_url}
                    alt={result.album}
                    className="h-24 w-24 rounded-xl object-cover shadow-[0_12px_24px_rgba(3,7,18,0.45)]"
                    style={{ border: '1px solid rgba(30, 48, 88, 0.3)' }}
                  />
                )}
                <div className="flex-1 space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-50">{result.title}</h3>
                      <p className="text-sm text-slate-300">{result.artist}</p>
                    </div>
                    {result.source && (
                      <span className="chip chip--primary">
                        {result.source}
                      </span>
                    )}
                  </div>
                  <div className="grid gap-3 text-xs text-slate-300 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <p className="text-slate-500">Album</p>
                      <p className="font-semibold text-slate-100">{result.album}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Year</p>
                      <p className="font-semibold text-slate-100">{result.year}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">BPM</p>
                      <p className="font-semibold text-slate-100">
                        {result.bpm ? `${result.bpm} bpm` : 'Not found'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="pill">
                      ⚡ {Math.round((result.energy ?? 0.7) * 100)}%
                    </span>
                    <span className="pill">
                      💃 {Math.round((result.danceability ?? 0.7) * 100)}%
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">Match</span>
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full ${
                            result.confidence > 0.8
                              ? 'bg-emerald-400'
                              : result.confidence > 0.6
                              ? 'bg-amber-400'
                              : 'bg-rose-400'
                          }`}
                          style={{ width: `${Math.round(result.confidence * 100)}%` }}
                        />
                      </div>
                      <span className="text-slate-300">{Math.round(result.confidence * 100)}%</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectSong(result)}
                  className="btn-primary flex-1 justify-center"
                >
                  Select
                </button>
                <button
                  type="button"
                  onClick={() => handlePreviewSong(result.title, result.artist)}
                  className="btn-ghost flex-1 justify-center"
                >
                  Preview
                </button>
              </div>
            </div>
          ))}
          <button type="button" onClick={handleCloseSelectionModal} className="btn-ghost w-full justify-center">
            Cancel
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={showYouTubePlayer && Boolean(currentYouTubeId)}
        onClose={handleClosePreviewModal}
        title="Music preview"
        size="lg"
      >
        <div className="space-y-4">
          <div
            className="aspect-video w-full overflow-hidden rounded-2xl"
            style={{ border: '1px solid rgba(30, 48, 88, 0.32)' }}
          >
            {currentYouTubeId && (
              <iframe
                width="100%"
                height="100%"
                src={`https://www.youtube.com/embed/${currentYouTubeId}?autoplay=1&rel=0&modestbranding=1`}
                title="Music preview"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            )}
          </div>
          <p className="text-sm text-slate-300">The preview starts automatically. Close to stop playback.</p>
        </div>
      </Modal>
    </div>
  );
}

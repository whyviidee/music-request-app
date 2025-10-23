import React, { useState } from 'react';
import { QueueItem } from './QueueItem';

interface QueueManagerProps {
  requests: any[];
  onReorderQueue: (newOrder: any[]) => void;
  onMarkPlaying: (id: string) => void;
  onMarkPlayed: (id: string) => void;
  onRemoveFromQueue: (id: string) => void;
}

export function QueueManager({
  requests,
  onReorderQueue,
  onMarkPlaying,
  onMarkPlayed,
  onRemoveFromQueue
}: QueueManagerProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Filter requests to only show accepted, playing, and played
  const queueRequests = requests.filter(req => 
    req.status === 'accepted' || req.status === 'playing' || req.status === 'played'
  );

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', '');
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const newQueue = [...queueRequests];
    const draggedItem = newQueue[draggedIndex];
    
    // Remove the dragged item
    newQueue.splice(draggedIndex, 1);
    
    // Insert it at the new position
    const newIndex = dropIndex > draggedIndex ? dropIndex - 1 : dropIndex;
    newQueue.splice(newIndex, 0, draggedItem);

    onReorderQueue(newQueue);
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  if (queueRequests.length === 0) {
    return (
      <div
        className="rounded-3xl bg-white/[0.08] p-10 text-center shadow-[0_24px_46px_rgba(3,7,18,0.45)]"
        style={{ border: '1px solid rgba(32, 52, 96, 0.32)' }}
      >
        <div
          className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.12] text-2xl"
          style={{ border: '1px solid rgba(36, 58, 108, 0.32)' }}
        >
          🎵
        </div>
        <h3 className="text-xl font-semibold text-slate-50">The queue is quiet</h3>
        <p className="mt-3 text-sm text-slate-300">Accepted requests will appear here in real time.</p>
      </div>
    );
  }

  const playingCount = queueRequests.filter((req) => req.status === 'playing').length;
  const acceptedCount = queueRequests.filter((req) => req.status === 'accepted').length;
  const playedCount = queueRequests.filter((req) => req.status === 'played').length;

  return (
    <div className="space-y-5">
      <div
        className="flex flex-col gap-4 rounded-3xl bg-white/[0.08] p-6 shadow-[0_22px_40px_rgba(3,7,18,0.45)] sm:flex-row sm:items-center sm:justify-between"
        style={{ border: '1px solid rgba(32, 52, 96, 0.32)' }}
      >
        <div>
          <h2 className="text-2xl font-semibold text-slate-50">Live queue</h2>
          <p className="mt-2 text-sm text-slate-300">
            {queueRequests.length} song{queueRequests.length !== 1 ? 's' : ''} waiting for a spin.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
          <span className="pill pill--active">▶︎ {playingCount} Playing</span>
          <span className="pill">⏱ {acceptedCount} Queued</span>
          <span className="pill">✓ {playedCount} Played</span>
        </div>
      </div>

      <div className="space-y-3">
        {queueRequests.map((request, index) => (
          <div
            key={request.id}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={(e) => handleDragOver(e, index)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, index)}
            className={`transition-transform duration-200 ${
              dragOverIndex === index ? 'scale-[1.015]' : ''
            }`}
          >
            <QueueItem
              request={request}
              index={index}
              onRemove={onRemoveFromQueue}
              onMarkPlaying={onMarkPlaying}
              onMarkPlayed={onMarkPlayed}
              isDragging={draggedIndex === index}
            />
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-primary-500/25 bg-primary-500/10 p-5 text-sm text-slate-200">
        <div className="flex items-start gap-3">
          <span className="mt-1 text-lg">💡</span>
          <p>
            <span className="font-semibold text-primary-100">Pro tip:</span> Drag songs to re-order,
            mark them as <span className="text-emerald-200">Now Playing</span> when the beat
            drops, then mark as <span className="text-slate-200">Played</span> to keep the queue fresh.
          </p>
        </div>
      </div>
    </div>
  );
}

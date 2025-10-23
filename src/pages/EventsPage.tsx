import { Link } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Calendar, MapPin, Music } from 'lucide-react'
import { cn } from '@/lib/utils'

export function EventsPage() {
  const { data, isLoading, error } = db.useQuery({ events: {} } as any)

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="p-6 rounded-lg border border-border bg-card">
              <Skeleton className="h-6 w-64 mb-4" />
              <Skeleton className="h-4 w-48 mb-2" />
              <Skeleton className="h-4 w-56 mb-4" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto">
        <EmptyState
          icon={Music}
          title="Error loading events"
          description="Something went wrong. Please try again later."
        />
      </div>
    )
  }

  const events = (data as any)?.events || []
  const activeEvents = events.filter((event: any) => event.is_active)

  if (activeEvents.length === 0) {
    return (
      <div className="max-w-4xl mx-auto">
        <EmptyState
          icon={Music}
          title="No active events"
          description="Scan the QR code at the venue to get started."
        />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-display mb-2">Events</h1>
        <p className="text-muted-foreground">
          Request songs from the DJ during these events
        </p>
      </div>

      <div className="space-y-4">
        {activeEvents.map((event: any) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </div>
  )
}

interface EventCardProps {
  event: any
}

function EventCard({ event }: EventCardProps) {
  const startDate = new Date(event.starts_at)
  const formattedDate = startDate.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <article className="p-6 rounded-lg border border-border bg-card hover:border-border-hover transition-colors">
      {/* Gradient Header */}
      <div className="gradient-hero rounded-lg p-6 mb-4">
        <h2 className="text-2xl font-bold font-display text-white mb-2">
          {event.name}
        </h2>
      </div>

      {/* Event Details */}
      <div className="space-y-3 mb-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="w-4 h-4" />
          <span>{formattedDate}</span>
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="w-4 h-4" />
          <span>{event.venue}</span>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <Music className="w-4 h-4 text-primary" />
          <span className="text-foreground">Request a song for the DJ to play during the set</span>
        </div>
      </div>

      {/* CTA Button */}
      <Link to={`/events/${event.id}/requests`}>
        <Button className="w-full gradient-primary text-white hover:opacity-90">
          Request a Song
          <Music className="w-4 h-4 ml-2" />
        </Button>
      </Link>
    </article>
  )
}

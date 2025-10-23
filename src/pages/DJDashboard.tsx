import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { DJRequestRow } from '@/components/DJRequestRow'
import { RequestCard } from '@/components/RequestCard'
import { Music, RefreshCw, Search, Filter, Radio } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type SortField = 'bpm' | 'title' | 'artist' | 'time'
type StatusFilter = 'all' | 'pending' | 'accepted' | 'rejected'

// Placeholder Select component (will need @radix-ui/react-select for full implementation)
function SimpleSelect({ value, onChange, options }: any) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 px-3 rounded-md border border-border bg-transparent text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {options.map((opt: any) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  )
}

export function DJDashboard() {
  const { eventId } = useParams()
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortField>('time')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [liveUpdates, setLiveUpdates] = useState(true)

  // Fetch all requests for the event (or all events if no eventId)
  const { data, isLoading, error } = db.useQuery({
    requests: eventId
      ? {
          $: { where: { event_id: eventId } },
        }
      : {},
  })

  const allRequests = data?.requests || []

  // Filter and sort
  let filteredRequests = allRequests

  // Filter by status
  if (statusFilter !== 'all') {
    filteredRequests = filteredRequests.filter(
      (req: any) => req.status === statusFilter
    )
  }

  // Filter by search
  if (searchQuery) {
    const query = searchQuery.toLowerCase()
    filteredRequests = filteredRequests.filter(
      (req: any) =>
        req.title?.toLowerCase().includes(query) ||
        req.artist?.toLowerCase().includes(query)
    )
  }

  // Sort
  filteredRequests = [...filteredRequests].sort((a: any, b: any) => {
    let comparison = 0

    switch (sortBy) {
      case 'bpm':
        comparison = (a.bpm || 0) - (b.bpm || 0)
        break
      case 'title':
        comparison = (a.title || '').localeCompare(b.title || '')
        break
      case 'artist':
        comparison = (a.artist || '').localeCompare(b.artist || '')
        break
      case 'time':
        comparison =
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        break
    }

    return sortDirection === 'asc' ? comparison : -comparison
  })

  const handleAccept = async (id: string) => {
    try {
      await db.transact([
        db.tx.requests[id].update({
          status: 'accepted',
          decision_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      ])
    } catch (error) {
      console.error('Failed to accept request:', error)
    }
  }

  const handleReject = async (id: string) => {
    try {
      await db.transact([
        db.tx.requests[id].update({
          status: 'rejected',
          decision_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      ])
    } catch (error) {
      console.error('Failed to reject request:', error)
    }
  }

  const handleRefreshMetadata = async (id: string) => {
    // TODO: Implement metadata refresh
    console.log('Refresh metadata for:', id)
  }

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortDirection('asc')
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-12 w-full" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto">
        <EmptyState
          icon={Music}
          title="Error loading requests"
          description="Something went wrong. Please try again later."
        />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-display">DJ Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Manage song requests in real-time
          </p>
        </div>
        <Button
          variant={liveUpdates ? 'default' : 'outline'}
          size="sm"
          onClick={() => setLiveUpdates(!liveUpdates)}
          className="gap-2"
        >
          <Radio
            className={liveUpdates ? 'w-4 h-4 animate-pulse' : 'w-4 h-4'}
          />
          Live Updates
        </Button>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between p-4 bg-card border border-border rounded-lg">
        {/* Left: Sort & Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <SimpleSelect
            value={sortBy}
            onChange={handleSort}
            options={[
              { value: 'time', label: 'Time' },
              { value: 'bpm', label: 'BPM' },
              { value: 'title', label: 'Title' },
              { value: 'artist', label: 'Artist' },
            ]}
          />

          <SimpleSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'pending', label: 'Pending' },
              { value: 'accepted', label: 'Accepted' },
              { value: 'rejected', label: 'Rejected' },
            ]}
          />

          <Badge variant="outline" className="font-mono">
            {filteredRequests.length} requests
          </Badge>
        </div>

        {/* Right: Search */}
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search title or artist..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Requests List */}
      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={Music}
          title={searchQuery ? 'No results' : 'No requests yet'}
          description={
            searchQuery
              ? 'Try a different search term'
              : 'When guests submit requests, they will appear here.'
          }
        />
      ) : (
        <>
          {/* Desktop: Table View */}
          <div className="hidden lg:block overflow-x-auto rounded-lg border border-border">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="text-left p-3 text-sm font-medium">Cover</th>
                  <th className="text-left p-3 text-sm font-medium">Title</th>
                  <th className="text-left p-3 text-sm font-medium">Artist</th>
                  <th className="text-left p-3 text-sm font-medium">BPM</th>
                  <th className="text-left p-3 text-sm font-medium">Genre</th>
                  <th className="text-left p-3 text-sm font-medium">Time</th>
                  <th className="text-left p-3 text-sm font-medium">Status</th>
                  <th className="text-left p-3 text-sm font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-card">
                {filteredRequests.map((request: any) => (
                  <DJRequestRow
                    key={request.id}
                    id={request.id}
                    title={request.title}
                    artist={request.artist}
                    coverUrl={request.cover_url}
                    bpm={request.bpm}
                    genre={request.genre}
                    timeAgo={getTimeAgo(request.created_at)}
                    status={request.status}
                    metadataSource={
                      request.bpm_source === 'spotify' ? 'spotify' : 'estimated'
                    }
                    onAccept={handleAccept}
                    onReject={handleReject}
                    onRefreshMetadata={handleRefreshMetadata}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile: Card View */}
          <div className="lg:hidden space-y-3">
            {filteredRequests.map((request: any) => (
              <div key={request.id} className="space-y-2">
                <RequestCard
                  title={request.title}
                  artist={request.artist}
                  album={request.album}
                  coverUrl={request.cover_url}
                  bpm={request.bpm}
                  genre={request.genre}
                  status={request.status}
                  metadataSource={
                    request.bpm_source === 'spotify' ? 'spotify' : 'estimated'
                  }
                  timeAgo={getTimeAgo(request.created_at)}
                />
                {request.status === 'pending' && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="default"
                      className="flex-1 bg-success hover:bg-success/90"
                      onClick={() => handleAccept(request.id)}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="flex-1"
                      onClick={() => handleReject(request.id)}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// Helper function
function getTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

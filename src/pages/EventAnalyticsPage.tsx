import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  ArrowLeft, Calendar, MapPin, Users, TrendingUp, Clock, 
  Music, ThumbsUp, CheckCircle2, XCircle, Flame, BarChart3,
  Trophy, Target, Activity, Star, Zap, Heart, Eye, Download
} from 'lucide-react'
import type { Request, Event } from '@/types'

export function EventAnalyticsPage() {
  const navigate = useNavigate()
  const { eventId } = useParams<{ eventId: string }>()

  // Query event and all its requests
  const { data, isLoading } = db.useQuery(
    eventId
      ? ({
          events: {
            $: {
              where: {
                id: eventId,
              },
            },
          },
          requests: {
            $: {
              where: {
                event_id: eventId,
              },
            },
            user: {}, // Include user data
          },
        } as any)
      : null
  )

  const event = ((data as any)?.events?.[0] || null) as Event | null
  const requests = ((data as any)?.requests || []) as (Request & { user?: any })[]

  // Calculate comprehensive analytics
  const analytics = useMemo(() => {
    if (!requests.length) return null

    // Basic stats
    const pending = requests.filter(r => r.status === 'pending').length
    const accepted = requests.filter(r => r.status === 'accepted').length
    const rejected = requests.filter(r => r.status === 'rejected').length
    const total = requests.length

    // Unique users
    const uniqueUsers = new Set(requests.map(r => r.user_id)).size

    // Average votes
    const totalVotes = requests.reduce((sum, r) => sum + (r.vote_count || 0), 0)
    const avgVotes = (totalVotes / total).toFixed(1)

    // Most voted request
    const mostVoted = [...requests].sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0))[0]

    // Top contributor (most requests)
    const userRequestCounts = requests.reduce((acc, r) => {
      acc[r.user_id] = (acc[r.user_id] || 0) + 1
      return acc
    }, {} as Record<string, number>)
    const topContributorId = Object.entries(userRequestCounts).sort((a, b) => b[1] - a[1])[0]?.[0]
    const topContributor = requests.find(r => r.user_id === topContributorId)

    // Genre breakdown
    const genreCounts = requests.reduce((acc, r) => {
      if (r.genre) {
        acc[r.genre] = (acc[r.genre] || 0) + 1
      }
      return acc
    }, {} as Record<string, number>)
    const topGenres = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)

    // BPM breakdown
    const bpmRequests = requests.filter(r => r.bpm)
    const avgBPM = bpmRequests.length
      ? Math.round(bpmRequests.reduce((sum, r) => sum + (r.bpm || 0), 0) / bpmRequests.length)
      : 0
    
    const slowBPM = bpmRequests.filter(r => (r.bpm || 0) < 90).length
    const mediumBPM = bpmRequests.filter(r => (r.bpm || 0) >= 90 && (r.bpm || 0) < 130).length
    const fastBPM = bpmRequests.filter(r => (r.bpm || 0) >= 130).length

    // Time-based analysis
    const requestsByHour = requests.reduce((acc, r) => {
      const hour = new Date(r.created_at).getHours()
      acc[hour] = (acc[hour] || 0) + 1
      return acc
    }, {} as Record<number, number>)

    // Acceptance rate
    const acceptanceRate = total > 0 ? ((accepted / total) * 100).toFixed(1) : '0'

    // Engagement metrics
    const totalEngagement = totalVotes + total // votes + requests
    const avgEngagementPerUser = uniqueUsers > 0 ? (totalEngagement / uniqueUsers).toFixed(1) : '0'

    // Popular artists
    const artistCounts = requests.reduce((acc, r) => {
      if (r.artist) {
        acc[r.artist] = (acc[r.artist] || 0) + 1
      }
      return acc
    }, {} as Record<string, number>)
    const topArtists = Object.entries(artistCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)

    // Request velocity (requests per hour)
    const eventStart = new Date(event?.starts_at || Date.now())
    const eventEnd = new Date(event?.ends_at || Date.now())
    const eventDurationHours = Math.max(1, (eventEnd.getTime() - eventStart.getTime()) / (1000 * 60 * 60))
    const requestsPerHour = (total / eventDurationHours).toFixed(1)

    // Peak activity hour
    const peakHour = Object.entries(requestsByHour).sort((a, b) => b[1] - a[1])[0]
    const peakHourFormatted = peakHour ? `${peakHour[0]}:00` : 'N/A'

    // Success metrics
    const successRate = total > 0 ? ((accepted / total) * 100).toFixed(1) : '0'
    const rejectionRate = total > 0 ? ((rejected / total) * 100).toFixed(1) : '0'

    // Timeline data (requests over time)
    const timeline = requests.map(r => ({
      time: new Date(r.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      title: r.title,
      artist: r.artist,
      user: r.user?.display_name || 'Anonymous',
      status: r.status,
      votes: r.vote_count || 0,
    })).reverse() // Newest first

    return {
      pending,
      accepted,
      rejected,
      total,
      uniqueUsers,
      avgVotes,
      mostVoted,
      topContributor,
      topContributorCount: topContributorId ? userRequestCounts[topContributorId] : 0,
      topGenres,
      topArtists,
      avgBPM,
      slowBPM,
      mediumBPM,
      fastBPM,
      peakHour: peakHourFormatted,
      peakHourCount: peakHour ? peakHour[1] : 0,
      acceptanceRate,
      successRate,
      rejectionRate,
      requestsPerHour,
      avgEngagementPerUser,
      totalEngagement,
      timeline,
    }
  }, [requests])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-700 font-medium">Loading analytics...</p>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center">
        <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl max-w-md">
          <CardContent className="pt-6 pb-6 text-center">
            <p className="text-gray-800 font-semibold mb-4">Event not found</p>
            <Button onClick={() => navigate('/dj/events')}>Back to Events</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-300/40 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-300/40 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="backdrop-blur-xl bg-white/30 border-b border-white/40 shadow-lg sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => navigate('/dj/events')}
                className="hover:bg-white/40"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                  <BarChart3 className="w-6 h-6 text-purple-600" />
                  Event Analytics
                </h1>
                <p className="text-sm text-gray-600">{event.name}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
          {/* Event Info Card */}
          <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-purple-600" />
                  <div>
                    <p className="text-xs text-gray-600">Date</p>
                    <p className="font-semibold text-gray-800">
                      {new Date(event.starts_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="text-xs text-gray-600">Venue</p>
                    <p className="font-semibold text-gray-800">{event.venue}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-xs text-gray-600">Duration</p>
                    <p className="font-semibold text-gray-800">
                      {new Date(event.starts_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      {' - '}
                      {new Date(event.ends_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {!analytics ? (
            <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
              <CardContent className="pt-12 pb-12 text-center">
                <Music className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 font-semibold">No requests yet</p>
                <p className="text-sm text-gray-500 mt-2">Analytics will appear once guests start requesting songs!</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Key Metrics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricCard
                  icon={<Music className="w-6 h-6" />}
                  label="Total Requests"
                  value={analytics.total}
                  color="purple"
                />
                <MetricCard
                  icon={<Users className="w-6 h-6" />}
                  label="Unique Users"
                  value={analytics.uniqueUsers}
                  color="blue"
                />
                <MetricCard
                  icon={<ThumbsUp className="w-6 h-6" />}
                  label="Avg Votes"
                  value={analytics.avgVotes}
                  color="orange"
                />
                <MetricCard
                  icon={<Target className="w-6 h-6" />}
                  label="Acceptance Rate"
                  value={`${analytics.acceptanceRate}%`}
                  color="green"
                />
              </div>

              {/* Status Breakdown */}
              <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-purple-600" />
                    Request Status
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-4 rounded-xl bg-yellow-50 border-2 border-yellow-200">
                      <Clock className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                      <p className="text-3xl font-bold text-yellow-700">{analytics.pending}</p>
                      <p className="text-sm text-yellow-600 font-medium">Pending</p>
                    </div>
                    <div className="text-center p-4 rounded-xl bg-green-50 border-2 border-green-200">
                      <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      <p className="text-3xl font-bold text-green-700">{analytics.accepted}</p>
                      <p className="text-sm text-green-600 font-medium">Accepted</p>
                    </div>
                    <div className="text-center p-4 rounded-xl bg-red-50 border-2 border-red-200">
                      <XCircle className="w-8 h-8 text-red-600 mx-auto mb-2" />
                      <p className="text-3xl font-bold text-red-700">{analytics.rejected}</p>
                      <p className="text-sm text-red-600 font-medium">Rejected</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Most Voted Song */}
                {analytics.mostVoted && (
                  <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-orange-600" />
                        Most Popular Request
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-start gap-3">
                        <div className="p-3 rounded-xl bg-gradient-to-br from-orange-400 to-red-500 text-white">
                          <Flame className="w-6 h-6" fill="currentColor" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-800 text-lg">{analytics.mostVoted.title}</h3>
                          <p className="text-sm text-gray-600">{analytics.mostVoted.artist}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">
                              🔥 {analytics.mostVoted.vote_count || 0} votes
                            </span>
                            {analytics.mostVoted.bpm && (
                              <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                                {analytics.mostVoted.bpm} BPM
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Top Contributor */}
                {analytics.topContributor && (
                  <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-purple-600" />
                        Top Contributor
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-start gap-3">
                        <div className="p-3 rounded-xl bg-gradient-to-br from-purple-400 to-blue-500 text-white">
                          <Users className="w-6 h-6" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-800 text-lg">
                            {analytics.topContributor.user?.display_name || 'Anonymous'}
                          </h3>
                          <p className="text-sm text-gray-600">{analytics.topContributor.user?.email}</p>
                          <div className="mt-2">
                            <span className="px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-bold">
                              {analytics.topContributorCount} requests
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* BPM Distribution */}
              {analytics.avgBPM > 0 && (
                <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-blue-600" />
                      BPM Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-4 gap-4">
                      <div className="text-center">
                        <p className="text-sm text-gray-600 mb-2">Average</p>
                        <p className="text-3xl font-bold text-blue-700">{analytics.avgBPM}</p>
                        <p className="text-xs text-gray-500">BPM</p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-gray-600 mb-2">Slow</p>
                        <p className="text-3xl font-bold text-red-700">{analytics.slowBPM}</p>
                        <p className="text-xs text-gray-500">&lt; 90 BPM</p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-gray-600 mb-2">Medium</p>
                        <p className="text-3xl font-bold text-blue-700">{analytics.mediumBPM}</p>
                        <p className="text-xs text-gray-500">90-130 BPM</p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-gray-600 mb-2">Fast</p>
                        <p className="text-3xl font-bold text-green-700">{analytics.fastBPM}</p>
                        <p className="text-xs text-gray-500">&gt; 130 BPM</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Top Genres */}
              {analytics.topGenres.length > 0 && (
                <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Music className="w-5 h-5 text-purple-600" />
                      Top Genres
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {analytics.topGenres.map(([genre, count], index) => (
                        <div key={genre} className="flex items-center gap-3">
                          <div className="text-2xl font-bold text-purple-600 w-8">#{index + 1}</div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-semibold text-gray-800">{genre}</span>
                              <span className="text-sm text-gray-600">{count} requests</span>
                            </div>
                            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-purple-500 to-blue-500"
                                style={{ width: `${(count / analytics.total) * 100}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Additional Stats */}
              <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-green-600" />
                    Activity Insights
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Peak Hour</p>
                      <p className="text-2xl font-bold text-green-700">{analytics.peakHour}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Average Votes per Request</p>
                      <p className="text-2xl font-bold text-orange-700">{analytics.avgVotes} votes</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Enhanced Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Success Rate */}
                <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Trophy className="w-5 h-5 text-yellow-600" />
                      Success Rate
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      <p className="text-4xl font-bold text-yellow-600">{analytics.successRate}%</p>
                      <p className="text-sm text-gray-600 mt-2">
                        {analytics.accepted} of {analytics.total} requests accepted
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Peak Activity */}
                <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Zap className="w-5 h-5 text-blue-600" />
                      Peak Activity
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      <p className="text-3xl font-bold text-blue-600">{analytics.peakHour}</p>
                      <p className="text-sm text-gray-600 mt-2">
                        {analytics.peakHourCount} requests at peak
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Engagement */}
                <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Heart className="w-5 h-5 text-red-600" />
                      Engagement
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      <p className="text-3xl font-bold text-red-600">{analytics.avgEngagementPerUser}</p>
                      <p className="text-sm text-gray-600 mt-2">
                        Avg engagement per user
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Top Artists */}
              {analytics.topArtists.length > 0 && (
                <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Star className="w-5 h-5 text-purple-600" />
                      Most Requested Artists
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {analytics.topArtists.map(([artist, count], index) => (
                        <div key={artist} className="flex items-center justify-between p-3 rounded-lg bg-white/60">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                              <span className="text-purple-600 font-bold text-sm">#{index + 1}</span>
                            </div>
                            <span className="font-semibold text-gray-800">{artist}</span>
                          </div>
                          <span className="px-3 py-1 rounded-full bg-purple-100 text-purple-700 font-bold">
                            {count} requests
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Request Timeline */}
              <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-blue-600" />
                    Request Timeline
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {analytics.timeline.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-3 rounded-lg bg-white/60 hover:bg-white/80 transition-colors"
                      >
                        <div className="text-xs text-gray-500 w-16">{item.time}</div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-800 text-sm">{item.title}</p>
                          <p className="text-xs text-gray-600">{item.artist} • by {item.user}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {item.votes > 0 && (
                            <span className="px-2 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">
                              🔥 {item.votes}
                            </span>
                          )}
                          {item.status === 'accepted' && (
                            <CheckCircle2 className="w-4 h-4 text-green-600" />
                          )}
                          {item.status === 'rejected' && (
                            <XCircle className="w-4 h-4 text-red-600" />
                          )}
                          {item.status === 'pending' && (
                            <Clock className="w-4 h-4 text-yellow-600" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </main>
      </div>
    </div>
  )
}

function MetricCard({ icon, label, value, color }: { 
  icon: React.ReactNode
  label: string
  value: string | number
  color: 'purple' | 'blue' | 'orange' | 'green' 
}) {
  const colorClasses = {
    purple: 'from-purple-400 to-purple-600',
    blue: 'from-blue-400 to-blue-600',
    orange: 'from-orange-400 to-red-500',
    green: 'from-green-400 to-green-600',
  }

  return (
    <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
      <CardContent className="pt-6">
        <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${colorClasses[color]} text-white mb-3`}>
          {icon}
        </div>
        <p className="text-3xl font-bold text-gray-800 mb-1">{value}</p>
        <p className="text-sm text-gray-600">{label}</p>
      </CardContent>
    </Card>
  )
}


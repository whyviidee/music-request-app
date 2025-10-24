/**
 * Brand Event Page
 * Redirects to the current active event for a brand
 */

import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Music, Calendar, AlertCircle, ArrowLeft } from 'lucide-react'
import { ThemeToggle } from '@/components/ThemeToggle'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import type { Event } from '@/types'

export function BrandEventPage() {
  const { brandCode } = useParams<{ brandCode: string }>()
  const navigate = useNavigate()

  // Query for current active event for this brand
  const { data, isLoading } = db.useQuery(
    brandCode
      ? ({
          events: {
            $: {
              where: {
                brand_code: brandCode,
                is_active: true,
              },
              orderBy: {
                starts_at: 'desc'
              },
              limit: 1
            }
          },
        } as any)
      : null
  )

  const currentEvent = ((data as any)?.events?.[0] || null) as Event | null

  useEffect(() => {
    if (currentEvent) {
      // If there's an active event, redirect to it
      navigate(`/e/${currentEvent.access_code}`, { replace: true })
    }
  }, [currentEvent, navigate])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{
        background: 'var(--gradient-primary)'
      }}>
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="theme-text-primary font-medium">Loading {brandCode}...</p>
        </div>
      </div>
    )
  }

  if (!brandCode) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{
        background: 'var(--gradient-primary)'
      }}>
        <Card className="backdrop-blur-xl theme-card shadow-2xl max-w-md">
          <CardContent className="pt-12 pb-12 text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl sm:text-2xl font-bold theme-text-primary mb-4">Error</h2>
            <p className="theme-text-secondary mb-6">Invalid brand code</p>
            <Button onClick={() => navigate('/')}>Go Home</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // No active event found
  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{
      background: 'var(--gradient-primary)'
    }}>
      <div className="w-full max-w-md">
        {/* Header with controls */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg">
              <Music className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold theme-text-primary">{brandCode} Events</h1>
              <p className="text-xs theme-text-secondary">Brand Event Portal</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>

        <Card className="backdrop-blur-xl theme-card shadow-2xl">
          <CardContent className="pt-12 pb-12 text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg mx-auto mb-6">
              <Music className="w-8 h-8 text-white" />
            </div>
            
            <h2 className="text-xl sm:text-2xl font-bold theme-text-primary mb-2">
              {brandCode} Events
            </h2>
            
            <p className="theme-text-secondary mb-6">
              No active {brandCode} event happening right now.
            </p>

            <div className="space-y-3">
              <Button 
                onClick={() => navigate('/')}
                className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Go Home
              </Button>
              
              <Button 
                variant="outline"
                onClick={() => navigate('/dj/events')}
                className="w-full"
              >
                <Calendar className="w-4 h-4 mr-2" />
                View All Events
              </Button>
              
              <p className="text-xs theme-text-secondary">
                Check back soon for the next {brandCode} event!
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

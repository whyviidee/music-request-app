import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { ArrowLeft, Calendar, MapPin, Clock, Sparkles, Copy, Download, Lock, Globe, Tag, ChevronDown, X } from 'lucide-react'
import { generateEventCode, generateUniqueEventCode, isValidEventCode } from '@/lib/eventCodeGenerator'
import { id } from '@instantdb/react'
import QRCode from 'react-qr-code'
import { createBrandedEvent, getAllBrands, isValidBrandCode, normalizeBrandCode } from '@/services/brandService'
import { calculateEventTimes } from '@/lib/eventTimeUtils'
import { ThemeToggle } from '@/components/ThemeToggle'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import Logo from '@/components/Logo'

export function CreateEventPage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()

  // Form state
  const [eventName, setEventName] = useState('')
  const [venue, setVenue] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [startTime, setStartTime] = useState('00:00')
  const [accessCode, setAccessCode] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Branded events state
  const [isBranded, setIsBranded] = useState(false)
  const [brandCode, setBrandCode] = useState('')
  const [availableBrands, setAvailableBrands] = useState<string[]>([])
  const [showBrandInput, setShowBrandInput] = useState(false)
  const [showBrandDropdown, setShowBrandDropdown] = useState(false)
  const [filteredBrands, setFilteredBrands] = useState<string[]>([])
  const [isBrandSelected, setIsBrandSelected] = useState(false)
  const [createdEvent, setCreatedEvent] = useState<any>(null)
  const [existingAccessCodes, setExistingAccessCodes] = useState<string[]>([])
  const [codeError, setCodeError] = useState('')

  const handleGenerateCode = () => {
    try {
      const newCode = generateUniqueEventCode(existingAccessCodes)
      setAccessCode(newCode)
      setCodeError('')
    } catch (error) {
      setCodeError('Unable to generate unique code. Please try again.')
    }
  }

  const handleAccessCodeChange = (newCode: string) => {
    setAccessCode(newCode)
    
    // Validate format
    if (newCode && !isValidEventCode(newCode)) {
      setCodeError('Access code must be exactly 4 digits')
      return
    }
    
    // Check for duplicates
    if (newCode && existingAccessCodes.includes(newCode)) {
      setCodeError('This access code is already in use. Please choose a different one.')
      return
    }
    
    setCodeError('')
  }

  // Load existing brand codes and access codes using useQuery
  const { data: brandData } = db.useQuery({
    events: {
      $: {}
    }
  })

  // Extract unique brand codes and access codes from the data
  useEffect(() => {
    if (brandData) {
      const events = (brandData as any)?.events || []
      
      // Extract brand codes
      const brands = [...new Set(events
        .map((e: any) => e.brand_code)
        .filter((code: any) => code && typeof code === 'string')
      )].sort() as string[]
      setAvailableBrands(brands)
      
      // Extract access codes
      const accessCodes = events
        .map((e: any) => e.access_code)
        .filter((code: any) => code && typeof code === 'string')
      setExistingAccessCodes(accessCodes)
    }
  }, [brandData])

  // Generate initial unique access code when existing codes are loaded
  useEffect(() => {
    if (existingAccessCodes.length > 0 && !accessCode) {
      // Generate initial unique code when we have existing codes and no current code
      try {
        const newCode = generateUniqueEventCode(existingAccessCodes)
        setAccessCode(newCode)
      } catch (error) {
        // If we can't generate a unique code, use a random one
        setAccessCode(generateEventCode())
        console.warn('Could not generate unique initial access code')
      }
    } else if (existingAccessCodes.length === 0 && !accessCode) {
      // If no existing codes, just generate a random one
      setAccessCode(generateEventCode())
    }
  }, [existingAccessCodes]) // Removed accessCode from dependencies to prevent infinite loop

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    // Validate access code
    if (!isValidEventCode(accessCode)) {
      setError('Access code must be exactly 4 digits')
      setIsSubmitting(false)
      return
    }

    if (existingAccessCodes.includes(accessCode)) {
      setError('This access code is already in use. Please choose a different one.')
      setIsSubmitting(false)
      return
    }

    try {
      // Calculate event times (handles overnight events, always 6 hours duration)
      const { startsAt, endsAt } = calculateEventTimes(eventDate, startTime)
      const now = new Date().toISOString()

      let eventId: string

      if (isBranded && brandCode) {
        // Create branded event with unique access code
        const normalizedBrandCode = normalizeBrandCode(brandCode)
        
        // First, deactivate all previous events for this brand
        const previousEvents = ((brandData as any)?.events || []).filter((e: any) => 
          e.brand_code === normalizedBrandCode && e.is_active
        )
        
        if (previousEvents.length > 0) {
          console.log('🔄 Deactivating', previousEvents.length, 'previous events for brand:', normalizedBrandCode)
          await db.transact(
            previousEvents.map((event: any) => 
              (db.tx as any).events[event.id].update({ is_active: false })
            )
          )
        }
        
        eventId = await createBrandedEvent({
          dj_id: user?.id || '',
          name: eventName,
          venue: venue,
          access_code: accessCode, // This should be unique due to our validation
          qr_slug: accessCode,
          starts_at: startsAt,
          ends_at: endsAt,
          is_active: true,
          is_private: isPrivate,
        }, normalizedBrandCode)
      } else {
        // Create regular event
        eventId = id()
        await db.transact([
          (db.tx as any).events[eventId].update({
            dj_id: user?.id || '',
            name: eventName,
            venue: venue,
            access_code: accessCode,
            qr_slug: accessCode,
            starts_at: startsAt,
            ends_at: endsAt,
            is_active: true,
            is_private: isPrivate,
            created_at: now,
            updated_at: now,
          }),
        ])
      }

      // Store created event for success modal
      setCreatedEvent({
        id: eventId,
        name: eventName,
        venue: venue,
        access_code: accessCode,
        starts_at: startsAt,
        is_private: isPrivate,
        brand_code: isBranded ? normalizeBrandCode(brandCode) : undefined,
      })
    } catch (err: any) {
      console.error('Failed to create event:', err)
      setError(err.message || 'Failed to create event')
      setIsSubmitting(false)
    }
  }

  const handleCopyCode = () => {
    const codeToCopy = createdEvent?.brand_code || createdEvent?.access_code || accessCode
    navigator.clipboard.writeText(codeToCopy)
    alert('Code copied!')
  }

  const handleCopyLink = () => {
    const link = createdEvent?.brand_code 
      ? `${window.location.origin}/brand/${createdEvent.brand_code}`
      : `${window.location.origin}/e/${accessCode}`
    navigator.clipboard.writeText(link)
    alert('Link copied!')
  }

  const handleDownloadQR = () => {
    const svg = document.getElementById('qr-code-svg')
    if (!svg) return

    // Convert SVG to canvas
    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    canvas.width = 512
    canvas.height = 512

    img.onload = () => {
      // White background
      ctx!.fillStyle = 'white'
      ctx!.fillRect(0, 0, 512, 512)
      // Draw QR
      ctx!.drawImage(img, 0, 0, 512, 512)
      // Download
      const link = document.createElement('a')
      link.download = `${createdEvent.name.replace(/\s/g, '-')}-QR.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    }

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData)
  }

  // Brand code dropdown handlers
  const handleBrandCodeChange = (value: string) => {
    const normalizedValue = value.toUpperCase()
    setBrandCode(normalizedValue)
    setIsBrandSelected(false) // Reset selection status when typing
    
    // Filter available brands based on input
    const filtered = availableBrands.filter(brand => 
      brand.toLowerCase().includes(normalizedValue.toLowerCase())
    )
    setFilteredBrands(filtered)
    setShowBrandDropdown(filtered.length > 0 && normalizedValue.length > 0)
  }

  const handleBrandCodeSelect = (selectedBrand: string) => {
    setBrandCode(selectedBrand)
    setIsBrandSelected(true) // Mark as selected from dropdown
    setShowBrandDropdown(false)
  }

  const handleBrandCodeClear = () => {
    setBrandCode('')
    setIsBrandSelected(false)
    setShowBrandDropdown(false)
  }

  const handleBrandCodeFocus = () => {
    if (availableBrands.length > 0) {
      setFilteredBrands(availableBrands)
      setShowBrandDropdown(true)
    }
  }

  const handleBrandCodeBlur = () => {
    // Delay hiding dropdown to allow for clicks
    setTimeout(() => setShowBrandDropdown(false), 200)
  }

  // Success modal
  if (createdEvent) {
    const eventLink = createdEvent.brand_code 
      ? `${window.location.origin}/brand/${createdEvent.brand_code}`
      : `${window.location.origin}/e/${createdEvent.access_code}`
    
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{
        background: 'var(--gradient-primary)'
      }}>
        <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl max-w-2xl w-full">
          <CardHeader>
            <CardTitle className="text-3xl font-bold text-center text-gray-800">
              ✅ Event Created!
            </CardTitle>
            <CardDescription className="text-center text-gray-600">
              {createdEvent.brand_code ? (
                <div className="space-y-2">
                  <p>🏷️ <strong>Branded Event:</strong> {createdEvent.brand_code}</p>
                  <p className="text-sm">
                    {createdEvent.is_private 
                      ? '🔒 Private event - Share the QR code only with invited guests'
                      : '🌐 Public event - QR code will always redirect to current active event'
                    }
                  </p>
                </div>
              ) : (
                <p>
                  {createdEvent.is_private 
                    ? '🔒 Private event - Share the code or QR only with invited guests'
                    : '🌐 Public event - Guests can find it on the home page or use the code'
                  }
                </p>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Access Code */}
            <div className="text-center p-6 bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl">
              <p className="text-white text-sm font-medium mb-2">
                {createdEvent.brand_code ? 'Brand Code' : 'Access Code'}
              </p>
              <p className="text-white text-5xl font-bold tracking-wider mb-2">
                {createdEvent.brand_code || createdEvent.access_code}
              </p>
              <p className="text-white/80 text-sm">
                {createdEvent.brand_code 
                  ? 'Same QR code works for all events in this series!'
                  : 'Share this code at the party!'
                }
              </p>
            </div>

            {/* QR Code */}
            <div className="bg-white rounded-xl p-8 text-center">
              <div className="w-64 h-64 mx-auto mb-4 flex items-center justify-center">
                <QRCode
                  id="qr-code-svg"
                  value={eventLink}
                  size={256}
                  level="H"
                  className="w-full h-full"
                />
              </div>
              <p className="text-sm text-gray-600 font-medium">Scan to join the party!</p>
              <p className="text-xs text-gray-500 mt-1 break-all">{eventLink}</p>
            </div>

            {/* Share Options */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Button
                onClick={handleCopyCode}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Copy className="w-4 h-4" />
                Copy Code
              </Button>
              <Button
                onClick={handleCopyLink}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Copy className="w-4 h-4" />
                Copy Link
              </Button>
              <Button
                onClick={handleDownloadQR}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download QR
              </Button>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                onClick={() => navigate('/dj/events')}
                className="flex-1 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white"
              >
                Go to Dashboard →
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden" style={{
      background: 'var(--gradient-primary)'
    }}>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <Card className="backdrop-blur-xl theme-card-enhanced shadow-2xl max-w-2xl w-full">
          <CardHeader>
            <div className="flex items-center gap-4 mb-4">
              <button
                onClick={() => navigate('/dj/events')}
                className="p-2 hover:bg-white/40 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 theme-text-medium-contrast" />
              </button>
              <Logo size="md" onClick={() => navigate('/home')} />
              <div className="flex-1">
                <CardTitle className="text-2xl font-bold theme-text-high-contrast">
                  Create New Event
                </CardTitle>
                <CardDescription className="theme-text-medium-contrast">
                  Set up your party and generate an access code
                </CardDescription>
              </div>
              <ThemeToggle />
              <LanguageSwitcher />
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Event Name */}
              <div className="space-y-2">
                <label htmlFor="eventName" className="text-sm font-medium theme-text-medium-contrast flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Event Name *
                </label>
                <Input
                  id="eventName"
                  type="text"
                  placeholder="e.g., Summer Party 2025"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="theme-input"
                  required
                />
              </div>

              {/* Venue */}
              <div className="space-y-2">
                <label htmlFor="venue" className="text-sm font-medium theme-text-medium-contrast flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Venue *
                </label>
                <Input
                  id="venue"
                  type="text"
                  placeholder="e.g., Club XYZ"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="theme-input"
                  required
                />
              </div>

              {/* Privacy Setting */}
              <div className="space-y-3">
                <label className="text-sm font-medium text-gray-700 block">
                  Event Privacy
                </label>
                
                <div className="grid grid-cols-2 gap-3">
                  {/* Public Option */}
                  <button
                    type="button"
                    onClick={() => setIsPrivate(false)}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      !isPrivate
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 bg-white/60 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <Globe className={`w-6 h-6 ${!isPrivate ? 'text-purple-600' : 'text-gray-400'}`} />
                      <span className={`font-semibold ${!isPrivate ? 'text-purple-700' : 'text-gray-600'}`}>
                        Public
                      </span>
                      <span className="text-xs text-gray-500 text-center">
                        Visible to all users
                      </span>
                    </div>
                  </button>

                  {/* Private Option */}
                  <button
                    type="button"
                    onClick={() => setIsPrivate(true)}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      isPrivate
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 bg-white/60 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <Lock className={`w-6 h-6 ${isPrivate ? 'text-purple-600' : 'text-gray-400'}`} />
                      <span className={`font-semibold ${isPrivate ? 'text-purple-700' : 'text-gray-600'}`}>
                        Private
                      </span>
                      <span className="text-xs text-gray-500 text-center">
                        Code/QR only
                      </span>
                    </div>
                  </button>
                </div>

                {/* Info Box */}
                {isPrivate ? (
                  <div className="p-3 rounded-lg bg-blue-100/80 border border-blue-200">
                    <p className="text-xs text-blue-800">
                      🔒 This event will not appear in the public event list. 
                      Guests can only join with the access code or QR code.
                    </p>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-green-100/80 border border-green-200">
                    <p className="text-xs text-green-800">
                      🌐 This event will be visible to all logged-in users on the home page.
                    </p>
                  </div>
                )}
              </div>

              {/* Branded Events */}
              <div className="space-y-3">
                <label className="text-sm font-medium text-gray-700 block">
                  Event Type
                </label>
                
                <div className="grid grid-cols-2 gap-3">
                  {/* Regular Event */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsBranded(false)
                      setBrandCode('')
                      setShowBrandInput(false)
                    }}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      !isBranded
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 bg-white/60 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <Sparkles className={`w-6 h-6 ${!isBranded ? 'text-purple-600' : 'text-gray-400'}`} />
                      <span className={`font-semibold ${!isBranded ? 'text-purple-700' : 'text-gray-600'}`}>
                        Regular Event
                      </span>
                      <span className="text-xs text-gray-500 text-center">
                        One-time event
                      </span>
                    </div>
                  </button>

                  {/* Branded Event */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsBranded(true)
                      setShowBrandInput(true)
                    }}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      isBranded
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 bg-white/60 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <Tag className={`w-6 h-6 ${isBranded ? 'text-purple-600' : 'text-gray-400'}`} />
                      <span className={`font-semibold ${isBranded ? 'text-purple-700' : 'text-gray-600'}`}>
                        Branded Event
                      </span>
                      <span className="text-xs text-gray-500 text-center">
                        Recurring series
                      </span>
                    </div>
                  </button>
                </div>

                {/* Brand Code Input */}
                {isBranded && showBrandInput && (
                  <div className="space-y-3 p-4 bg-purple-50/80 rounded-lg border border-purple-200">
                    <label className="text-sm font-medium text-gray-700">
                      Brand Code *
                    </label>
                    <div className="space-y-2 relative">
                      {/* Show tag if selected from dropdown, otherwise show input */}
                      {isBrandSelected && brandCode ? (
                        <div className="flex items-center gap-2 p-3 bg-gradient-to-r from-purple-100 to-blue-100 border border-purple-300 rounded-lg">
                          <div className="flex items-center gap-2 flex-1">
                            <Tag className="w-4 h-4 text-purple-600" />
                            <span className="font-mono font-semibold text-purple-800">{brandCode}</span>
                            <span className="text-xs bg-purple-200 text-purple-700 px-2 py-1 rounded-full font-medium">
                              Selected
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleBrandCodeClear}
                            className="p-1 hover:bg-purple-200 rounded-full transition-colors"
                            title="Clear selection"
                          >
                            <X className="w-4 h-4 text-purple-600" />
                          </button>
                        </div>
                      ) : (
                        <div className="relative">
                          <Input
                            type="text"
                            placeholder="e.g., REMEMBER, SUMMER, WINTER"
                            value={brandCode}
                            onChange={(e) => handleBrandCodeChange(e.target.value)}
                            onFocus={handleBrandCodeFocus}
                            onBlur={handleBrandCodeBlur}
                            className="bg-white/60 border-white/60 text-gray-800 font-mono pr-8"
                            maxLength={20}
                            required
                          />
                          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                        </div>
                      )}
                      
                      {/* Dropdown */}
                      {showBrandDropdown && filteredBrands.length > 0 && (
                        <div className="absolute top-full left-0 right-0 z-10 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                          {filteredBrands.map((brand) => (
                            <button
                              key={brand}
                              type="button"
                              onClick={() => handleBrandCodeSelect(brand)}
                              className="w-full px-4 py-2 text-left hover:bg-purple-50 text-gray-800 font-mono text-sm border-b border-gray-100 last:border-b-0"
                            >
                              <div className="flex items-center gap-2">
                                <Tag className="w-3 h-3 text-purple-600" />
                                <span>{brand}</span>
                                <span className="text-xs text-gray-500 ml-auto">Existing</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                      
                      {/* Suggestions */}
                      {availableBrands.length > 0 && !isBrandSelected && (
                        <p className="text-xs text-gray-600">
                          💡 Existing brands: {availableBrands.join(', ')}
                        </p>
                      )}
                    </div>
                    <p className="text-xs text-gray-600">
                      This creates a reusable QR code for all {brandCode || 'BRAND'} events. 
                      Same QR code will always redirect to the current active event.
                    </p>
                  </div>
                )}

                {/* Info Box */}
                {isBranded ? (
                  <div className="p-3 rounded-lg bg-purple-100/80 border border-purple-200">
                    <p className="text-xs text-purple-800">
                      🏷️ Branded events create a reusable QR code. When you create a new event 
                      with the same brand code, it automatically becomes the current active event 
                      and the old one becomes inactive.
                    </p>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-gray-100/80 border border-gray-200">
                    <p className="text-xs text-gray-700">
                      📅 Regular events get a unique access code and QR code for this specific event only.
                    </p>
                  </div>
                )}
              </div>

              {/* Access Code */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Access Code *
                </label>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    value={accessCode}
                    onChange={(e) => handleAccessCodeChange(e.target.value)}
                    className="bg-white/60 border-white/60 text-gray-800 font-mono text-lg font-bold"
                    maxLength={4}
                    required
                  />
                  <Button
                    type="button"
                    onClick={handleGenerateCode}
                    variant="outline"
                    className="px-4"
                  >
                    🎲 Random
                  </Button>
                </div>
                <p className="text-xs text-gray-600">
                  4 digits - guests will use this to join the event
                </p>
                {codeError && (
                  <p className="text-xs text-red-600 mt-1">
                    {codeError}
                  </p>
                )}
              </div>

              {/* Event Date */}
              <div className="space-y-2">
                <label htmlFor="eventDate" className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Event Date *
                </label>
                <Input
                  id="eventDate"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="bg-white/60 border-white/60 text-gray-800"
                  required
                />
              </div>

              {/* Times */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="startTime" className="text-sm font-medium text-gray-700 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Start Time *
                  </label>
                  <Input
                    id="startTime"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="bg-white/60 border-white/60 text-gray-800"
                    required
                  />
                </div>
              </div>

              <p className="text-xs text-gray-600 bg-blue-100/60 p-3 rounded-lg">
                ℹ️ Events last 6 hours automatically. Midnight events start the next day.
              </p>

              {/* Error */}
              {error && (
                <div className="p-3 rounded-lg bg-red-100/80 border border-red-200 text-red-700 text-sm">
                  {error}
                </div>
              )}

              {/* Submit */}
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/dj/events')}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white"
                >
                  {isSubmitting ? 'Creating...' : 'Create Event'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}


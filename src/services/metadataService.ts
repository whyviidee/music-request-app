/**
 * Serviço de Metadados
 * Orquestra a obtenção de metadados do Spotify e cache na InstantDB
 * Melhorado com sistema de matching inteligente e confirmação do DJ
 */

import { spotifyAPI, type TrackMetadata } from './spotifyAPI'
import { db } from '@/lib/instant'
import { getBPMFallback } from './bpmAPI'
import { 
  calculateConfidenceScore, 
  generateSuggestions, 
  formatConfidenceScore,
  type SongMatch 
} from './songMatchingService'

export interface MetadataResult {
  success: boolean
  metadata: TrackMetadata | null
  error?: string
  confidence?: number
  suggestions?: string[]
  source?: 'database' | 'spotify' | 'openai'
  processingTime?: number
}

export interface EnhancedMetadataResult extends MetadataResult {
  matches?: SongMatch[]
  bestMatch?: SongMatch
  needsConfirmation?: boolean
  confirmationType?: 'database' | 'online'
}

/**
 * Fetch metadata for a song and optionally cache it
 */
export async function fetchSongMetadata(
  title: string,
  artist: string,
  options: {
    cache?: boolean
    requestId?: string
  } = {}
): Promise<MetadataResult> {
  try {
    console.log('🔍 Fetching metadata for:', title, '-', artist)

    // First, check if we already have this song in our database
    const existingMetadata = await findExistingSongMetadata(title, artist)
    if (existingMetadata) {
      console.log('✅ Found existing metadata in database:', existingMetadata.title)
      
      // If requestId provided, update the request with cached metadata
      if (options.requestId) {
        await updateRequestMetadata(options.requestId, existingMetadata)
      }

      return {
        success: true,
        metadata: existingMetadata,
      }
    }

    console.log('🆕 No existing metadata found, fetching from Spotify...')

    // Fetch from Spotify
    const metadata = await spotifyAPI.getTrackMetadata(title, artist)

    if (!metadata) {
      return {
        success: false,
        metadata: null,
        error: 'Song not found on Spotify',
      }
    }

    // ✅ BPM Fallback System: Spotify → MusicBrainz
    console.log('🎚️ Checking BPM data...')
    console.log('   Spotify BPM:', metadata.bpm || 'null')
    console.log('   Spotify Title:', metadata.title)
    console.log('   Spotify Artist:', metadata.artist)
    
    if (!metadata.bpm) {
      console.log('⚠️ No BPM from Spotify, trying OpenAI...')
      
      // Pass both user input AND Spotify's full metadata to OpenAI for best accuracy
      const fallbackResult = await getBPMFallback(
        title,                    // User's original input
        artist,                   // User's original input
        metadata.title,           // Spotify's corrected title ✅
        metadata.artist,          // Spotify's corrected artist ✅
        {
          album: metadata.album || undefined,
          year: metadata.year,
          genre: metadata.genre || undefined,
          energy: metadata.energy || undefined,
          danceability: metadata.danceability || undefined,
          popularity: metadata.popularity,
        }
      )

      if (fallbackResult.bpm) {
        console.log(`✅ Found BPM from ${fallbackResult.source}:`, fallbackResult.bpm)
        metadata.bpm = fallbackResult.bpm
        metadata.confidence = fallbackResult.confidence
      } else {
        console.log('❌ Could not find BPM from Spotify or MusicBrainz')
        metadata.confidence = 'low'
      }
    } else {
      console.log('✅ Using BPM from Spotify:', metadata.bpm)
      metadata.confidence = 'high'
      
      // Check for BPM issues if we got it from Spotify
      const bpmCheck = spotifyAPI.detectBPMIssues(metadata.bpm)
      if (bpmCheck.warning) {
        console.warn(
          `⚠️ BPM might be wrong: ${metadata.bpm} BPM (try ${bpmCheck.suggestion}?)`
        )
      }
    }

    // If requestId provided, update the request with metadata
    if (options.requestId) {
      await updateRequestMetadata(options.requestId, metadata)
    }

    return {
      success: true,
      metadata,
    }
  } catch (error: any) {
    console.error('❌ Metadata fetch failed:', error)
    return {
      success: false,
      metadata: null,
      error: error.message || 'Unknown error',
    }
  }
}

/**
 * Update a request with fetched metadata
 */
export async function updateRequestMetadata(
  requestId: string,
  metadata: TrackMetadata
): Promise<void> {
  try {
    console.log('💾 Updating request metadata:', {
      requestId,
      bpm: metadata.bpm,
      genre: metadata.genre,
      year: metadata.year,
      album: metadata.album,
    })

    await db.transact([
      (db.tx as any).requests[requestId].update({
        // Core metadata
        title: metadata.title, // Use corrected Spotify title
        artist: metadata.artist, // Use corrected Spotify artist
        album: metadata.album,
        year: metadata.year,
        genre: metadata.genre,
        
        // BPM data
        bpm: metadata.bpm,
        bpm_source: 'spotify',
        bpm_confidence: metadata.confidence,
        bpm_flags: metadata.bpm && spotifyAPI.detectBPMIssues(metadata.bpm).warning
          ? ['double_half_warning']
          : [],
        
        // Additional metadata
        energy: metadata.energy,
        danceability: metadata.danceability,
        key: metadata.key,
        mode: metadata.mode,
        popularity: metadata.popularity,
        album_art: metadata.albumArt,
        
        // Spotify data
        spotify_id: metadata.spotifyId,
        spotify_url: metadata.spotifyUrl,
        
        // External IDs
        external_ids: {
          spotify: metadata.spotifyId,
        },
        
        // Status
        metadata_status: 'found',
        updated_at: new Date().toISOString(),
      }),
    ])

    console.log('✅ Request metadata updated:', requestId)
  } catch (error) {
    console.error('❌ Failed to update request metadata:', error)
    throw error
  }
}

/**
 * Refresh metadata for an existing request
 */
export async function refreshRequestMetadata(requestId: string, request: any): Promise<MetadataResult> {
  console.log('🔄 Refreshing metadata for request:', requestId)
  
  return await fetchSongMetadata(
    request.input_title || request.title,
    request.input_artist || request.artist,
    { requestId }
  )
}

/**
 * Batch fetch metadata for multiple requests
 */
export async function batchFetchMetadata(
  requests: Array<{ id: string; title: string; artist: string }>
): Promise<void> {
  console.log(`📦 Batch fetching metadata for ${requests.length} requests`)

  for (const request of requests) {
    try {
      await fetchSongMetadata(request.title, request.artist, {
        requestId: request.id,
      })
      
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100))
    } catch (error) {
      console.error(`Failed to fetch metadata for ${request.title}:`, error)
    }
  }

  console.log('✅ Batch metadata fetch complete')
}

/**
 * Get formatted BPM display with warning
 */
export function formatBPM(bpm: number | null): {
  display: string
  warning: boolean
  suggestion: string | null
} {
  if (!bpm) {
    return { display: 'Unknown', warning: false, suggestion: null }
  }

  const check = spotifyAPI.detectBPMIssues(bpm)
  
  return {
    display: `${bpm} BPM`,
    warning: check.warning,
    suggestion: check.suggestion ? `or ${check.suggestion}?` : null,
  }
}

/**
 * Find existing song metadata in the database
 * Checks for songs with similar title and artist
 */
async function findExistingSongMetadata(
  title: string,
  artist: string
): Promise<TrackMetadata | null> {
  try {
    // This function should be used with db.useQuery in React components
    // For now, we'll implement a simple check using the requests table
    console.log('🔍 Searching database for:', title, '-', artist)
    
    // Note: In a real implementation, this would use db.useQuery in a React component
    // For now, we'll return null to indicate no cached data found
    // The actual database search should be implemented in the React component
    // that calls this service
    
    return null
  } catch (error) {
    console.error('Failed to search existing metadata:', error)
    return null
  }
}


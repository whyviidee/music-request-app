/**
 * Simplified BPM Fallback Service
 * Spotify → OpenAI → Genre Estimation
 */

import { fetchBPMFromOpenAI } from './openaiAPI'

interface BPMResult {
  bpm: number | null
  source: 'spotify' | 'openai' | 'estimated' | 'dj_verified'
  confidence: 'high' | 'medium' | 'low'
}

/**
 * Estimate BPM based on genre (last resort fallback)
 */
function estimateBPMFromGenre(genre: string | null): BPMResult | null {
  if (!genre) return null

  const genreLower = genre.toLowerCase()
  
  // Common BPM ranges by genre
  const bpmMap: Record<string, number> = {
    'hip hop': 90,
    'rap': 90,
    'trap': 140,
    'pop': 120,
    'rock': 120,
    'punk': 180,
    'metal': 160,
    'techno': 130,
    'house': 125,
    'trance': 138,
    'dubstep': 140,
    'drum and bass': 174,
    'reggae': 80,
    'reggaeton': 95,
    'dembow': 95,
    'dancehall': 100,
    'edm': 128,
    'electronic': 128,
    'disco': 120,
    'funk': 110,
    'soul': 95,
    'r&b': 90,
    'jazz': 120,
    'blues': 90,
    'country': 120,
    'folk': 100,
  }

  for (const [key, bpm] of Object.entries(bpmMap)) {
    if (genreLower.includes(key)) {
      console.log(`📊 Estimated BPM from genre "${genre}": ${bpm}`)
      return {
        bpm,
        source: 'estimated',
        confidence: 'low',
      }
    }
  }

  return null
}

/**
 * Simplified BPM Fallback System
 * Priority: Spotify → OpenAI (with full Spotify context) → Genre Estimation
 */
export async function getBPMFallback(
  userInputTitle: string,
  userInputArtist: string,
  spotifyTitle: string | null,
  spotifyArtist: string | null,
  spotifyData?: {
    album?: string | null
    year?: number | null
    genre?: string | null
    energy?: number
    danceability?: number
    popularity?: number
  }
): Promise<BPMResult> {
  const { album, year, genre, energy, danceability, popularity } = spotifyData || {}

  console.log('⚠️ No BPM from Spotify, trying OpenAI with full Spotify context...')

  // 1. Ask OpenAI with ALL Spotify metadata for best accuracy
  if (spotifyTitle && spotifyArtist) {
    console.log('🤖 Asking OpenAI with Spotify data:', {
      title: spotifyTitle,
      artist: spotifyArtist,
      album,
      year,
      genre,
      energy,
      danceability,
      popularity,
    })

    const openaiResult = await fetchBPMFromOpenAI(
      spotifyTitle,
      spotifyArtist,
      {
        album: album || undefined,
        year: year || undefined,
        genre: genre || undefined,
        energy,
        danceability,
        popularity,
      }
    )

    if (openaiResult && openaiResult.bpm) {
      console.log('✅ OpenAI found BPM:', openaiResult.bpm, '(confidence:', openaiResult.confidence, ')')
      console.log('   Reasoning:', openaiResult.reasoning)
      return {
        bpm: openaiResult.bpm,
        source: openaiResult.source,
        confidence: openaiResult.confidence,
      }
    } else {
      console.log('❌ OpenAI: Could not determine BPM')
    }
  }

  // 2. Last resort: estimate from genre
  if (genre) {
    console.log('📊 [Last Resort] Estimating BPM from genre:', genre)
    const estimated = estimateBPMFromGenre(genre)
    if (estimated && estimated.bpm) {
      console.log('⚠️ Using estimated BPM:', estimated.bpm, '(DJ should verify!)')
      return estimated
    }
  }

  // 3. Nothing found
  console.log('❌ Could not find BPM from any source (Spotify, OpenAI, or genre)')
  return {
    bpm: null,
    source: 'estimated',
    confidence: 'low',
  }
}

export type { BPMResult }

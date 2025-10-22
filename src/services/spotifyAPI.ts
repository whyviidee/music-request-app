/**
 * Spotify API Service
 * Handles authentication and API calls to Spotify Web API
 */

interface SpotifyAuthResponse {
  access_token: string
  token_type: string
  expires_in: number
}

interface SpotifyTrack {
  id: string
  name: string
  artists: Array<{ id?: string; name: string }>
  album: {
    name: string
    images: Array<{ url: string; height: number; width: number }>
    release_date: string
  }
  duration_ms: number
  popularity: number
  external_urls: {
    spotify: string
  }
}

interface SpotifySearchResponse {
  tracks: {
    items: SpotifyTrack[]
  }
}

interface SpotifyAudioFeatures {
  tempo: number // BPM
  time_signature: number
  key: number
  mode: number
  energy: number
  danceability: number
  loudness: number
  speechiness: number
  acousticness: number
  instrumentalness: number
  liveness: number
  valence: number
}

export interface TrackMetadata {
  spotifyId: string
  title: string
  artist: string
  album: string
  year: number
  albumArt: string | null
  bpm: number | null
  genre: string | null
  energy: number | null
  danceability: number | null
  key: number | null
  mode: number | null
  popularity: number
  spotifyUrl: string
  confidence: 'high' | 'medium' | 'low'
  source: 'spotify'
}

class SpotifyAPI {
  private clientId: string
  private clientSecret: string
  private accessToken: string | null = null
  private tokenExpiry: number = 0

  constructor() {
    this.clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID || ''
    this.clientSecret = import.meta.env.VITE_SPOTIFY_CLIENT_SECRET || ''

    if (!this.clientId || !this.clientSecret) {
      console.error('Spotify credentials not found in environment variables')
    }
  }

  /**
   * Get access token using Client Credentials flow
   */
  private async getAccessToken(): Promise<string> {
    // Return cached token if still valid
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken
    }

    try {
      const response = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: 'Basic ' + btoa(`${this.clientId}:${this.clientSecret}`),
        },
        body: 'grant_type=client_credentials',
      })

      if (!response.ok) {
        throw new Error(`Spotify auth failed: ${response.status}`)
      }

      const data: SpotifyAuthResponse = await response.json()
      this.accessToken = data.access_token
      // Set expiry to 5 minutes before actual expiry for safety
      this.tokenExpiry = Date.now() + (data.expires_in - 300) * 1000

      return this.accessToken
    } catch (error) {
      console.error('Failed to get Spotify access token:', error)
      throw error
    }
  }

  /**
   * Search for a track on Spotify
   */
  async searchTrack(title: string, artist: string): Promise<SpotifyTrack | null> {
    try {
      const token = await this.getAccessToken()
      
      // Build search query
      const query = `track:${title} artist:${artist}`
      const encodedQuery = encodeURIComponent(query)

      const response = await fetch(
        `https://api.spotify.com/v1/search?q=${encodedQuery}&type=track&limit=1`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error(`Spotify search failed: ${response.status}`)
      }

      const data: SpotifySearchResponse = await response.json()

      if (data.tracks.items.length === 0) {
        console.log('No track found on Spotify for:', title, artist)
        return null
      }

      // Return the most popular (first) result
      return data.tracks.items[0]
    } catch (error) {
      console.error('Spotify search error:', error)
      return null
    }
  }

  /**
   * Get audio features (BPM, energy, etc.) for a track
   */
  async getAudioFeatures(trackId: string): Promise<SpotifyAudioFeatures | null> {
    try {
      const token = await this.getAccessToken()

      const response = await fetch(
        `https://api.spotify.com/v1/audio-features/${trackId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error(`Spotify audio features failed: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Spotify audio features error:', error)
      return null
    }
  }

  /**
   * Get artist's genres
   */
  async getArtistGenres(artistId: string): Promise<string[]> {
    try {
      const token = await this.getAccessToken()

      const response = await fetch(
        `https://api.spotify.com/v1/artists/${artistId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error(`Spotify artist fetch failed: ${response.status}`)
      }

      const data = await response.json()
      return data.genres || []
    } catch (error) {
      console.error('Spotify artist genres error:', error)
      return []
    }
  }

  /**
   * Get complete metadata for a song (main entry point)
   */
  async getTrackMetadata(title: string, artist: string): Promise<TrackMetadata | null> {
    try {
      console.log('🎵 Fetching metadata for:', title, '-', artist)

      // 1. Search for the track
      const track = await this.searchTrack(title, artist)
      if (!track) {
        console.log('❌ Track not found on Spotify')
        return null
      }

      console.log('✅ Found track:', track.name, 'by', track.artists[0].name)

      // 2. Get audio features (BPM, energy, etc.)
      const audioFeatures = await this.getAudioFeatures(track.id)
      console.log('🎚️ Audio features from Spotify:', {
        trackId: track.id,
        tempo: audioFeatures?.tempo,
        energy: audioFeatures?.energy,
        danceability: audioFeatures?.danceability,
      })

      // 3. Get artist genres
      const genres = await this.getArtistGenres(track.artists[0].id || '')

      // 4. Parse release year
      const year = parseInt(track.album.release_date.split('-')[0])

      // 5. Get album art (prefer medium size)
      const albumArt = track.album.images.find(img => img.height >= 300)?.url || 
                       track.album.images[0]?.url || 
                       null

      // 6. Determine confidence based on match quality
      const titleMatch = track.name.toLowerCase().includes(title.toLowerCase())
      const artistMatch = track.artists[0].name.toLowerCase().includes(artist.toLowerCase())
      const confidence: 'high' | 'medium' | 'low' = 
        titleMatch && artistMatch ? 'high' : 
        titleMatch || artistMatch ? 'medium' : 
        'low'

      const metadata: TrackMetadata = {
        spotifyId: track.id,
        title: track.name,
        artist: track.artists.map(a => a.name).join(', '),
        album: track.album.name,
        year,
        albumArt,
        bpm: audioFeatures ? Math.round(audioFeatures.tempo) : null,
        genre: genres.length > 0 ? genres[0] : null,
        energy: audioFeatures?.energy || null,
        danceability: audioFeatures?.danceability || null,
        key: audioFeatures?.key || null,
        mode: audioFeatures?.mode || null,
        popularity: track.popularity,
        spotifyUrl: track.external_urls.spotify,
        confidence,
        source: 'spotify',
      }

      console.log('✅ Metadata fetched:', metadata)
      return metadata
    } catch (error) {
      console.error('❌ Error fetching track metadata:', error)
      return null
    }
  }

  /**
   * Check if BPM might be double/half-time
   */
  detectBPMIssues(bpm: number): { warning: boolean; suggestion: number | null } {
    // For 90s/2000s/2010s music, typical range is 80-160 BPM
    if (bpm < 80) {
      return { warning: true, suggestion: bpm * 2 } // Might be half-time
    }
    if (bpm > 160) {
      return { warning: true, suggestion: Math.round(bpm / 2) } // Might be double-time
    }
    return { warning: false, suggestion: null }
  }
}

// Export singleton instance
export const spotifyAPI = new SpotifyAPI()

// Export types
export type { SpotifyTrack, SpotifyAudioFeatures }


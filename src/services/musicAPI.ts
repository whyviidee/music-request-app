import axios from 'axios';
import OpenAI from 'openai';

export interface MusicMetadata {
  title: string;
  artist: string;
  album?: string;
  year?: number;
  genre?: string;
  bpm?: number;
  bpm_source?: string;
  bpm_confidence?: string;
  bpm_flags?: string[];
  key?: string;
  energy?: number;
  danceability?: number;
  cover_url?: string;
  external_ids?: Record<string, any>;
  confidence: number;
  processing_time_ms: number;
}

export interface SearchResult {
  metadata: MusicMetadata;
  source: string;
  confidence: number;
}

class MusicAPIService {
  private readonly OPENAI_API_KEY = ''; // Disabled - quota exceeded
  private readonly openai: OpenAI;
  private readonly LASTFM_API_KEY = 'your_lastfm_api_key'; // You'll need to get this
  private readonly MUSICBRAINZ_USER_AGENT = 'MusicRequestApp/1.0.0';
  private readonly GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_API_KEY || '';
  private readonly GOOGLE_SEARCH_ENGINE_ID = import.meta.env.VITE_GOOGLE_SEARCH_ENGINE_ID || '';
  private readonly SERPER_API_KEY = import.meta.env.VITE_SERPER_API_KEY || ''; // Alternative to Google

  constructor() {
    this.openai = new OpenAI({
      apiKey: this.OPENAI_API_KEY,
      dangerouslyAllowBrowser: true // Required for client-side usage
    });
  }

  // Search using REAL free APIs only - NO MOCK DATA
  async searchMetadata(title: string, artist: string): Promise<SearchResult[]> {
    // Use only REAL free APIs - NO MOCK DATA
    
    const searchPromises = [
      this.searchMusicBrainz(title, artist),        // Free API - Real data
      this.searchLastFM(title, artist),            // Free API - Real data
    ];

    try {
      const results = await Promise.allSettled(searchPromises);
      const validResults: SearchResult[] = [];

      results.forEach((result) => {
        if (result.status === 'fulfilled' && result.value) {
          validResults.push(result.value);
        }
      });

      // Sort by confidence
      const sortedResults = validResults.sort((a, b) => {
        return b.confidence - a.confidence;
      });

      // Return up to 5 best matches for user selection
      return sortedResults.slice(0, 5);
    } catch (error) {
      console.error('Error searching metadata:', error);
      return [];
    }
  }

  // Search OpenAI for song metadata (HIGHEST PRIORITY)
  private async searchOpenAI(title: string, artist: string): Promise<SearchResult | null> {
    try {
      console.log(`🤖 Searching OpenAI for: "${title}" by "${artist}"`);
      
      const prompt = `You are a music database expert. Find accurate information about the following song:

Song Title: "${title}"
Artist: "${artist}"

Please provide ONLY the following information in JSON format (no additional text):
{
  "title": "exact song title",
  "artist": "original artist name",
  "album": "original album name (first release)",
  "year": release year (number),
  "genre": "primary genre",
  "bpm": BPM as integer (if known, otherwise null),
  "key": "musical key (if known)",
  "energy": energy level 0.0-1.0 (if known),
  "danceability": danceability 0.0-1.0 (if known),
  "similar_songs": ["list", "of", "3-5", "similar", "versions/remixes"]
}

IMPORTANT: 
- Find the ORIGINAL album and release year
- BPM must be accurate (not estimated)
- If you're not sure about a field, use null
- Return ONLY valid JSON, no markdown or explanations`;

      const completion = await this.openai.chat.completions.create({
        model: "gpt-4o", // Latest model
        messages: [
          {
            role: "system",
            content: "You are a precise music metadata database. Always return valid JSON with accurate song information."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.1, // Low temperature for factual accuracy
        max_tokens: 500
      });

      const responseText = completion.choices[0]?.message?.content?.trim();
      
      if (!responseText) {
        console.log('❌ OpenAI returned empty response');
        return null;
      }

      console.log('📝 OpenAI raw response:', responseText);

      // Parse the JSON response
      let parsedData;
      try {
        // Remove markdown code blocks if present
        const jsonText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        parsedData = JSON.parse(jsonText);
      } catch (parseError) {
        console.error('❌ Failed to parse OpenAI response:', parseError);
        return null;
      }

      // Validate and structure the metadata
      const metadata: MusicMetadata = {
        title: parsedData.title || title,
        artist: parsedData.artist || artist,
        album: parsedData.album || undefined,
        year: parsedData.year || undefined,
        genre: parsedData.genre || undefined,
        bpm: parsedData.bpm || undefined,
        bpm_source: parsedData.bpm ? 'openai' : 'none',
        bpm_confidence: parsedData.bpm ? 'high' : 'none',
        bpm_flags: [],
        key: parsedData.key || undefined,
        energy: parsedData.energy || undefined,
        danceability: parsedData.danceability || undefined,
        cover_url: undefined, // OpenAI doesn't provide images
        external_ids: {},
        confidence: 0.98, // OpenAI has very high confidence
        processing_time_ms: Date.now()
      };

      console.log('✅ OpenAI found:', metadata);

      return {
        metadata,
        source: 'OpenAI GPT-4',
        confidence: 0.98
      };
    } catch (error) {
      console.error('❌ OpenAI search error:', error);
      return null;
    }
  }

  // Search Google AI / Custom Search for song metadata
  private async searchGoogleAI(title: string, artist: string): Promise<SearchResult | null> {
    try {
      // Use Google Custom Search API to find song information
      const searchQuery = `${title} by ${artist} original album year BPM genre`;
      
      if (!this.GOOGLE_API_KEY || !this.GOOGLE_SEARCH_ENGINE_ID) {
        console.log('Google API credentials not configured');
        return null;
      }

      const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
        params: {
          key: this.GOOGLE_API_KEY,
          cx: this.GOOGLE_SEARCH_ENGINE_ID,
          q: searchQuery,
          num: 5 // Get top 5 results
        },
        timeout: 10000
      });

      if (!response.data.items || response.data.items.length === 0) {
        return null;
      }

      // Parse the search results to extract music metadata
      const firstResult = response.data.items[0];
      const snippet = firstResult.snippet || '';
      const title_text = firstResult.title || '';
      
      // Extract metadata from Google's search results
      const metadata = this.parseGoogleSearchResult(title_text, snippet, title, artist);
      
      if (metadata) {
        return {
          metadata,
          source: 'Google AI Search',
          confidence: 0.95 // Google results have high confidence
        };
      }

      return null;
    } catch (error) {
      console.error('Google AI search error:', error);
      return null;
    }
  }

  // Parse Google search results to extract music metadata
  private parseGoogleSearchResult(title_text: string, snippet: string, originalTitle: string, originalArtist: string): MusicMetadata | null {
    try {
      // Extract year (4-digit number)
      const yearMatch = snippet.match(/\b(19|20)\d{2}\b/);
      const year = yearMatch ? parseInt(yearMatch[0]) : undefined;

      // Extract BPM (number followed by "BPM")
      const bpmMatch = snippet.match(/(\d{2,3})\s*(bpm|BPM|beats per minute)/i);
      const bpm = bpmMatch ? parseInt(bpmMatch[1]) : undefined;

      // Extract genre (common music genres)
      const genrePatterns = ['pop', 'rock', 'hip hop', 'rap', 'r&b', 'electronic', 'dance', 'country', 'jazz', 'classical', 'metal', 'indie', 'folk', 'soul', 'funk', 'reggae', 'blues'];
      let genre = 'Unknown';
      for (const g of genrePatterns) {
        if (snippet.toLowerCase().includes(g)) {
          genre = g.charAt(0).toUpperCase() + g.slice(1);
          break;
        }
      }

      // Extract album name (often in quotes or after "from" or "album")
      const albumMatch = snippet.match(/(?:from|album|on)\s+["']([^"']+)["']/i) || 
                        snippet.match(/\b(?:album|from)\s+([A-Z][^,.\n]+)/);
      const album = albumMatch ? albumMatch[1].trim() : undefined;

      return {
        title: originalTitle,
        artist: originalArtist,
        album,
        year,
        genre,
        bpm,
        bpm_source: bpm ? 'web_search' : 'none',
        bpm_confidence: bpm ? 'high' : 'none',
        bpm_flags: [],
        key: undefined,
        energy: undefined,
        danceability: undefined,
        cover_url: undefined,
        external_ids: {},
        confidence: 0.95,
        processing_time_ms: Date.now()
      };
    } catch (error) {
      console.error('Error parsing Google search result:', error);
      return null;
    }
  }

  // Search using Serper API (alternative to Google Custom Search)
  private async searchSerperAPI(title: string, artist: string): Promise<SearchResult | null> {
    try {
      if (!this.SERPER_API_KEY) {
        console.log('Serper API key not configured');
        return null;
      }

      const searchQuery = `${title} by ${artist} song original album year BPM`;
      
      const response = await axios.post('https://google.serper.dev/search', {
        q: searchQuery,
        num: 5
      }, {
        headers: {
          'X-API-KEY': this.SERPER_API_KEY,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      });

      if (!response.data.organic || response.data.organic.length === 0) {
        return null;
      }

      const firstResult = response.data.organic[0];
      const snippet = firstResult.snippet || '';
      const title_text = firstResult.title || '';
      
      const metadata = this.parseGoogleSearchResult(title_text, snippet, title, artist);
      
      if (metadata) {
        return {
          metadata,
          source: 'Google Search (Serper)',
          confidence: 0.93
        };
      }

      return null;
    } catch (error) {
      console.error('Serper API search error:', error);
      return null;
    }
  }

  // Search Last.fm API
  private async searchLastFM(title: string, artist: string): Promise<SearchResult | null> {
    try {
      const response = await axios.get('https://ws.audioscrobbler.com/2.0/', {
        params: {
          method: 'track.getInfo',
          api_key: this.LASTFM_API_KEY,
          artist: artist,
          track: title,
          format: 'json'
        },
        timeout: 5000
      });

      const track = response.data.track;
      if (!track || track.name === '') return null;

      return {
        metadata: {
          title: track.name,
          artist: track.artist.name,
          album: track.album?.name,
          year: track.album?.releasedate ? new Date(track.album.releasedate).getFullYear() : undefined,
          genre: track.toptags?.tag?.[0]?.name,
          bpm: undefined, // Last.fm doesn't provide BPM
          bpm_source: 'none',
          bpm_confidence: 'none',
          bpm_flags: [],
          key: undefined,
          energy: undefined,
          danceability: undefined,
          cover_url: track.album?.image?.[2]?.['#text'],
          external_ids: {},
          confidence: 0.7,
          processing_time_ms: 800
        },
        source: 'Last.fm',
        confidence: 0.7
      };
    } catch (error) {
      console.error('Last.fm search error:', error);
      return null;
    }
  }

  // Search MusicBrainz API
  private async searchMusicBrainz(title: string, artist: string): Promise<SearchResult | null> {
    try {
      const response = await axios.get('https://musicbrainz.org/ws/2/recording', {
        params: {
          query: `recording:"${title}" AND artist:"${artist}"`,
          fmt: 'json',
          limit: 1
        },
        headers: {
          'User-Agent': this.MUSICBRAINZ_USER_AGENT
        },
        timeout: 5000
      });

      const recordings = response.data.recordings;
      if (!recordings || recordings.length === 0) return null;

      const recording = recordings[0];
      const release = recording.releases?.[0];

      return {
        metadata: {
          title: recording.title,
          artist: recording['artist-credit']?.[0]?.name || artist,
          album: release?.title,
          year: release?.date ? new Date(release.date).getFullYear() : undefined,
          genre: undefined,
          bpm: undefined,
          bpm_source: 'none',
          bpm_confidence: 'none',
          bpm_flags: [],
          key: undefined,
          energy: undefined,
          danceability: undefined,
          cover_url: undefined,
          external_ids: {
            musicbrainz_id: recording.id
          },
          confidence: 0.8,
          processing_time_ms: 1000
        },
        source: 'MusicBrainz',
        confidence: 0.8
      };
    } catch (error) {
      console.error('MusicBrainz search error:', error);
      return null;
    }
  }

  // Search Spotify via web scraping (for BPM and audio features)
  private async searchSpotifyWebSearch(title: string, artist: string): Promise<SearchResult | null> {
    try {
      // This would require a Spotify API key and proper implementation
      // For now, we'll simulate a web search for BPM data
      const searchQuery = `${title} ${artist} BPM tempo`;
      
      // In a real implementation, you would:
      // 1. Use Spotify Web API with proper authentication
      // 2. Search for the track
      // 3. Get audio features including BPM, energy, danceability
      // 4. Return structured data
      
      return null; // Placeholder for now
    } catch (error) {
      console.error('Spotify search error:', error);
      return null;
    }
  }

  // Search Tunebat for BPM data
  private async searchTunebat(title: string, artist: string): Promise<SearchResult | null> {
    try {
      // Tunebat provides BPM and key information
      // This would require web scraping or API access
      const searchQuery = `${title} ${artist}`;
      
      // In a real implementation, you would:
      // 1. Search Tunebat's database
      // 2. Extract BPM and key information
      // 3. Return structured data
      
      return null; // Placeholder for now
    } catch (error) {
      console.error('Tunebat search error:', error);
      return null;
    }
  }

  // Get BPM from web search using real APIs
  async getBPMFromWebSearch(title: string, artist: string): Promise<number | null> {
    try {
      // Try multiple BPM services
      const bpmPromises = [
        this.searchTunebatAPI(title, artist),
        this.searchSongBPM(title, artist),
        this.searchBPMDatabase(title, artist)
      ];

      const results = await Promise.allSettled(bpmPromises);
      
      for (const result of results) {
        if (result.status === 'fulfilled' && result.value) {
          return result.value;
        }
      }

      // If no API returns results, try web scraping
      return await this.scrapeBPMFromWeb(title, artist);
    } catch (error) {
      console.error('Web search BPM error:', error);
      return null;
    }
  }

  // Search Tunebat API for BPM data
  private async searchTunebatAPI(title: string, artist: string): Promise<number | null> {
    try {
      // Tunebat provides BPM data via their API
      const response = await axios.get(`https://tunebat.com/api/search`, {
        params: {
          q: `${title} ${artist}`,
          type: 'track'
        },
        timeout: 5000
      });

      if (response.data && response.data.tracks && response.data.tracks.length > 0) {
        const track = response.data.tracks[0];
        return track.bpm || null;
      }
      return null;
    } catch (error) {
      console.error('Tunebat API error:', error);
      return null;
    }
  }

  // Search SongBPM database
  private async searchSongBPM(title: string, artist: string): Promise<number | null> {
    try {
      // SongBPM has a searchable database
      const searchQuery = `${title} ${artist}`.replace(/\s+/g, '+');
      const response = await axios.get(`https://songbpm.com/search`, {
        params: { q: searchQuery },
        timeout: 5000
      });

      // Parse HTML response to extract BPM (this would need proper HTML parsing)
      // For now, return null as this requires more complex implementation
      return null;
    } catch (error) {
      console.error('SongBPM search error:', error);
      return null;
    }
  }

  // Search BPM database services
  private async searchBPMDatabase(title: string, artist: string): Promise<number | null> {
    try {
      // Use a music BPM database API
      const response = await axios.get('https://api.bpmdatabase.com/search', {
        params: {
          track: title,
          artist: artist
        },
        timeout: 5000
      });

      if (response.data && response.data.bpm) {
        return response.data.bpm;
      }
      return null;
    } catch (error) {
      console.error('BPM Database search error:', error);
      return null;
    }
  }

  // Web scraping fallback for BPM data
  private async scrapeBPMFromWeb(title: string, artist: string): Promise<number | null> {
    try {
      // This would use a web scraping service like Puppeteer or Cheerio
      // to search Google and extract BPM from search results
      console.log(`Would scrape BPM for: ${title} by ${artist}`);
      
      // For now, return null - in a real implementation, this would:
      // 1. Search Google for "{title} {artist} BPM"
      // 2. Parse the search results
      // 3. Extract BPM numbers from the results
      // 4. Return the most common/frequent BPM value
      
      return null;
    } catch (error) {
      console.error('Web scraping BPM error:', error);
      return null;
    }
  }

  // Search using Google Custom Search API (requires API key)
  async searchGoogleCustomSearch(query: string): Promise<any> {
    try {
      // This would require a Google Custom Search API key
      // const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
      //   params: {
      //     key: 'YOUR_API_KEY',
      //     cx: 'YOUR_SEARCH_ENGINE_ID',
      //     q: query
      //   }
      // });
      // return response.data;
      
      console.log(`Would search Google for: ${query}`);
      return null;
    } catch (error) {
      console.error('Google search error:', error);
      return null;
    }
  }
}

export const musicAPI = new MusicAPIService();

/**
 * Song Matching Service
 * Uses OpenAI to intelligently match songs and detect duplicates with misspellings
 */

interface SongMatchRequest {
  title: string;
  artist: string;
  note?: string;
  existingSongs: Array<{
    title: string;
    artist: string;
    status: string;
  }>;
}

interface SongMatchResponse {
  isDuplicate: boolean;
  confidence: number;
  matchedSong?: {
    title: string;
    artist: string;
    originalTitle: string;
    originalArtist: string;
  };
  reasoning: string;
}

export async function checkForIntelligentDuplicate(request: SongMatchRequest): Promise<SongMatchResponse> {
  try {
    const { title, artist, note, existingSongs } = request;
    
    // Filter only pending songs for comparison
    const pendingSongs = existingSongs.filter(song => song.status === 'pending');
    
    if (pendingSongs.length === 0) {
      return {
        isDuplicate: false,
        confidence: 1.0,
        reasoning: "No pending songs to compare against"
      };
    }

    const prompt = `You are a music expert helping to detect duplicate song requests. A user wants to request a song, but we need to check if it's already in the queue (considering possible misspellings).

USER REQUEST:
Title: "${title}"
Artist: "${artist}"
Note: "${note || 'No additional note'}"

EXISTING PENDING SONGS:
${pendingSongs.map((song, index) => `${index + 1}. "${song.title}" by "${song.artist}"`).join('\n')}

TASK:
Determine if the user's request is likely the same as any existing song, considering:
1. Common misspellings and typos
2. Different ways to write the same song (e.g., "Wonderwall" vs "Wonderwall - Remastered")
3. Artist name variations (e.g., "The Beatles" vs "Beatles")
4. Any context from the note field

RESPONSE FORMAT (JSON only):
{
  "isDuplicate": boolean,
  "confidence": number (0.0 to 1.0),
  "matchedSong": {
    "title": "exact title from existing songs",
    "artist": "exact artist from existing songs",
    "originalTitle": "user's original title",
    "originalArtist": "user's original artist"
  } | null,
  "reasoning": "brief explanation of your decision"
}

EXAMPLES:
- "Wonderwall" vs "Wonderwall - Remastered" = DUPLICATE (high confidence)
- "Smells Like Teen Spirit" vs "Smells Like Teen Spririt" = DUPLICATE (typo)
- "Bohemian Rhapsody" vs "Bohemian Rhapsody" = DUPLICATE (exact match)
- "Hotel California" vs "Sweet Child O' Mine" = NOT DUPLICATE

Respond with JSON only, no additional text.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a music expert specializing in song identification and duplicate detection. Always respond with valid JSON only.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.1,
        max_tokens: 500
      })
    });

    if (!response.ok) {
      console.error('OpenAI API error:', response.status, response.statusText);
      return {
        isDuplicate: false,
        confidence: 0.0,
        reasoning: "AI service unavailable, using basic matching"
      };
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content?.trim();
    
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    // Parse JSON response
    const result = JSON.parse(content) as SongMatchResponse;
    
    // Validate response structure
    if (typeof result.isDuplicate !== 'boolean' || 
        typeof result.confidence !== 'number' ||
        typeof result.reasoning !== 'string') {
      throw new Error('Invalid response format from OpenAI');
    }

    return result;

  } catch (error) {
    console.error('Error in intelligent song matching:', error);
    
    // Fallback to basic matching
    return {
      isDuplicate: false,
      confidence: 0.0,
      reasoning: "AI service error, using basic matching as fallback"
    };
  }
}

/**
 * Enhanced duplicate check that uses AI for intelligent matching
 */
export async function isIntelligentDuplicate(
  title: string, 
  artist: string, 
  note: string, 
  existingRequests: Array<{ title: string; artist: string; status: string }>
): Promise<{ isDuplicate: boolean; confidence: number; matchedSong?: any; reasoning: string }> {
  
  // First try basic exact matching (fast)
  const normalizedTitle = title.toLowerCase().trim();
  const normalizedArtist = artist.toLowerCase().trim();
  
  const exactMatch = existingRequests.find(request => 
    request.title.toLowerCase().trim() === normalizedTitle &&
    request.artist.toLowerCase().trim() === normalizedArtist &&
    request.status === 'pending'
  );
  
  if (exactMatch) {
    return {
      isDuplicate: true,
      confidence: 1.0,
      matchedSong: {
        title: exactMatch.title,
        artist: exactMatch.artist,
        originalTitle: title,
        originalArtist: artist
      },
      reasoning: "Exact match found"
    };
  }
  
  // If no exact match, use AI for intelligent matching
  const aiResult = await checkForIntelligentDuplicate({
    title,
    artist,
    note,
    existingSongs: existingRequests
  });
  
  return aiResult;
}
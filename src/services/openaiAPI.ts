/**
 * OpenAI BPM Fallback Service
 * Uses GPT-4 to find BPM when Spotify and MusicBrainz fail
 */

import { config } from '../config'

export interface OpenAIBPMResult {
  bpm: number | null
  confidence: 'high' | 'medium' | 'low'
  source: 'openai'
  reasoning?: string
}

/**
 * Ask OpenAI for BPM information with full Spotify metadata context
 * Uses GPT-4o-mini for cost efficiency
 */
export async function fetchBPMFromOpenAI(
  title: string,
  artist: string,
  spotifyData?: {
    album?: string
    year?: number
    genre?: string
    energy?: number
    danceability?: number
    popularity?: number
  }
): Promise<OpenAIBPMResult | null> {
  try {
    const apiKey = config.openaiApiKey

    if (!apiKey) {
      console.warn('⚠️ OpenAI API key not configured')
      return null
    }

    console.log('🤖 Asking OpenAI for BPM:', title, '-', artist)

    // Construct a comprehensive prompt with all Spotify metadata
    const prompt = `🎵 URGENT DJ REQUEST - Need Accurate BPM NOW!

I'm a DJ playing LIVE and need the EXACT BPM for this song:

**Song:** "${title}"
**Artist:** ${artist}
${spotifyData?.album ? `**Album:** ${spotifyData.album}` : ''}
${spotifyData?.year ? `**Year:** ${spotifyData.year}` : ''}
${spotifyData?.genre ? `**Genre:** ${spotifyData.genre}` : ''}
${spotifyData?.energy !== undefined ? `**Energy:** ${spotifyData.energy.toFixed(2)} (0.0-1.0)` : ''}
${spotifyData?.danceability !== undefined ? `**Danceability:** ${spotifyData.danceability.toFixed(2)} (0.0-1.0)` : ''}
${spotifyData?.popularity !== undefined ? `**Popularity:** ${spotifyData.popularity}/100` : ''}

⚠️ CRITICAL: This is for LIVE DJ mixing. I need the ACTUAL BPM, not estimated or approximate.

📊 VALIDATION RULES:
- Check if BPM makes sense for the genre

🎯 RESPOND with ONLY valid JSON (no markdown, no explanations):
{
  "bpm": <number or null>,
  "confidence": "high" | "medium" | "low",
  "reasoning": "brief explanation of why this BPM is correct"
}

RULES:
- "high" confidence = You're certain (you know this specific song's BPM)
- "medium" confidence = Strong estimate based on genre/style
- "low" confidence = Rough estimate, recommend DJ verification
- Return null ONLY if you genuinely have no idea
- BPM must be between 70-140 ( remember the bpm works as x2 , so 180bpm is 90bpm aswell)
- Double-check your answer makes sense!`

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini', // Cost-efficient model
        messages: [
          {
            role: 'system',
            content: 'You are a music database expert specializing in BPM (tempo) information. Always respond with valid JSON only.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.1, // Low temperature for factual accuracy
        max_tokens: 150,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json()
      console.error('❌ OpenAI API error:', errorData)
      return null
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content?.trim()

    if (!content) {
      console.log('❌ OpenAI returned empty response')
      return null
    }

    console.log('📝 OpenAI raw response:', content)

    // Parse JSON response
    let parsedData
    try {
      // Remove markdown code blocks if present
      const cleanContent = content
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim()
      
      parsedData = JSON.parse(cleanContent)
    } catch (error) {
      console.error('❌ Failed to parse OpenAI response:', error)
      return null
    }

    // Validate response
    if (!parsedData || typeof parsedData !== 'object') {
      console.error('❌ Invalid OpenAI response structure')
      return null
    }

    const bpm = parsedData.bpm ? Math.round(parsedData.bpm) : null

    if (!bpm) {
      console.log('❌ OpenAI could not determine BPM')
      return null
    }

    // Validate BPM is in reasonable range (40-200)
    if (bpm < 40 || bpm > 200) {
      console.warn(`⚠️ OpenAI returned suspicious BPM: ${bpm} (out of range)`)
      return null
    }

    console.log('✅ OpenAI found BPM:', bpm, '(confidence:', parsedData.confidence, ')')
    console.log('   Reasoning:', parsedData.reasoning)

    return {
      bpm,
      confidence: parsedData.confidence || 'medium',
      source: 'openai',
      reasoning: parsedData.reasoning,
    }
  } catch (error) {
    console.error('❌ OpenAI API error:', error)
    return null
  }
}


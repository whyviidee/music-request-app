/**
 * Smart Song Matching Service
 * Handles confidence scoring, multiple options, and intelligent suggestions
 */

import { db } from '@/lib/instant'
import type { Request } from '@/types'

export interface SongMatch {
  id: string
  title: string
  artist: string
  album?: string
  year?: number
  genre?: string
  bpm?: number
  confidence: number
  source: 'database' | 'spotify' | 'openai'
  albumArt?: string
  spotifyUrl?: string
  requestCount?: number // How many times this song was requested
  lastRequested?: string
  metadata?: any
}

export interface MatchResult {
  matches: SongMatch[]
  bestMatch?: SongMatch
  confidence: number
  suggestions: string[]
  processingTime: number
}

/**
 * Calculate confidence score between user input and database/online match
 */
export function calculateConfidenceScore(
  userTitle: string,
  userArtist: string,
  matchTitle: string,
  matchArtist: string,
  source: 'database' | 'spotify' | 'openai'
): number {
  const normalizedUserTitle = normalizeText(userTitle)
  const normalizedUserArtist = normalizeText(userArtist)
  const normalizedMatchTitle = normalizeText(matchTitle)
  const normalizedMatchArtist = normalizeText(matchArtist)

  // Title similarity (40% weight)
  const titleScore = calculateTextSimilarity(normalizedUserTitle, normalizedMatchTitle)
  
  // Artist similarity (40% weight)
  const artistScore = calculateTextSimilarity(normalizedUserArtist, normalizedMatchArtist)
  
  // Source bonus (20% weight)
  const sourceBonus = getSourceBonus(source)

  const confidence = (titleScore * 0.4) + (artistScore * 0.4) + (sourceBonus * 0.2)
  
  return Math.min(Math.max(confidence, 0), 100)
}

/**
 * Normalize text for comparison
 */
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s]/g, '') // Remove punctuation
    .replace(/\s+/g, ' ') // Normalize whitespace
}

/**
 * Calculate text similarity using multiple algorithms
 */
function calculateTextSimilarity(text1: string, text2: string): number {
  if (text1 === text2) return 100
  
  // Exact match
  if (text1.includes(text2) || text2.includes(text1)) return 90
  
  // Levenshtein distance
  const distance = levenshteinDistance(text1, text2)
  const maxLength = Math.max(text1.length, text2.length)
  const similarity = ((maxLength - distance) / maxLength) * 100
  
  // Word-based similarity
  const words1 = text1.split(' ')
  const words2 = text2.split(' ')
  const commonWords = words1.filter(word => words2.includes(word))
  const wordSimilarity = (commonWords.length / Math.max(words1.length, words2.length)) * 100
  
  // Return the best similarity score
  return Math.max(similarity, wordSimilarity)
}

/**
 * Levenshtein distance calculation
 */
function levenshteinDistance(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null))
  
  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j
  
  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,
        matrix[j - 1][i] + 1,
        matrix[j - 1][i - 1] + indicator
      )
    }
  }
  
  return matrix[str2.length][str1.length]
}

/**
 * Get source bonus for confidence calculation
 */
function getSourceBonus(source: 'database' | 'spotify' | 'openai'): number {
  switch (source) {
    case 'database': return 95 // High confidence for database matches
    case 'spotify': return 85 // Good confidence for Spotify
    case 'openai': return 70 // Lower confidence for AI-generated
    default: return 50
  }
}

/**
 * Find multiple song matches from database
 */
export async function findDatabaseMatches(
  title: string,
  artist: string,
  limit: number = 5
): Promise<SongMatch[]> {
  try {
    // This would use db.useQuery in a React component
    // For now, return empty array - will be implemented in the component
    console.log('🔍 Finding database matches for:', title, '-', artist)
    return []
  } catch (error) {
    console.error('Failed to find database matches:', error)
    return []
  }
}

/**
 * Generate smart suggestions based on confidence score
 */
export function generateSuggestions(
  confidence: number,
  source: 'database' | 'spotify' | 'openai',
  requestCount?: number
): string[] {
  const suggestions: string[] = []

  if (confidence >= 95) {
    suggestions.push('🎯 Exact match found - safe to accept')
    if (source === 'database' && requestCount && requestCount > 3) {
      suggestions.push('💡 This song was requested multiple times - likely correct')
    }
  } else if (confidence >= 85) {
    suggestions.push('✅ High confidence match - probably correct')
    suggestions.push('👀 Quick review recommended')
  } else if (confidence >= 70) {
    suggestions.push('⚠️ Good match but check details')
    suggestions.push('🔍 Consider asking user to confirm')
  } else if (confidence >= 50) {
    suggestions.push('❓ Partial match - user confirmation recommended')
    suggestions.push('🎵 Preview song before accepting')
  } else {
    suggestions.push('🚫 Low confidence - ask user for clarification')
    suggestions.push('📝 User may have misspelled song/artist')
  }

  // Add source-specific suggestions
  if (source === 'database') {
    suggestions.push('📚 Found in our song database')
  } else if (source === 'spotify') {
    suggestions.push('🎵 Verified on Spotify')
  } else if (source === 'openai') {
    suggestions.push('🤖 AI-generated match - verify accuracy')
  }

  return suggestions
}

/**
 * Get confidence level description
 */
export function getConfidenceLevel(score: number): {
  level: 'high' | 'medium' | 'low'
  description: string
  color: string
  icon: string
} {
  if (score >= 90) {
    return {
      level: 'high',
      description: 'High confidence',
      color: 'text-green-600',
      icon: '🎯'
    }
  } else if (score >= 70) {
    return {
      level: 'medium',
      description: 'Medium confidence',
      color: 'text-yellow-600',
      icon: '⚠️'
    }
  } else {
    return {
      level: 'low',
      description: 'Low confidence',
      color: 'text-red-600',
      icon: '❓'
    }
  }
}

/**
 * Format confidence score for display
 */
export function formatConfidenceScore(score: number): string {
  const level = getConfidenceLevel(score)
  return `${level.icon} ${level.description} (${Math.round(score)}%)`
}

/**
 * Check if match should be auto-accepted based on DJ preferences
 */
export function shouldAutoAccept(
  confidence: number,
  source: 'database' | 'spotify' | 'openai',
  djPreferences?: any
): boolean {
  if (!djPreferences?.auto_accept_threshold) return false
  
  const threshold = djPreferences.auto_accept_threshold
  return confidence >= threshold && source === 'database'
}

/**
 * Check if user should be asked based on DJ preferences
 */
export function shouldAskUser(
  confidence: number,
  djPreferences?: any
): boolean {
  if (!djPreferences?.ask_user_threshold) return false
  
  const threshold = djPreferences.ask_user_threshold
  return confidence < threshold
}

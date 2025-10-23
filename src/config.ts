/**
 * Application Configuration
 * These values are used when environment variables are not available
 */

export const config = {
  // InstantDB Configuration
  instantAppId: import.meta.env.VITE_INSTANT_APP_ID || 'f5dac1a5-7321-4f82-ba43-3a53e7c51032',
  
  // Spotify API Configuration
  spotifyClientId: import.meta.env.VITE_SPOTIFY_CLIENT_ID || 'ce365f4b434c4217a540cd255fd2394c',
  spotifyClientSecret: import.meta.env.VITE_SPOTIFY_CLIENT_SECRET || 'b063d973ecbf42c6a1b8b663ef409a74',
  
  // OpenAI API Configuration
  openaiApiKey: import.meta.env.VITE_OPENAI_API_KEY || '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',
} as const

export default config


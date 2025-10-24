/**
 * Configuração da Aplicação
 * Todos os valores são carregados das variáveis de ambiente
 */

export const config = {
  // Configuração da base de dados InstantDB
  instantAppId: import.meta.env.VITE_INSTANT_APP_ID,
  
  // Configuração da API do Spotify para obter metadados das músicas
  spotifyClientId: import.meta.env.VITE_SPOTIFY_CLIENT_ID,
  spotifyClientSecret: import.meta.env.VITE_SPOTIFY_CLIENT_SECRET,
  
  // Configuração da API da OpenAI para análise de BPM e metadados
  openaiApiKey: import.meta.env.VITE_OPENAI_API_KEY,
} as const

// Validar variáveis de ambiente obrigatórias
const requiredEnvVars = [
  'VITE_INSTANT_APP_ID',
  'VITE_SPOTIFY_CLIENT_ID', 
  'VITE_SPOTIFY_CLIENT_SECRET',
  'VITE_OPENAI_API_KEY'
]

// Verificar quais variáveis estão em falta
const missingVars = requiredEnvVars.filter(varName => !import.meta.env[varName])

// Se há variáveis em falta, mostrar erro
if (missingVars.length > 0) {
  console.error('❌ Variáveis de ambiente obrigatórias em falta:', missingVars)
  console.error('Verifica o teu ficheiro .env e certifica-te que todas as variáveis estão definidas.')
}

export default config


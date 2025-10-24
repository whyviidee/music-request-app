import { db } from '@/lib/instant'
import { id } from '@instantdb/react'

export interface BPMCacheEntry {
  id: string
  title: string
  artist: string
  bpm: number
  source: 'dj_manual' | 'spotify' | 'openai' | 'estimated'
  created_at: string
}

/**
 * Save BPM to global cache for future requests
 */
export async function saveBPMToCache(
  title: string, 
  artist: string, 
  bpm: number, 
  source: BPMCacheEntry['source'] = 'dj_manual'
): Promise<void> {
  try {
    const cacheId = id()
    
    await db.transact([
      (db.tx as any).bpm_cache[cacheId].update({
        title: title.toLowerCase().trim(),
        artist: artist.toLowerCase().trim(),
        bpm: bpm,
        source: source,
        created_at: new Date().toISOString(),
      }),
    ])
    
    console.log('✅ BPM saved to cache:', { title, artist, bpm, source })
  } catch (error) {
    console.error('❌ Failed to save BPM to cache:', error)
  }
}

/**
 * Get BPM from cache for a specific song
 */
export async function getBPMFromCache(title: string, artist: string): Promise<BPMCacheEntry | null> {
  try {
    // Note: This is a simplified implementation
    // In a real app, you'd use db.useQuery in a React component
    // For now, we'll return null and let the component handle it
    console.log('🔍 Looking for BPM in cache:', { title, artist })
    return null
  } catch (error) {
    console.error('❌ Failed to get BPM from cache:', error)
    return null
  }
}

/**
 * Hook to get BPM from cache (for use in React components)
 */
export function useBPMCache(title: string, artist: string) {
  const { data, isLoading } = db.useQuery({
    bpm_cache: {
      $: {
        where: {
          title: title.toLowerCase().trim(),
          artist: artist.toLowerCase().trim(),
        }
      }
    }
  } as any)

  const cacheEntries = (data as any)?.bpm_cache || []
  const latestEntry = cacheEntries.length > 0 ? cacheEntries[0] : null

  return {
    cachedBPM: latestEntry?.bpm || null,
    cacheSource: latestEntry?.source || null,
    isLoading,
    hasCache: cacheEntries.length > 0
  }
}

/**
 * Get all cached BPMs for a DJ to manage
 */
export function useAllBPMCache() {
  const { data, isLoading } = db.useQuery({
    bpm_cache: {
      $: {}
    }
  } as any)

  const cacheEntries = (data as any)?.bpm_cache || []
  
  return {
    cacheEntries: cacheEntries as BPMCacheEntry[],
    isLoading,
    totalCached: cacheEntries.length
  }
}

/**
 * Delete a BPM cache entry
 */
export async function deleteBPMCacheEntry(cacheId: string): Promise<void> {
  try {
    await db.transact([
      (db.tx as any).bpm_cache[cacheId].delete(),
    ])
    
    console.log('✅ BPM cache entry deleted:', cacheId)
  } catch (error) {
    console.error('❌ Failed to delete BPM cache entry:', error)
  }
}

# 🎵 BPM Fallback System

## Overview
Since Spotify's BPM data can be missing or unreliable, we've implemented a **multi-source fallback system** to ensure every song gets accurate BPM data.

## How It Works

```
1️⃣ Spotify API (Primary Source)
   ↓ If BPM missing...
2️⃣ MusicBrainz + AcousticBrainz (Audio-analyzed)
   ↓ If not found...
3️⃣ Manual Database (Verified popular songs)
   ↓ If not in database...
4️⃣ Genre-based Estimation (Last resort)
```

## 🎯 Key Improvement
**We use Spotify's corrected song data** (title, artist, album) to search MusicBrainz, which gives much better results than using the user's raw input!

## Sources Priority

### 1. **Spotify Audio Features** (Primary)
- **Source:** Spotify Web API `/audio-features` endpoint
- **Confidence:** High
- **Pros:** Most accurate, includes key/energy/danceability
- **Cons:** Sometimes missing for older/obscure tracks

### 2. **MusicBrainz + AcousticBrainz** (Best Fallback)
- **Source:** Open music encyclopedia + audio analysis
- **Confidence:** High
- **Pros:** Audio-analyzed BPM (most accurate), huge database, 100% free, no API key needed
- **Cons:** Not all songs have acoustic analysis
- **How it works:** Uses Spotify's corrected song data to search MusicBrainz

### 3. **Manual Database** (Fast Lookup)
- **Source:** Hardcoded database in `bpmAPI.ts`
- **Confidence:** High
- **Pros:** Instant lookup, verified values for 80+ popular songs
- **Cons:** Limited to popular 90s/2000s/2010s tracks
- **How to expand:** Add more entries to `MANUAL_BPM_DATABASE`

### 4. **Genre Estimation** (Last Resort)
- **Source:** Genre-based BPM averages
- **Confidence:** Low
- **Pros:** Always works
- **Cons:** Not accurate for individual songs

## Example Flow

```typescript
User types: "smell teen spirit - nirvana"
↓
Spotify corrects to: "Smells Like Teen Spirit" by "Nirvana" ✅
↓
1. Spotify BPM check → ❌ No audio features
2. MusicBrainz search with: "Smells Like Teen Spirit" + "Nirvana"
   → ✅ Found: 117 BPM (audio-analyzed)
   → Saved with high confidence
```

```typescript
User types: "old obscure song - unknown"
↓
Spotify finds: "Old Obscure Song" by "Unknown Band" ✅
↓
1. Spotify BPM check → ❌ No audio features
2. MusicBrainz search → ❌ No acoustic data
3. Manual database → ❌ Not found
4. Genre: "Rock" → ✅ Estimated: 120 BPM
   → Saved with low confidence
```

## Configuration

### No API Key Required! 🎉
MusicBrainz and AcousticBrainz are 100% free with no API key needed. Just use them!

### Add More Manual Entries
Edit `MANUAL_BPM_DATABASE` in `src/services/bpmAPI.ts`:

```typescript
export const MANUAL_BPM_DATABASE: Record<string, number> = {
  'your song-artist name': 120,
  'another song-artist name': 95,
  // Add more...
}
```

**Note:** Keys are formatted as `song-artist` in lowercase with special chars removed.

## Confidence Levels

- **High:** From Spotify or manual database (verified)
- **Medium:** From GetSongBPM API (web-sourced)
- **Low:** Estimated from genre (approximate)

## Future Improvements

1. **Backend Proxy for Web Scraping**
   - Scrape Google/Beatport/SongBPM directly
   - Bypass CORS limitations

2. **User Corrections**
   - Allow DJs to manually correct BPM
   - Build ML model from corrections

3. **Acoustic Analysis**
   - Use Web Audio API to analyze uploaded audio
   - Detect BPM client-side

4. **Crowdsourced Database**
   - Store all found BPMs in InstantDB
   - Reuse for future lookups

## Testing

Try these commands in browser console after submitting a song:

```javascript
// Check what BPM was found
console.log('BPM:', request.bpm)
console.log('Source:', request.bpm_source)
console.log('Confidence:', request.bpm_confidence)
```

## Troubleshooting

### BPM still not showing?
1. Check browser console for logs:
   - "🔍 Fetching metadata..."
   - "⚠️ No BPM from Spotify..."
   - "✅ Found BPM in manual database..."
2. Verify the song is in manual database
3. Check if Spotify returned genre (needed for estimation)

### Want to add a song manually?
Add it to `MANUAL_BPM_DATABASE` using this format:
```typescript
'song title-artist name': BPM_VALUE
```

Make sure to remove special characters and convert to lowercase!


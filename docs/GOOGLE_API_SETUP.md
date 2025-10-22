# 🔍 Google AI Search Integration Setup

Your app now uses **Google AI Search** for the most accurate music metadata! This provides much better results than traditional music APIs.

## 📋 Quick Setup Guide

### Option 1: Google Custom Search API (RECOMMENDED)

**Why Google?** Google has the best music database and AI-powered search results.

#### Step 1: Get Google API Key
1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Create a new project (or select existing)
3. Click "Create Credentials" → "API Key"
4. Copy your API key

#### Step 2: Create Custom Search Engine
1. Go to [Programmable Search Engine](https://programmablesearchengine.google.com/)
2. Click "Add" to create new search engine
3. In "Sites to search": enter `*` (search entire web)
4. Name it: "Music Metadata Search"
5. Click "Create"
6. Copy your **Search Engine ID** (starts with something like `a1b2c3d4e5f6g`)

#### Step 3: Enable Custom Search API
1. Go to [Google Cloud Console - APIs](https://console.cloud.google.com/apis/library)
2. Search for "Custom Search API"
3. Click "Enable"

#### Step 4: Add to Your App
Create a `.env` file in `remember-app/` folder:

```bash
VITE_GOOGLE_API_KEY=your_api_key_here
VITE_GOOGLE_SEARCH_ENGINE_ID=your_search_engine_id_here
```

**Cost:** Google gives you **100 free searches per day**. After that, it's $5 per 1000 queries.

---

### Option 2: Serper API (Alternative - Easier Setup)

**Why Serper?** Easier to set up, provides Google search results via API.

#### Step 1: Sign up
1. Go to [Serper.dev](https://serper.dev)
2. Sign up for free account
3. Get your API key from dashboard

#### Step 2: Add to Your App
Add to `.env` file:

```bash
VITE_SERPER_API_KEY=your_serper_api_key_here
```

**Cost:** 2,500 free searches per month. Then $5 per 1000 queries.

---

## 🎯 How It Works

### Search Priority (Best to Worst):
1. **Google AI Search** (95% confidence) - HIGHEST PRIORITY
2. **Serper API** (93% confidence) - Alternative to Google
3. **Last.fm** (70% confidence)
4. **MusicBrainz** (80% confidence)
5. **Spotify** (90% confidence - but requires setup)
6. **Tunebat** (85% confidence - for BPM)

### What Google Finds:
- ✅ Original album name
- ✅ Original artist(s)
- ✅ Release year
- ✅ BPM (beats per minute)
- ✅ Genre
- ✅ Album artwork
- ✅ Multiple versions (original, remix, cover)

### Example Google Search:
```
Query: "Crazy in Love by Beyoncé original album year BPM genre"

Google Results:
- Title: "Crazy in Love" by Beyoncé
- Album: "Dangerously in Love"
- Year: 2003
- BPM: 99
- Genre: R&B, Pop
```

---

## 🔧 Troubleshooting

### "Google API credentials not configured"
- Make sure you created the `.env` file
- Check that variable names start with `VITE_`
- Restart your development server after adding variables

### "No results found"
- Check your API key is valid
- Ensure Custom Search API is enabled in Google Cloud
- Try the Serper API as an alternative

### API Rate Limits
- **Google:** 100 free searches/day
- **Serper:** 2,500 free searches/month
- The app will fall back to other APIs if Google is unavailable

---

## 💡 Tips

1. **Start with Serper** - Easier to set up, still uses Google's data
2. **Add Google later** - For higher volume and better control
3. **Keep fallbacks** - Other APIs work without Google, just less accurate
4. **Monitor usage** - Check your Google Cloud dashboard for API usage

---

## 📊 Comparison

| API | Accuracy | Setup Difficulty | Cost (per 1000) | Free Tier |
|-----|----------|------------------|-----------------|-----------|
| **Google Custom Search** | ⭐⭐⭐⭐⭐ | Medium | $5 | 100/day |
| **Serper API** | ⭐⭐⭐⭐⭐ | Easy | $5 | 2,500/month |
| Last.fm | ⭐⭐⭐ | Easy | Free | Unlimited |
| MusicBrainz | ⭐⭐⭐⭐ | Easy | Free | Rate limited |
| Spotify | ⭐⭐⭐⭐ | Medium | Free | Rate limited |

---

## 🚀 Next Steps

1. Choose **Serper API** (easiest) or **Google Custom Search** (most control)
2. Get your API keys
3. Add to `.env` file
4. Restart your app: `npm run dev`
5. Test with "Crazy in Love by Beyoncé" - should get 99 BPM!

Your app will automatically use Google's superior search results! 🎉


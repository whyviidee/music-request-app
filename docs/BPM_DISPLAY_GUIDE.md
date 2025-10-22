# 🎵 BPM Display Guide - Where to See Metadata

## ✅ **Updated! BPM Now Shows on Both Pages**

---

## 📍 **1. User's Request Page** (`/requests`)

### **What You'll See:**

```
┌─────────────────────────────────────────────┐
│ 🎵 Request a Song                          │
│ [Form to submit requests]                   │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│ 👤 My Requests                              │
│                                              │
│ ┌─────────────────────────────────────────┐ │
│ │ Smells Like Teen Spirit         [⏳ Pending] [🗑️] │
│ │ Nirvana                                  │ │
│ │ [117 BPM] [Grunge] [1991]               │ │  ← NEW!
│ │ 2 min ago                                │ │
│ │ ⏳ Waiting for DJ response...            │ │
│ └─────────────────────────────────────────┘ │
│                                              │
│ ┌─────────────────────────────────────────┐ │
│ │ Wannabe                         [✅ Accepted] │
│ │ Spice Girls                              │ │
│ │ [110 BPM] [Pop] [1996]                  │ │  ← NEW!
│ │ 5 min ago                                │ │
│ │ 🎉 DJ will try to play it!              │ │
│ └─────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
```

**Badges:**
- 🔵 **[117 BPM]** - Blue badge with BPM
- 🟣 **[Grunge]** - Purple badge with genre
- ⚪ **[1991]** - Gray badge with year

---

## 📍 **2. DJ Dashboard** (`/dj/events/:eventId`)

### **What You'll See:**

```
┌────────────────────────────────────────────────────────────┐
│ DJ Dashboard - Remember 90 vs 2000                         │
│ [← Back] [+ Request Song] [Logout]                         │
├────────────────────────────────────────────────────────────┤
│ Stats: 🟡 3 Pending | ✅ 5 Accepted | ❌ 2 Rejected       │
├────────────────────────────────────────────────────────────┤
│                                                             │
│ ┌──────────────────────────────────────────────────────┐  │
│ │ Smells Like Teen Spirit              [⏳ Pending]    │  │
│ │ Nirvana                               ℹ️              │  │
│ │ ────────────────────────────────────────────────────  │  │
│ │ [117 BPM • Medium] [🎵 Grunge] [📅 1991]            │  │  ← HERE!
│ │ [💿 Nevermind] [✓ Verified] [🔄 Refresh]            │  │
│ │ ────────────────────────────────────────────────────  │  │
│ │ "Can you play this? 🤘"                              │  │
│ │ 2 minutes ago                                         │  │
│ │ [✅ Accept] [❌ Reject]                              │  │
│ └──────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────┘
```

**Full Metadata Display:**
- 🔴🔵🟢 **[117 BPM • Medium]** - Color-coded BPM badge
- 🎵 **[Grunge]** - Genre in purple
- 📅 **[1991]** - Year in blue
- 💿 **[Nevermind]** - Album in gray
- ✅ **[✓ Verified]** - Metadata confirmed
- 🔄 **[Refresh]** - Button to refetch metadata

---

## ⏱️ **When Does BPM Appear?**

### **Timeline:**

```
User submits request
         ↓
    [0 seconds]
         ↓
Request appears WITHOUT BPM
  (Shows: "Smells Like Teen Spirit - Nirvana")
         ↓
    [Background: Spotify API call]
         ↓
    [2-3 seconds]
         ↓
BPM appears automatically!
  (Shows: "Smells Like Teen Spirit - Nirvana [117 BPM] [Grunge] [1991]")
```

**Key Points:**
- ✅ Request submits **instantly** (doesn't wait for Spotify)
- ✅ BPM appears **2-3 seconds later** (background fetch)
- ✅ No page refresh needed (real-time update via InstantDB)
- ✅ If song not found, shows **[⚠️ No metadata]** badge

---

## 🧪 **How to Test & See BPM**

### **Step 1: Make Sure Dev Server Loaded .env**
```bash
# Stop your dev server (Ctrl+C)
# Restart it
npm run dev
```

### **Step 2: Submit a Test Song**

Go to `/requests` and submit:
- **Title:** `Smells Like Teen Spirit`
- **Artist:** `Nirvana`

### **Step 3: Watch the Console**

You should see logs like:
```
🎵 Fetching metadata for: Smells Like Teen Spirit - Nirvana
✅ Found track: Smells Like Teen Spirit by Nirvana
✅ Metadata fetched: { bpm: 117, genre: 'grunge', year: 1991 }
```

### **Step 4: Check the Request Card**

**If you see BPM:** ✅ Working!
```
Smells Like Teen Spirit
Nirvana
[117 BPM] [Grunge] [1991]  ← SUCCESS!
```

**If you DON'T see BPM:**
1. Check browser console for errors
2. Check Network tab for Spotify API calls
3. Verify .env file exists and has credentials
4. Check that dev server was restarted after creating .env

---

## 🎨 **BPM Badge Colors**

The BPM badge color indicates tempo:

| BPM Range | Color | Label | Example Songs |
|-----------|-------|-------|---------------|
| < 90 | 🔴 Red | Slow | Ballads, Hip Hop |
| 90-130 | 🔵 Blue | Medium | Pop, Rock |
| > 130 | 🟢 Green | Fast | EDM, Punk |

**Examples:**
- 🔴 **[75 BPM • Slow]** - "Take My Breath Away"
- 🔵 **[117 BPM • Medium]** - "Smells Like Teen Spirit"
- 🟢 **[148 BPM • Fast]** - "Mr. Brightside"

---

## 🔄 **Manual Refresh (DJ Only)**

If metadata looks wrong or is missing:

1. Go to DJ Dashboard (`/dj/events/:eventId`)
2. Find the request
3. Click **🔄 Refresh** button
4. Wait 2-3 seconds
5. Metadata updates!

---

## 🐛 **Troubleshooting**

### **"I don't see BPM on any requests"**

**Check 1: Is .env file correct?**
```bash
# Check if file exists
ls -la .env

# Should show:
# VITE_SPOTIFY_CLIENT_ID=ce365f4b434c4217a540cd255fd2394c
# VITE_SPOTIFY_CLIENT_SECRET=b063d973ecbf42c6a1b8b663ef409a74
```

**Check 2: Did you restart dev server?**
```bash
# Kill and restart
Ctrl+C
npm run dev
```

**Check 3: Check browser console**
Open DevTools (F12) and look for:
- ✅ Success logs with 🎵 emojis
- ❌ Error logs in red

**Check 4: Check Network tab**
Look for calls to:
- `accounts.spotify.com/api/token` (auth)
- `api.spotify.com/v1/search` (search)
- `api.spotify.com/v1/audio-features` (BPM)

---

### **"I see '⚠️ No metadata' badge"**

**Reasons:**
1. Song not found on Spotify (very obscure track)
2. Misspelled artist/title
3. Song not available in Spotify's database

**Solution:**
- Try clicking **🔄 Refresh** with better spelling
- Or submit a different, more popular song

---

### **"BPM looks wrong (e.g., 60 instead of 120)"**

This is the **double/half-time issue**!

**What it means:**
- Spotify sometimes detects tempo at half/double speed
- 60 BPM might actually be 120 BPM
- 240 BPM might actually be 120 BPM

**Check console for warning:**
```
⚠️ BPM might be wrong: 60 BPM (try 120?)
```

**DJ can:**
- Mentally adjust (60 = 120)
- Or we can add manual BPM adjustment feature later

---

## ✅ **Success Checklist**

Before testing, verify:
- [ ] `.env` file exists in project root
- [ ] Contains Spotify CLIENT_ID and CLIENT_SECRET
- [ ] Dev server restarted after creating .env
- [ ] Browser console open to see logs
- [ ] Logged in as user or DJ

Then:
- [ ] Submit a popular 90s/2000s song
- [ ] Wait 2-3 seconds
- [ ] See BPM badge appear!

---

## 🎉 **You Should Now See:**

**User Page:**
```
Smells Like Teen Spirit
Nirvana
[117 BPM] [Grunge] [1991]  ✅
```

**DJ Dashboard:**
```
[117 BPM • Medium] [🎵 Grunge] [📅 1991] [💿 Nevermind] [✓ Verified] [🔄 Refresh]  ✅
```

**Enjoy your metadata-powered DJ app!** 🎵🎉


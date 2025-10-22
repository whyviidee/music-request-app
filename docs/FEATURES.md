# 🎯 Features Documentation

Complete feature breakdown for Music Request App.

---

## 📋 Table of Contents

1. [Authentication System](#authentication-system)
2. [User Roles & Permissions](#user-roles--permissions)
3. [Event Management](#event-management)
4. [Song Request System](#song-request-system)
5. [Metadata & Enrichment](#metadata--enrichment)
6. [Voting System](#voting-system)
7. [QR Code System](#qr-code-system)
8. [Multi-language Support](#multi-language-support)
9. [Real-time Features](#real-time-features)
10. [Analytics & Stats](#analytics--stats)

---

## 🔐 Authentication System

### Magic Link Authentication
- **Passwordless login** - Users receive a 6-digit code via email
- **No password management** - Simplified user experience
- **Email verification** - Ensures valid email addresses
- **Session persistence** - Stay logged in across sessions

### Security Features
- **Role-based routing** - Automatic redirect based on user role
- **Session validation** - Verifies event access on every request
- **Auto-logout on error** - Handles broken auth states gracefully

---

## 👥 User Roles & Permissions

### Guest Role
**Default role for all new users**

**Permissions:**
- ✅ View public events on home page
- ✅ Join events via code/QR
- ✅ Submit song requests
- ✅ Vote on other requests
- ✅ Delete own requests
- ✅ View own request history
- ✅ Edit profile (name, avatar)

**Restrictions:**
- ❌ Cannot create events
- ❌ Cannot see all requests (only event-specific)
- ❌ Cannot manage other users
- ❌ Cannot access admin panel

### DJ Role
**Elevated privileges for event organizers**

**Permissions:**
- ✅ All Guest permissions
- ✅ Create/manage events
- ✅ View all requests for their events
- ✅ Accept/reject requests with notes
- ✅ Mark requests as played
- ✅ View request metadata (BPM, genre, etc.)
- ✅ See who requested and voted
- ✅ Generate QR codes for events
- ✅ Access event analytics
- ✅ Create public or private events
- ✅ Archive/delete events
- ✅ Submit requests as a DJ

**Restrictions:**
- ❌ Cannot access admin panel (unless also Admin)
- ❌ Cannot manage other users

### Admin Role
**Full system access**

**Permissions:**
- ✅ All DJ permissions
- ✅ Access admin dashboard
- ✅ View all users
- ✅ Promote users to DJ
- ✅ Demote DJs to Guest
- ✅ Delete users from platform
- ✅ Manage multi-role assignments

**Priority:**
- When user has both DJ and Admin roles, **DJ dashboard is default**
- Admin panel accessible via dedicated button

---

## 🎪 Event Management

### Creating Events

**Required Fields:**
- Event name
- Venue
- Date
- Start time (default: 00:00)
- End time (default: 06:00)
- Access code (auto-generated, editable)

**Optional Settings:**
- Privacy (Public/Private)

### Event Privacy

#### Public Events
- ✅ Visible on home page
- ✅ Searchable by all users
- ✅ Accessible via code/QR
- ✅ Best for open parties

#### Private Events
- ❌ Not visible on home page
- ❌ Not searchable
- ✅ Accessible via code/QR only
- ✅ Best for weddings, private parties

### Event Status

Events automatically transition between statuses:

- **Upcoming** - Before start time
- **Live** - Between start and end time
- **Ended** - After end time

### Event Actions

**For DJs:**
- 👁️ View requests dashboard
- 📊 View analytics
- 🔗 Generate/view QR code
- ✏️ Edit event details (coming soon)
- 🗑️ Archive event
- 💀 Delete event permanently

### Event Lifecycle

1. **Creation** → Event is active, code generated
2. **Active** → Guests can join and request songs
3. **Live** → Event is happening, requests flow
4. **Archive** → Event ended, read-only mode
5. **Delete** → Permanently removed (optional)

---

## 🎵 Song Request System

### Submitting Requests

**Required Fields:**
- Song title
- Artist name

**Optional Fields:**
- Note for DJ (e.g., "Birthday song!")

### Request Flow

```
Guest submits request
      ↓
Metadata fetch (background)
      ↓
Request appears in DJ dashboard
      ↓
DJ reviews and decides
      ↓
Accept / Reject / Play
      ↓
Guest sees status update (real-time)
```

### Request Status

- **Pending** - Waiting for DJ review
- **Accepted** - DJ approved, will play
- **Rejected** - DJ declined with reason
- **Played** - DJ marked as played

### Metadata Enrichment

**Automatic metadata fetching:**
- Song title (cleaned)
- Artist name (cleaned)
- Album name
- Release year
- Genre
- BPM (beats per minute)
- Album artwork URL
- Spotify URI
- Preview URL (30-second clip)

**Metadata Sources (in order):**
1. **Spotify API** - Primary source
2. **MusicBrainz** - BPM fallback
3. **OpenAI GPT-4** - Intelligent BPM estimation
4. **Genre-based estimation** - Last resort

### Duplicate Detection

When a song is requested:
1. Check if identical song exists in event
2. If found:
   - Show modal to DJ
   - Option A: Use existing metadata
   - Option B: Fetch new metadata (different version)
3. Link duplicate to original for tracking

### Request Actions

**For Guests:**
- ✅ Delete own request (anytime)
- ✅ View request status
- ✅ See own requests per event

**For DJs:**
- ✅ Accept request
- ✅ Reject with reason (preset options):
  - Not in library
  - Already played
  - Doesn't fit vibe
  - Technical issues
  - Duplicate
  - Custom reason
- ✅ Mark as played
- ✅ View requester info (name, email on hover)
- ✅ See vote count and voters
- ✅ Preview song (Spotify 30s clip)

---

## 🎼 Metadata & Enrichment

### BPM Detection

**Why BPM matters:**
- Helps DJs mix songs smoothly
- Identifies song energy level
- Enables smart filtering

**BPM Color Coding:**
- 🔴 **Red (0-100 BPM)** - Slow songs
- 🔵 **Blue (101-130 BPM)** - Medium tempo
- 🟢 **Green (131+ BPM)** - Fast songs

### Spotify Integration

**Client Credentials Flow:**
- Server-side token refresh
- No user authentication needed
- Rate limit: 100 requests per second

**Data Retrieved:**
- Track info from Search API
- Audio features (BPM, key, energy)
- Album artwork
- Preview URLs

### Caching Strategy

**Metadata Cache:**
- Stored in InstantDB `song_metadata` collection
- Keyed by: `${title.toLowerCase()}-${artist.toLowerCase()}`
- Reduces API calls
- Improves performance

**Cache Hit Flow:**
```
Request submitted
      ↓
Check cache
      ↓
If found → Use cached data
If not → Fetch from APIs → Cache result
```

---

## 🗳️ Voting System

### How It Works

**For Guests:**
- Each guest gets **1 vote per song**
- Cannot vote for own requests (auto-counted)
- Can upvote any song in community requests
- Vote count updates in real-time

**Vote Display:**
- 👍 Upvote button on each request card
- Number shows total vote count
- Own requests show automatic +1

### Vote Behavior

**Upvoting:**
- Click thumbs up → Vote added
- Vote count increases instantly
- All users see update in real-time

**Removing Vote:**
- Click thumbs up again → Vote removed
- Vote count decreases

### Vote Persistence

- Votes stored permanently
- Used for **historical analytics**
- DJs can study popular songs from past events
- Helps plan future events

### Community Requests Tab

**Features:**
- See all pending requests from all guests
- Vote on songs you like
- See which songs are popular
- Helps DJ prioritize requests

**Sorting:**
- Newest first (default)
- Can be sorted by vote count (most voted on top)

---

## 📱 QR Code System

### QR Code Generation

**For DJs:**
- Generate QR code for any event
- QR contains event landing page URL
- Format: `https://app.com/e/ABC123`
- High quality (512x512px)
- Downloadable as PNG

**Display Options:**
- View in modal
- Copy link
- Download image
- Share via social media

### QR Code Scanning

**Web-based Scanner:**
- Uses device camera
- Works on mobile and desktop
- Auto-detection (no button press)
- Supports URL or code extraction

**Scanner Features:**
- Back camera preferred on mobile
- 250x250px scanning box
- 10 FPS scan rate
- Error handling for permissions

**Access Points:**
- 📷 Button on HomePage
- "Scan QR Code" button on JoinEventPage

### Event Landing Page

**When QR is scanned:**
1. Extract event code from URL
2. Redirect to `/e/CODE`
3. Display event info:
   - Event name
   - Venue
   - Date & time
   - Access code
4. "Request Songs" button
5. If not logged in → Redirect to login
6. If logged in → Go to requests page

---

## 🌍 Multi-language Support

### Supported Languages

- 🇬🇧 **English** - Default
- 🇵🇹 **Portuguese**
- 🇪🇸 **Spanish**

### Language Switcher

**Features:**
- Globe icon in header
- Dropdown with flag emojis
- Persists selection in localStorage
- Available on all pages

### Translation Coverage

**Fully Translated:**
- Authentication pages
- Event pages (all)
- Request pages
- Admin dashboard
- Settings page
- All buttons and labels
- Error messages
- Success messages

**Translation Keys:**
- Organized by section (auth, events, requests, etc.)
- Centralized in `lib/i18n.ts`
- Easy to add new languages

---

## ⚡ Real-time Features

### InstantDB Integration

**Real-time Sync:**
- All data syncs instantly across devices
- No manual refresh needed
- Uses WebSocket connections

**Real-time Updates:**
- New requests appear immediately
- Status changes sync instantly
- Vote counts update live
- Event updates propagate to all users

### Subscriptions

**Active Subscriptions:**
- User data (auth state, roles)
- Events (all active events)
- Requests (per event, filtered)
- Votes (per event)
- Song metadata (cached)

### Optimistic Updates

**Voting:**
- UI updates immediately on click
- Background sync with server
- Rollback on error (if any)

---

## 📊 Analytics & Stats

### Event Analytics Dashboard

**Overview Stats:**
- Total requests
- Unique users
- Pending requests
- Accepted requests
- Rejected requests
- Played requests

**Charts & Graphs:**
- Request timeline
- Genre distribution
- BPM distribution
- User activity
- Request status breakdown

**Insights:**
- Most requested artist
- Most popular genre
- Average BPM
- Peak request time
- Most active users

### DJ Dashboard Stats

**Per-Event Stats:**
- Request counts by status
- Active users count
- Quick stats bar

**Filtering:**
- By status (pending/accepted/rejected/played)
- By BPM range
- By search query

**Sorting:**
- Newest first (default)
- Oldest first
- BPM ascending/descending
- Vote count (most voted first)

---

## 🎨 Additional Features

### Profile Management

**Onboarding:**
- New users must set display name
- Choose emoji avatar (fun selection)
- Required before accessing app

**Settings Page:**
- Edit display name
- Change emoji avatar
- Accessible via header button

### Event Discovery

**Home Page:**
- Browse all public events
- Search by name, venue, or code
- Filter by status (live/upcoming/past)
- Quick join button
- Event cards show:
  - Name, venue, date, time
  - Status badge (live/upcoming/ended)
  - Access code
  - Request count

### Navigation

**Role-based Routing:**
- Guests → Home page
- DJs → DJ Events page
- Admins → DJ Events page (with admin button)

**Header Navigation:**
- Language switcher
- Profile/Settings button
- Logout button
- Back buttons where appropriate

### Responsive Design

**Mobile-first:**
- All pages fully responsive
- Touch-friendly buttons
- Optimized card layouts
- Mobile-friendly modals

**Desktop:**
- Multi-column layouts
- Larger cards
- Better use of space
- Hover effects

---

## 🔮 Future Enhancements

**Potential Features:**
- Edit event details
- DJ playlist export
- Song history per user
- Guest profiles
- Song recommendations
- Integration with more music services
- Advanced analytics (ML-based)
- Push notifications
- Mobile app (React Native)

---

**Last Updated:** October 2025
**Version:** 1.0.0


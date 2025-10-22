# 🚀 Setup Guide

Complete installation and configuration guide for Music Request App.

---

## 📋 Prerequisites

Before starting, ensure you have:

- **Node.js 18+** and npm installed
- **Git** for version control
- **Text editor** (VS Code recommended)
- **Web browser** for testing

---

## 🔧 Installation Steps

### 1. Clone Repository

```bash
# Navigate to your projects directory
cd "/Users/deejaydago/Documents/Projectos/Remember/NEW APP/remember-app"

# Initialize git (if not already done)
git init
```

### 2. Install Dependencies

```bash
npm install
```

**Dependencies installed:**
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS v4
- InstantDB (database)
- Framer Motion (animations)
- Lucide React (icons)
- html5-qrcode (QR scanning)
- react-qr-code (QR generation)

### 3. Environment Setup

Create a `.env` file in the root directory:

```bash
# Create .env file
touch .env
```

Add the following environment variables:

```env
# InstantDB Configuration (Required)
VITE_INSTANT_APP_ID=your_instant_app_id_here

# Spotify API Configuration (Required for metadata)
VITE_SPOTIFY_CLIENT_ID=your_spotify_client_id
VITE_SPOTIFY_CLIENT_SECRET=your_spotify_client_secret

# OpenAI API Configuration (Optional - BPM fallback)
VITE_OPENAI_API_KEY=your_openai_api_key
```

---

## 🔑 API Setup

### InstantDB Setup

1. **Create Account**
   - Go to [instantdb.com](https://instantdb.com)
   - Sign up for free account
   - Create new app

2. **Get App ID**
   - Copy your App ID from dashboard
   - Add to `.env` as `VITE_INSTANT_APP_ID`

3. **Database Schema**
   The app will automatically create these collections:
   - `users` - User accounts and roles
   - `events` - Event information
   - `requests` - Song requests
   - `votes` - User votes on requests
   - `song_metadata` - Cached song data

### Spotify API Setup

1. **Create Spotify App**
   - Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
   - Click "Create App"
   - Fill in app details:
     - App name: "Music Request App"
     - App description: "Music request platform for DJs"
     - Website: Your domain (or localhost for dev)

2. **Configure Settings**
   - Go to "Settings" tab
   - Add redirect URI: `http://127.0.0.1:5173/callback`
   - Save changes

3. **Get Credentials**
   - Copy Client ID → `VITE_SPOTIFY_CLIENT_ID`
   - Copy Client Secret → `VITE_SPOTIFY_CLIENT_SECRET`

### OpenAI API Setup (Optional)

1. **Create OpenAI Account**
   - Go to [OpenAI Platform](https://platform.openai.com)
   - Sign up and add payment method

2. **Create API Key**
   - Go to API Keys section
   - Create new secret key
   - Copy key → `VITE_OPENAI_API_KEY`

**Note:** OpenAI is only used as BPM fallback when Spotify/MusicBrainz fail.

---

## 🚀 Running the Application

### Development Mode

```bash
npm run dev
```

The app will start at `http://localhost:5173`

### Production Build

```bash
npm run build
```

Built files will be in `dist/` folder.

### Preview Production Build

```bash
npm run preview
```

---

## 🧪 Testing the Setup

### 1. Check Environment Variables

Open browser console and verify:
```javascript
console.log(import.meta.env.VITE_INSTANT_APP_ID) // Should show your app ID
console.log(import.meta.env.VITE_SPOTIFY_CLIENT_ID) // Should show Spotify ID
```

### 2. Test Authentication

1. Go to `/auth`
2. Enter your email
3. Check email for 6-digit code
4. Enter code and login

### 3. Test Event Creation

1. Login as DJ (or promote user to DJ)
2. Go to `/dj/events`
3. Click "Create Event"
4. Fill form and submit
5. Verify event appears in dashboard

### 4. Test Song Requests

1. Join an event (as guest)
2. Submit a song request
3. Check DJ dashboard for new request
4. Verify metadata is fetched

---

## 🔧 Configuration Options

### Tailwind CSS

Configuration in `tailwind.config.js`:
- Custom color palette
- Font families
- Spacing scale
- Animation settings

### InstantDB

Configuration in `src/lib/instant.ts`:
- App ID from environment
- Auth settings
- Query configurations

### Internationalization

Languages configured in `src/lib/i18n.ts`:
- English (default)
- Portuguese
- Spanish

---

## 🐛 Troubleshooting

### Common Issues

**1. Environment Variables Not Loading**
```bash
# Check .env file exists
ls -la .env

# Restart dev server
npm run dev
```

**2. Spotify API Errors**
- Verify Client ID and Secret are correct
- Check redirect URI matches exactly
- Ensure app is not in development mode restrictions

**3. InstantDB Connection Issues**
- Verify App ID is correct
- Check internet connection
- Look for CORS errors in console

**4. QR Scanner Not Working**
- Ensure camera permissions are granted
- Try different browser (Chrome recommended)
- Check if HTTPS is required (some browsers)

**5. Build Errors**
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Debug Mode

Enable debug logging:
```bash
# Add to .env
VITE_DEBUG=true
```

---

## 📁 Project Structure

```
remember-app/
├── docs/                   # 📚 All documentation
├── public/                 # 🌐 Static assets
├── src/
│   ├── components/         # 🧩 Reusable components
│   ├── contexts/           # 🔄 React contexts
│   ├── lib/                # 📚 Utilities & config
│   ├── pages/              # 📄 Application pages
│   ├── services/           # 🔌 API services
│   └── types/              # 📝 TypeScript types
├── .env                    # 🔐 Environment variables
├── package.json            # 📦 Dependencies
└── vite.config.ts          # ⚙️ Build configuration
```

---

## 🚢 Deployment

### Build for Production

```bash
npm run build
```

### Deploy Options

**Vercel (Recommended)**
1. Connect GitHub repository
2. Set environment variables in dashboard
3. Deploy automatically on push

**Netlify**
1. Connect repository
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Set environment variables

**Manual Upload**
1. Upload `dist/` folder to web server
2. Configure environment variables on server
3. Ensure HTTPS is enabled

---

## 🔄 Updates & Maintenance

### Updating Dependencies

```bash
# Check for updates
npm outdated

# Update all dependencies
npm update

# Update specific package
npm install package-name@latest
```

### Database Maintenance

- InstantDB handles backups automatically
- Monitor usage in dashboard
- Clean up old events periodically

### Performance Monitoring

- Check browser dev tools for errors
- Monitor API rate limits
- Watch InstantDB usage metrics

---

## 📞 Support

**Issues:**
- Check troubleshooting section above
- Review console errors
- Verify environment variables

**Contact:**
- Developer: Yuri Dagot
- Instagram: [@deejay.dago](https://instagram.com/deejay.dago)

---

## ✅ Checklist

Before going live, ensure:

- [ ] All environment variables set
- [ ] Spotify API working
- [ ] InstantDB connected
- [ ] Authentication working
- [ ] Event creation working
- [ ] Song requests working
- [ ] QR codes generating
- [ ] QR scanner working
- [ ] All pages responsive
- [ ] Production build successful

---

**Last Updated:** October 2025
**Version:** 1.0.0


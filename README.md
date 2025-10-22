# 🎵 Music Request App

**A modern, real-time music request platform for DJs and event attendees.**

Built with React, TypeScript, InstantDB, and Tailwind CSS.

**Repository:** [music-request-app](https://github.com/ydagot/music-request-app)

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Set up environment variables (see docs/SETUP.md)
cp .env.example .env

# Start development server
npm run dev
```

Visit `http://localhost:5173` to see the app!

---

## 📚 Documentation

**All documentation is located in the [`docs/`](./docs/) folder:**

- **[📖 README.md](./docs/README.md)** - Complete project overview
- **[🚀 SETUP.md](./docs/SETUP.md)** - Installation & configuration guide
- **[🎯 FEATURES.md](./docs/FEATURES.md)** - Detailed feature documentation
- **[🎨 DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md)** - Design specifications

---

## ✨ Key Features

- 🎵 **Real-time Song Requests** - Submit and manage music requests
- 👍 **Community Voting** - Upvote songs from other guests
- 📱 **QR Code Access** - Join events by scanning QR codes
- 🎧 **DJ Dashboard** - Complete event and request management
- 🌍 **Multi-language** - English, Portuguese, Spanish
- 📊 **Analytics** - Event stats and insights
- 🔒 **Privacy Controls** - Public/private events
- 🎼 **Metadata Enrichment** - Automatic BPM, genre detection

---

## 🛠️ Tech Stack

- **Frontend:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS v4 + Custom Design System
- **Database:** InstantDB (Real-time sync)
- **Authentication:** Magic Link (passwordless)
- **APIs:** Spotify, OpenAI, MusicBrainz

---

## 📦 Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

---

## 🔐 Environment Variables

Required environment variables (see [`docs/SETUP.md`](./docs/SETUP.md) for details):

```env
VITE_INSTANT_APP_ID=your_instant_app_id
VITE_SPOTIFY_CLIENT_ID=your_spotify_client_id
VITE_SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
VITE_OPENAI_API_KEY=your_openai_api_key  # Optional
```

---

## 🎯 User Roles

- **👥 Guest** - Submit requests, vote, join events
- **🎧 DJ** - Create events, manage requests, view analytics
- **👑 Admin** - Manage users, promote DJs, full access

---

## 📱 Supported Platforms

- **Web Browsers** - Chrome, Firefox, Safari, Edge
- **Mobile** - iOS Safari, Android Chrome
- **Desktop** - All modern browsers

---

## 🚢 Deployment

The app can be deployed to any static hosting service:

- **Vercel** (recommended)
- **Netlify**
- **AWS S3 + CloudFront**
- **GitHub Pages**

See [`docs/SETUP.md`](./docs/SETUP.md) for deployment instructions.

---

## 📞 Support

**Developed by Yuri Dagot**
- Instagram: [@deejay.dago](https://instagram.com/deejay.dago)

---

## 📄 License

All rights reserved © 2025 Yuri Dagot

---

**🎵 Good vibes only! 🎉**

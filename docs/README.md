# 🎵 Music Request App

**A modern, real-time music request platform for DJs and event attendees.**

Built with React, TypeScript, InstantDB, and Tailwind CSS.

---

## 🌟 Overview

Music Request App is a comprehensive platform that connects DJs with their audience, allowing guests to request songs in real-time during events. Features include metadata enrichment, voting systems, QR code access, and multi-language support.

---

## ✨ Key Features

### For Guests 👥
- 🎵 **Real-time Song Requests** - Submit songs with artist, title, and optional notes
- 👍 **Community Voting** - Upvote songs from other guests
- 📊 **Live Status Updates** - See when your song is accepted/rejected/played
- 🌍 **Multi-language Support** - English, Portuguese, Spanish
- 📱 **QR Code Scanner** - Join events by scanning QR codes
- 🏠 **Event Discovery** - Browse public events on home page
- 👤 **Profile Customization** - Choose display name and emoji avatar
- 🔔 **Real-time Updates** - InstantDB provides instant sync across all devices

### For DJs 🎧
- 🎪 **Event Management** - Create, edit, and manage multiple events
- 🔒 **Privacy Controls** - Create public or private events
- 📈 **Request Dashboard** - View, filter, and manage all song requests
- 🎼 **Metadata Enrichment** - Automatic BPM, genre, year detection via Spotify
- 🎨 **Color-coded BPM** - Visual indicators for song tempo (red/blue/green)
- ✅ **Request Actions** - Accept, reject with custom notes, or play
- 🔍 **Advanced Filtering** - By status (pending/accepted/rejected/played)
- 📊 **Event Analytics** - Comprehensive stats and charts
- 🎵 **Spotify Preview** - Quick 30-second previews of songs
- 👥 **Guest Info** - See who requested each song
- 📱 **Multi-device Support** - Fully responsive for phone and computer
- 🔗 **QR Code Generation** - Generate shareable QR codes for events
- 🗳️ **Vote Visibility** - See upvote counts and who voted

### For Admins 👑
- 👥 **User Management** - Promote/demote users to DJ role
- 🔧 **Role Management** - Multi-role system support
- 🗑️ **User Deletion** - Remove users from the platform
- 📊 **Overview Dashboard** - See all users and their roles

---

## 🚀 Tech Stack

- **Frontend:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS v4 + Custom Design System
- **Database:** InstantDB (Real-time sync)
- **Authentication:** InstantDB Auth (Magic Link)
- **Routing:** React Router v6
- **Icons:** Lucide React
- **Animations:** Framer Motion
- **QR Codes:** react-qr-code (generation) + html5-qrcode (scanning)
- **APIs:** 
  - Spotify Web API (metadata)
  - OpenAI GPT-4o-mini (BPM fallback)
  - MusicBrainz (BPM fallback)

---

## 📦 Installation

### Prerequisites
- Node.js 18+ and npm
- InstantDB account and app ID
- Spotify Developer account (Client ID + Secret)
- OpenAI API key (optional, for BPM fallback)

### Setup

1. **Clone the repository**
```bash
cd "NEW APP/remember-app"
```

2. **Install dependencies**
```bash
npm install
```

3. **Environment Variables**

Create a `.env` file in the root:

```env
# InstantDB (Required)
VITE_INSTANT_APP_ID=your_instant_app_id_here

# Spotify API (Required for metadata)
VITE_SPOTIFY_CLIENT_ID=your_spotify_client_id
VITE_SPOTIFY_CLIENT_SECRET=your_spotify_client_secret

# OpenAI API (Optional - BPM fallback)
VITE_OPENAI_API_KEY=your_openai_api_key
```

4. **Start development server**
```bash
npm run dev
```

5. **Build for production**
```bash
npm run build
```

---

## 🎯 Quick Start Guide

### For Guests

1. **Login** - Use magic link authentication (passwordless)
2. **Onboarding** - Set your display name and emoji avatar
3. **Join Event** - 3 ways to access:
   - Scan QR code
   - Enter event code manually
   - Select from public events on home page
4. **Request Songs** - Submit your favorite tracks
5. **Vote** - Upvote other guests' requests
6. **Track Status** - Watch your requests get accepted/rejected in real-time

### For DJs

1. **Login** - Use your DJ account
2. **Create Event** - Set name, venue, date, time, privacy
3. **Share Access** - Generate QR code or share access code
4. **Manage Requests** - View, filter, accept/reject songs
5. **View Analytics** - Check event stats and charts
6. **Request as DJ** - Submit your own songs if desired

### For Admins

1. **Login** - Use your admin account
2. **Access Admin Panel** - Click "Admin" button in DJ Events
3. **Manage Users** - Promote/demote/delete users
4. **Assign Roles** - Users can have multiple roles (DJ + Admin)

---

## 🗂️ Project Structure

```
remember-app/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── ui/              # shadcn/ui components
│   │   ├── LanguageSwitcher.tsx
│   │   ├── Modal.tsx
│   │   ├── QRCodeModal.tsx
│   │   └── QRCodeScanner.tsx
│   ├── contexts/            # React contexts
│   │   └── LanguageContext.tsx
│   ├── lib/                 # Utility libraries
│   │   ├── instant.ts       # InstantDB config
│   │   ├── i18n.ts          # Translations
│   │   ├── roles.ts         # Role management
│   │   └── eventCodeGenerator.ts
│   ├── pages/               # Application pages
│   │   ├── AuthPage.tsx
│   │   ├── OnboardingPage.tsx
│   │   ├── HomePage.tsx
│   │   ├── JoinEventPage.tsx
│   │   ├── EventLandingPage.tsx
│   │   ├── RequestsPage.tsx
│   │   ├── SettingsPage.tsx
│   │   ├── DJEventsPage.tsx
│   │   ├── DJDashboardPage.tsx
│   │   ├── CreateEventPage.tsx
│   │   ├── EventAnalyticsPage.tsx
│   │   └── AdminDashboardPage.tsx
│   ├── services/            # API services
│   │   ├── spotifyAPI.ts
│   │   ├── openaiAPI.ts
│   │   ├── bpmAPI.ts
│   │   ├── musicAPI.ts
│   │   ├── metadataService.ts
│   │   └── votingService.ts
│   ├── types/               # TypeScript types
│   │   └── index.ts
│   ├── App.tsx              # Main app component
│   ├── main.tsx             # Entry point
│   └── index.css            # Global styles
├── public/                  # Static assets
├── .env                     # Environment variables (not in git)
├── .gitignore
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## 🎨 Design System

The app follows a modern glassmorphism design with:
- **Colors:** Purple-blue gradient backgrounds
- **Components:** Translucent cards with blur effects
- **Typography:** Clean, modern fonts with clear hierarchy
- **Animations:** Smooth transitions and hover effects
- **Responsive:** Mobile-first design with desktop optimization

See `DESIGN_SYSTEM.md` for detailed specifications.

---

## 🌍 Internationalization

Supported languages:
- 🇬🇧 English
- 🇵🇹 Portuguese
- 🇪🇸 Spanish

Language switching is available in the header of all pages.

---

## 🔐 Security & Privacy

- **Authentication:** Passwordless magic link system
- **Role-based Access:** Guest, DJ, Admin roles with proper permissions
- **Event Privacy:** Public events (discoverable) vs Private events (code-only)
- **Data Validation:** Client-side and server-side validation
- **Session Management:** Secure sessionStorage for event access

---

## 🚢 Deployment

### Build
```bash
npm run build
```

### Deploy
The `dist/` folder can be deployed to:
- Vercel
- Netlify
- AWS S3 + CloudFront
- Any static hosting service

### Environment Variables
Make sure to set all required environment variables in your hosting platform.

---

## 📚 Additional Documentation

- **[FEATURES.md](./FEATURES.md)** - Detailed feature documentation
- **[SETUP.md](./SETUP.md)** - Step-by-step setup guide
- **[DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)** - Design specifications
- **[PHASE2_COMPLETE.md](./PHASE2_COMPLETE.md)** - Phase 2 completion notes

**All documentation is located in the `docs/` folder for better organization.**

---

## 🤝 Contributing

This is a private project by **Yuri Dagot** ([@deejay.dago](https://instagram.com/deejay.dago)).

---

## 📄 License

All rights reserved © 2025 Yuri Dagot

---

## 🎉 Acknowledgments

- InstantDB for real-time database
- Spotify for music metadata
- OpenAI for intelligent BPM detection
- shadcn/ui for beautiful components
- The DJ community for inspiration

---

## 📞 Contact

**Developed by Yuri Dagot**
- Instagram: [@deejay.dago](https://instagram.com/deejay.dago)

---

## 🔄 Version

**Current Version:** 1.0.0 (Production Ready)
**Last Updated:** October 2025

---

**🎵 Good vibes only! 🎉**

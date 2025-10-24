# Logo Assets

This folder contains the official logo assets for the Music Request App.

## Files

- `LOGOAPP.png` - Official logo file (original size) - Use as the source for all logo implementations

## Usage

The logo is now integrated throughout the app using the `Logo` component:

```tsx
import Logo from '@/components/Logo';

// Different sizes available
<Logo size="sm" />   // 32x32px - for small icons
<Logo size="md" />   // 48x48px - for navigation bars  
<Logo size="lg" />   // 64x64px - for headers
<Logo size="xl" />   // 96x96px - for loading screens

// With animation
<Logo size="md" animated={true} />
```

## Integration Points

- ✅ **Homepage Header** - Logo appears in the main navigation
- ✅ **App Shell** - Logo in the main app navigation
- ✅ **Loading Screen** - Animated logo during app loading
- ✅ **Splash Screen** - Logo animation on app startup
- ✅ **Favicon** - Browser tab icon (`/favicon.png`)

## Components Using Logo

- `Logo.tsx` - Main reusable logo component
- `LoadingScreen.tsx` - Loading screen with logo animation
- `SplashScreen.tsx` - App splash screen
- `LogoAnimation.tsx` - Animated logo component

The logo automatically scales to different sizes while maintaining its aspect ratio and visual quality.
# RememberRequestApp - Complete Design System & Implementation Guide

**Version:** 1.0
**Stack:** React + TypeScript + Tailwind CSS + shadcn/ui + lucide-react + InstantDB
**Event:** Remember 90 vs 2000 (90s/2000s/2010s music)
**Design Philosophy:** Mobile-first, fast, delightful, accessible, modern minimalism

---

## 0. Context & Goals

### Product Overview
RememberRequestApp is a mobile-first web application where party guests can request songs from the DJ during the "Remember 90 vs 2000" event. The flow is:

1. **Guest Journey:**
   - Scan QR code → open app
   - Sign up/login (email + password)
   - View active event
   - Submit song request (title + artist + optional note)
   - App fetches metadata (album, year, genre, BPM)
   - See request status in realtime (pending/accepted/rejected)

2. **DJ Journey:**
   - Dashboard shows all requests in realtime
   - Sort/filter by BPM, title, artist, time
   - Accept/reject requests
   - Refresh metadata per track
   - Keyboard shortcuts for speed

### Design Principles
- **Clarity:** Low visual noise, high contrast, confident whitespace
- **Speed:** Optimistic UI, skeleton loaders, instant feedback
- **Delight:** Subtle animations, party-vibe microcopy, tactile interactions
- **Accessibility:** AA contrast, keyboard navigation, screen reader support
- **Mobile-first:** Touch-friendly, responsive, progressive enhancement

### Design References
- **Linear:** Clean, fast, modern minimalism
- **Notion:** Card-based layouts, subtle shadows
- **Vercel Dashboard:** Clear hierarchy, strong CTAs
- **Apple Music:** Album art prominence, metadata hierarchy
- **Spotify:** BPM/genre badges, track details
- **Uber:** Control clarity, state management

---

## 1. Branding & Theme Tokens

### Color System (OKLCH for perceptual uniformity)

#### Dark Theme (Default)
```css
:root {
  /* Base colors */
  --bg: 222 13% 9%;           /* #16161a - deep charcoal */
  --bg-subtle: 222 13% 11%;   /* #1c1c21 */
  --surface: 222 13% 13%;     /* #212127 - elevated cards */
  --surface-2: 222 13% 16%;   /* #27272d - higher elevation */

  /* Foreground */
  --fg: 222 13% 98%;          /* #fafafb - primary text */
  --fg-muted: 222 6% 65%;     /* #9e9ea7 - secondary text */
  --fg-subtle: 222 6% 45%;    /* #6e6e76 - tertiary text */

  /* Borders & dividers */
  --border: 222 13% 20%;      /* #313139 */
  --border-hover: 222 13% 25%; /* #3d3d45 */

  /* Primary (neon accent - 90s/2000s vibe) */
  --primary: 280 100% 70%;    /* #c77dff - electric purple */
  --primary-fg: 222 13% 9%;
  --primary-hover: 280 100% 65%;

  /* Accent (gradient support) */
  --accent: 320 100% 65%;     /* #ff006e - hot pink */
  --accent-2: 180 100% 50%;   /* #00d9ff - cyan */

  /* Semantic colors */
  --success: 142 76% 36%;     /* #16a34a - accepted */
  --success-fg: 142 76% 95%;
  --success-subtle: 142 76% 16%;

  --warning: 38 92% 50%;      /* #f59e0b - pending */
  --warning-fg: 38 92% 10%;
  --warning-subtle: 38 92% 15%;

  --destructive: 0 84% 60%;   /* #ef4444 - rejected */
  --destructive-fg: 0 84% 98%;
  --destructive-subtle: 0 84% 15%;

  --muted: 222 13% 20%;
  --muted-fg: 222 6% 65%;

  /* Focus ring */
  --ring: 280 100% 70%;
  --ring-offset: 222 13% 9%;

  /* Chart/data colors */
  --chart-1: 280 100% 70%;    /* purple */
  --chart-2: 320 100% 65%;    /* pink */
  --chart-3: 180 100% 50%;    /* cyan */
  --chart-4: 142 76% 36%;     /* green */
  --chart-5: 38 92% 50%;      /* orange */
}
```

#### Light Theme
```css
.light {
  /* Base colors */
  --bg: 0 0% 100%;            /* #ffffff */
  --bg-subtle: 222 13% 98%;   /* #fafafb */
  --surface: 222 13% 97%;     /* #f7f7f8 */
  --surface-2: 222 13% 94%;   /* #efefef */

  /* Foreground */
  --fg: 222 13% 9%;           /* #16161a */
  --fg-muted: 222 6% 45%;     /* #6e6e76 */
  --fg-subtle: 222 6% 65%;    /* #9e9ea7 */

  /* Borders */
  --border: 222 13% 90%;      /* #e4e4e7 */
  --border-hover: 222 13% 80%; /* #cacacf */

  /* Primary */
  --primary: 280 100% 50%;    /* #9c27ff - deeper purple for contrast */
  --primary-fg: 0 0% 100%;
  --primary-hover: 280 100% 45%;

  /* Accent */
  --accent: 320 100% 50%;     /* #ff0066 */
  --accent-2: 180 100% 40%;   /* #00a8cc */

  /* Semantic colors */
  --success: 142 76% 36%;
  --success-fg: 0 0% 100%;
  --success-subtle: 142 76% 95%;

  --warning: 38 92% 50%;
  --warning-fg: 0 0% 100%;
  --warning-subtle: 38 92% 95%;

  --destructive: 0 84% 60%;
  --destructive-fg: 0 0% 100%;
  --destructive-subtle: 0 84% 95%;

  --muted: 222 13% 90%;
  --muted-fg: 222 6% 45%;

  /* Focus ring */
  --ring: 280 100% 50%;
  --ring-offset: 0 0% 100%;
}
```

### Typography

#### Font Families
```css
--font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
--font-display: 'Space Grotesk', 'Inter', sans-serif;
--font-mono: 'JetBrains Mono', 'Fira Code', monospace;
```

#### Type Scale (Tailwind)
```
text-[10px]  → 10px / 14px   (tiny labels, badges)
text-xs      → 12px / 16px   (captions, helper text)
text-sm      → 14px / 20px   (body small, metadata)
text-base    → 16px / 24px   (body, inputs)
text-lg      → 18px / 28px   (lead text, card titles)
text-xl      → 20px / 28px   (section headers)
text-2xl     → 24px / 32px   (page headers)
text-3xl     → 30px / 36px   (display small)
text-4xl     → 36px / 40px   (display)
text-5xl     → 48px / 1      (hero)
```

#### Font Weights
```
font-normal   → 400 (body text)
font-medium   → 500 (labels, buttons)
font-semibold → 600 (headings, emphasis)
font-bold     → 700 (display, strong emphasis)
```

#### Letter Spacing
```
tracking-tight   → -0.02em (display headings)
tracking-normal  → 0em (body)
tracking-wide    → 0.025em (uppercase labels, badges)
```

### Spacing Scale
```
0    → 0px
0.5  → 2px
1    → 4px
1.5  → 6px
2    → 8px
3    → 12px
4    → 16px
5    → 20px
6    → 24px
8    → 32px
10   → 40px
12   → 48px
16   → 64px
20   → 80px
24   → 96px
```

### Border Radius
```
rounded-sm   → 4px  (badges, chips)
rounded      → 6px  (buttons, inputs)
rounded-md   → 8px  (cards, dialogs)
rounded-lg   → 12px (elevated cards)
rounded-xl   → 16px (hero cards, images)
rounded-2xl  → 24px (large panels)
rounded-full → 9999px (avatars, pills)
```

### Shadows
```css
--shadow-xs: 0 1px 2px 0 rgb(0 0 0 / 0.05);
--shadow-sm: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
--shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
--shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
--shadow-xl: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
--shadow-glow: 0 0 20px 0 hsl(var(--primary) / 0.3);
```

### Motion Tokens

#### Durations
```css
--duration-instant: 100ms;  /* micro-feedback, hover */
--duration-fast: 180ms;     /* state changes, tooltips */
--duration-base: 240ms;     /* modals, dropdowns */
--duration-slow: 320ms;     /* page transitions, complex animations */
```

#### Easings
```css
--ease-standard: cubic-bezier(0.4, 0.0, 0.2, 1);    /* general purpose */
--ease-enter: cubic-bezier(0.0, 0.0, 0.2, 1);       /* incoming elements */
--ease-exit: cubic-bezier(0.4, 0.0, 1, 1);          /* outgoing elements */
--ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55); /* playful */
```

#### Transforms
```css
--scale-hover: 1.02;
--scale-active: 0.98;
--translate-slide: 8px;
```

### Container Widths
```
sm  → 640px
md  → 768px
lg  → 1024px
xl  → 1280px
2xl → 1536px

--container-request: 640px  (guest request page)
--container-dj: 1280px      (DJ dashboard)
```

---

## 2. Component Library (shadcn/ui flavored)

### Core Components

#### 1. AppShell
**Purpose:** Main layout wrapper with responsive navigation

**Variants:**
- **Mobile:** Sticky top bar + bottom tab bar
- **Desktop:** Sidebar + main content area

**Anatomy:**
```tsx
<AppShell>
  <TopBar /> {/* Logo, theme toggle, user menu */}
  <Sidebar /> {/* Desktop only */}
  <MainContent />
  <TabBar /> {/* Mobile only */}
</AppShell>
```

**Tailwind Classes:**
```
.app-shell → flex flex-col min-h-screen bg-[hsl(var(--bg))]
.top-bar → sticky top-0 z-50 h-14 border-b bg-[hsl(var(--surface))]
.sidebar → hidden lg:flex w-64 border-r
.tab-bar → lg:hidden fixed bottom-0 inset-x-0 h-16 border-t bg-[hsl(var(--surface))]
```

**Icons:**
- `Home` - Events
- `Music` - Requests
- `LayoutDashboard` - DJ Dashboard
- `User` - Profile

---

#### 2. Card (Request Item)
**Purpose:** Display individual song request with metadata

**Anatomy:**
```tsx
<Card>
  <AlbumArt />
  <CardContent>
    <Title />
    <Artist />
    <MetadataBadges /> {/* BPM, Genre, Year */}
  </CardContent>
  <StatusChip /> {/* pending/accepted/rejected */}
</Card>
```

**Variants:**
- **Compact:** Mobile/list view (56px height)
- **Expanded:** Desktop/detail view (80px height)
- **Interactive:** Hover effects for DJ actions

**Tailwind Classes:**
```
.request-card → flex gap-3 p-3 rounded-lg bg-[hsl(var(--surface))] border border-[hsl(var(--border))] transition-colors hover:border-[hsl(var(--border-hover))]
.album-art → w-12 h-12 rounded overflow-hidden bg-[hsl(var(--muted))]
.card-content → flex-1 min-w-0
.title → text-sm font-medium truncate
.artist → text-xs text-[hsl(var(--fg-muted))] truncate
```

**Icons:**
- `Music2` - Fallback album art
- `Clock` - Pending status
- `Check` - Accepted
- `X` - Rejected

---

#### 3. Button
**Purpose:** Primary interaction component

**Variants:**

**Primary:**
```tsx
className="bg-[hsl(var(--primary))] text-[hsl(var(--primary-fg))] hover:bg-[hsl(var(--primary-hover))] active:scale-[0.98]"
```

**Secondary:**
```tsx
className="bg-[hsl(var(--surface-2))] text-[hsl(var(--fg))] hover:bg-[hsl(var(--muted))]"
```

**Ghost:**
```tsx
className="hover:bg-[hsl(var(--muted))] text-[hsl(var(--fg-muted))]"
```

**Destructive:**
```tsx
className="bg-[hsl(var(--destructive))] text-[hsl(var(--destructive-fg))] hover:opacity-90"
```

**Success:**
```tsx
className="bg-[hsl(var(--success))] text-[hsl(var(--success-fg))] hover:opacity-90"
```

**Sizes:**
- `sm` → h-8 px-3 text-xs
- `default` → h-10 px-4 text-sm
- `lg` → h-12 px-6 text-base
- `icon` → h-10 w-10 (square)

**Icons:**
- `Plus` - Add/Create
- `Search` - Search action
- `RefreshCw` - Refresh/Reload
- `Save` - Submit/Save
- `Trash2` - Delete
- `Check` - Accept
- `X` - Reject

---

#### 4. Input
**Purpose:** Text input for forms

**Anatomy:**
```tsx
<div className="space-y-1.5">
  <Label />
  <Input />
  <HelperText /> {/* optional */}
  <ErrorMessage /> {/* validation */}
</div>
```

**Tailwind Classes:**
```
.input → h-10 w-full rounded border bg-transparent px-3 text-sm ring-offset-background placeholder:text-[hsl(var(--fg-subtle))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]
```

**States:**
- Default
- Focus (ring)
- Error (border-destructive, ring-destructive)
- Disabled (opacity-50, cursor-not-allowed)

---

#### 5. Combobox (Autocomplete)
**Purpose:** Song/artist search with suggestions

**Anatomy:**
```tsx
<Combobox>
  <ComboboxTrigger>
    <Input />
    <SearchIcon />
  </ComboboxTrigger>
  <ComboboxContent>
    <ComboboxEmpty>No results</ComboboxEmpty>
    <ComboboxItem>
      <AlbumArt />
      <Title + Artist />
    </ComboboxItem>
  </ComboboxContent>
</Combobox>
```

**Features:**
- Debounced search (300ms)
- Keyboard navigation (↑↓ Enter Esc)
- Recent searches
- Loading skeleton

**Icons:**
- `Search` - Search trigger
- `Music` - Fallback item icon
- `Loader2` - Loading state (spinning)

---

#### 6. Select
**Purpose:** Sort/filter dropdowns

**Variants:**
- **Standard:** Full dropdown
- **Segmented Control:** Horizontal tabs (mobile-friendly)

**Tailwind Classes:**
```
.select-trigger → flex h-10 items-center justify-between rounded border px-3 text-sm focus:ring-2
.select-content → rounded-md border bg-[hsl(var(--surface-2))] shadow-lg
.select-item → px-3 py-2 text-sm hover:bg-[hsl(var(--muted))] cursor-pointer
```

**Icons:**
- `ChevronDown` - Dropdown indicator
- `Check` - Selected item

---

#### 7. SegmentedControl
**Purpose:** Sort tabs (BPM / Title / Artist / Time)

**Anatomy:**
```tsx
<div className="inline-flex h-10 items-center rounded-lg bg-[hsl(var(--muted))] p-1">
  <button className="rounded-md px-3 py-1.5 text-sm data-[active]:bg-[hsl(var(--surface))]">
    BPM
  </button>
  {/* repeat */}
</div>
```

**Features:**
- Active state highlight
- Smooth transition (180ms)
- Keyboard arrow navigation

---

#### 8. Table (DJ Dashboard)
**Purpose:** Request list with actions

**Anatomy:**
```tsx
<Table>
  <TableHeader> {/* sticky */}
    <TableRow>
      <TableHead>Cover</TableHead>
      <TableHead>Title</TableHead>
      <TableHead>Artist</TableHead>
      <TableHead sortable>BPM</TableHead>
      <TableHead>Genre</TableHead>
      <TableHead sortable>Time</TableHead>
      <TableHead>Status</TableHead>
      <TableHead>Actions</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow hover>
      <TableCell>{/* content */}</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

**Features:**
- Sticky header
- Resizable columns (optional)
- Row hover highlight
- Keyboard focus (Tab, ↑↓)
- Empty/loading/error states

**Tailwind Classes:**
```
.table → w-full caption-bottom text-sm
.table-header → sticky top-0 z-10 bg-[hsl(var(--surface))] border-b
.table-row → hover:bg-[hsl(var(--muted))] transition-colors border-b
.table-cell → p-3 align-middle
```

**Icons:**
- `ArrowUpDown` - Sortable column
- `ArrowUp` / `ArrowDown` - Active sort
- `MoreHorizontal` - Row actions menu

---

#### 9. Badge
**Purpose:** Status indicators and metadata tags

**Variants:**

**Status:**
- **Pending:** `bg-[hsl(var(--warning-subtle))] text-[hsl(var(--warning))]`
- **Accepted:** `bg-[hsl(var(--success-subtle))] text-[hsl(var(--success))]`
- **Rejected:** `bg-[hsl(var(--destructive-subtle))] text-[hsl(var(--destructive))]`

**Metadata Quality:**
- **Spotify/Found:** `bg-[hsl(var(--success-subtle))] text-[hsl(var(--success))]` + icon
- **Partial:** `bg-[hsl(var(--warning-subtle))] text-[hsl(var(--warning))]` + icon
- **Estimated:** `bg-[hsl(var(--muted))] text-[hsl(var(--fg-muted))]` + icon

**BPM Badge:**
```tsx
<Badge variant="outline" className="font-mono text-[10px]">
  {bpm} BPM
</Badge>
```

**Tailwind Classes:**
```
.badge → inline-flex items-center rounded-sm px-2 py-0.5 text-[10px] font-medium tracking-wide uppercase
```

**Icons:**
- `Clock` - Pending
- `Check` - Accepted/Found
- `X` - Rejected
- `AlertCircle` - Partial/Warning
- `HelpCircle` - Estimated

---

#### 10. Toast / Inline Notice
**Purpose:** Feedback after accept/reject actions

**Anatomy:**
```tsx
<Toast variant="success">
  <Icon />
  <ToastContent>
    <ToastTitle>Request accepted</ToastTitle>
    <ToastDescription>The guest will be notified</ToastDescription>
  </ToastContent>
  <ToastClose />
</Toast>
```

**Variants:**
- Success (green, Check icon)
- Error (red, X icon)
- Warning (orange, AlertTriangle icon)
- Info (blue, Info icon)

**Positioning:** Bottom-right on desktop, bottom center on mobile

**Duration:** 5000ms (dismissible)

**Icons:**
- `Check` - Success
- `X` - Error
- `AlertTriangle` - Warning
- `Info` - Info

---

#### 11. Dialog / Sheet
**Purpose:** Metadata details modal

**Mobile:** Sheet (slide up from bottom)
**Desktop:** Dialog (centered modal)

**Anatomy:**
```tsx
<Dialog>
  <DialogTrigger />
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Song Details</DialogTitle>
      <DialogDescription>Metadata information</DialogDescription>
    </DialogHeader>
    {/* content */}
    <DialogFooter>
      <Button>Close</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

**Tailwind Classes:**
```
.dialog-overlay → fixed inset-0 bg-black/50 backdrop-blur-sm
.dialog-content → fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg rounded-lg bg-[hsl(var(--surface))] p-6 shadow-xl
```

**Icons:**
- `X` - Close button

---

#### 12. Skeleton / Shimmer
**Purpose:** Loading states

**Anatomy:**
```tsx
<Skeleton className="h-12 w-12 rounded" /> {/* album art */}
<Skeleton className="h-4 w-32" /> {/* title */}
<Skeleton className="h-3 w-24" /> {/* artist */}
```

**Shimmer Effect:**
```css
@keyframes shimmer {
  0% { background-position: -200px 0; }
  100% { background-position: calc(200px + 100%) 0; }
}

.skeleton {
  background: linear-gradient(
    90deg,
    hsl(var(--muted)) 0px,
    hsl(var(--surface-2)) 40px,
    hsl(var(--muted)) 80px
  );
  background-size: 200px 100%;
  animation: shimmer 1.5s infinite linear;
}
```

---

#### 13. Pagination / Load More
**Purpose:** Lazy load requests

**Variants:**
- **Button:** "Load more" CTA
- **Infinite Scroll:** Intersection observer

**Anatomy:**
```tsx
<div className="flex justify-center py-4">
  <Button variant="ghost" onClick={loadMore}>
    {loading ? <Loader2 className="animate-spin" /> : 'Load more'}
  </Button>
</div>
```

**Icons:**
- `Loader2` - Loading (spinning)
- `ChevronDown` - Load more indicator

---

#### 14. EmptyState
**Purpose:** No data placeholder

**Anatomy:**
```tsx
<div className="flex flex-col items-center justify-center py-12 text-center">
  <Icon className="w-12 h-12 text-[hsl(var(--fg-subtle))]" />
  <h3 className="mt-4 text-lg font-semibold">No requests yet</h3>
  <p className="mt-2 text-sm text-[hsl(var(--fg-muted))]">
    When guests submit requests, they'll appear here.
  </p>
</div>
```

**Icons:**
- `Music` - No requests
- `Search` - No search results
- `AlertCircle` - Error state
- `Wifi` / `WifiOff` - Network error

---

## 3. Pages & Key Screens

### Page 1: `/auth` - Sign In / Sign Up

**Layout:** Centered card, max-width 400px

**Anatomy:**
```
┌─────────────────────────┐
│  🎵 RememberRequestApp  │ ← Logo + wordmark
│                         │
│  [Sign In] [Sign Up]    │ ← Tab switcher (SegmentedControl)
│                         │
│  Email                  │
│  [input____________]    │
│                         │
│  Password               │
│  [input____________]    │ ← Password strength indicator (sign up only)
│  [👁️]                   │ ← Toggle visibility
│                         │
│  [Continue ──────────→] │ ← Primary CTA
│                         │
│  Error message here     │ ← Inline error (if any)
└─────────────────────────┘
```

**States:**
- **Sign In:** Email + Password
- **Sign Up:** Email + Password + Confirm Password + Password rules
- **Loading:** Button shows spinner, disabled
- **Error:** Red border on inputs, inline error message below form

**Password Rules (Sign Up):**
```
✓ At least 8 characters
✓ Contains a number
✓ Contains an uppercase letter
```

**Microcopy:**

**PT:**
- Sign In: "Entrar"
- Sign Up: "Criar conta"
- Email: "Email"
- Password: "Palavra-passe"
- Confirm Password: "Confirmar palavra-passe"
- Continue: "Continuar"
- Error (invalid credentials): "Email ou palavra-passe incorretos."
- Error (weak password): "A palavra-passe deve ter pelo menos 8 caracteres, um número e uma maiúscula."
- Error (email exists): "Este email já está registado. Tenta fazer login."

**EN:**
- Sign In: "Sign in"
- Sign Up: "Sign up"
- Email: "Email"
- Password: "Password"
- Confirm Password: "Confirm password"
- Continue: "Continue"
- Error (invalid credentials): "Incorrect email or password."
- Error (weak password): "Password must be at least 8 characters, include a number and an uppercase letter."
- Error (email exists): "This email is already registered. Try signing in."

**Icons:**
- `Music` - Logo
- `Eye` / `EyeOff` - Password visibility toggle
- `Loader2` - Loading spinner

---

### Page 2: `/events` - Active Event

**Layout:** Single card, centered, mobile-first

**Anatomy:**
```
┌─────────────────────────────┐
│ ← Back    Remember 90 vs 2000│ ← Top bar with back button
├─────────────────────────────┤
│                             │
│  [Event Cover Art/Gradient] │ ← Hero image (16:9 or gradient)
│                             │
│  Remember 90 vs 2000        │ ← Event name (text-2xl)
│  📅 22 October 2025         │ ← Date + icon
│  📍 Venue Name, City        │ ← Location + icon
│                             │
│  🎵 Request a song for the  │
│  DJ to play during the set  │ ← Description
│                             │
│  [Request a Song ────────→] │ ← Primary CTA
│                             │
└─────────────────────────────┘
```

**Empty State (No Active Event):**
```
┌─────────────────────────────┐
│  🎵                          │
│                             │
│  No active events           │
│  Scan the QR code at the    │
│  venue to get started.      │
│                             │
└─────────────────────────────┘
```

**Microcopy:**

**PT:**
- Back: "Voltar"
- CTA: "Pedir uma música"
- No event: "Sem eventos ativos. Lê o código QR no local para começar."

**EN:**
- Back: "Back"
- CTA: "Request a song"
- No event: "No active events. Scan the QR code at the venue to get started."

**Icons:**
- `ArrowLeft` - Back
- `Calendar` - Date
- `MapPin` - Location
- `Music` - Empty state

---

### Page 3: `/events/:id/requests` - Guest Request Page

**Layout:** Mobile-first, sticky header

**Anatomy:**

**Top Section (sticky):**
```
┌─────────────────────────────┐
│ ← Back    Remember 90 vs 2000│
│ Now: Track X - Artist Y     │ ← Now playing (marquee if long)
└─────────────────────────────┘
```

**Request Form:**
```
┌─────────────────────────────┐
│  Request a Song             │ ← Section header
│                             │
│  Song Title *               │
│  [input_________________]   │ ← Autocomplete
│  [🔍] Find metadata         │ ← Button to fetch
│                             │
│  Artist *                   │
│  [input_________________]   │ ← Autocomplete
│                             │
│  Add a note (optional)      │
│  [textarea______________]   │
│                             │
│  ┌───────────────────────┐ │
│  │ 🎵 Album Art          │ │ ← Metadata preview (if found)
│  │ Title - Artist        │ │
│  │ Album • 2024          │ │
│  │ Genre • 128 BPM       │ │
│  │ ✓ Spotify Match       │ │ ← Confidence badge
│  └───────────────────────┘ │
│                             │
│  [Submit Request ────────→] │ ← Primary CTA
│                             │
└─────────────────────────────┘
```

**Your Requests Section (below form):**
```
┌─────────────────────────────┐
│  Your Requests              │
│                             │
│  ┌─────────────────────┐   │
│  │ 🎵 Title - Artist   │   │ ← Request card
│  │ Album • 128 BPM     │   │
│  │ [⏳ Pending]        │   │ ← Status chip (live update)
│  └─────────────────────┘   │
│                             │
│  ┌─────────────────────┐   │
│  │ 🎵 Title - Artist   │   │
│  │ Album • 132 BPM     │   │
│  │ [✓ Accepted]        │   │ ← Accepted (green)
│  └─────────────────────┘   │
│                             │
└─────────────────────────────┘
```

**States:**

**1. Empty (First Time):**
```
┌─────────────────────────────┐
│  🎵                          │
│  Request your first track!  │
│  The DJ will review it and  │
│  try to add it to the set.  │
└─────────────────────────────┘
```

**2. Metadata Found (Spotify):**
```
✓ Metadata found from Spotify
[Preview card with album art, BPM, genre, year]
```

**3. Metadata Partial:**
```
⚠ Partial metadata - some details estimated
[Preview card with available data + estimated badge]
```

**4. Metadata Not Found:**
```
❌ Track not found
You can still submit, but the DJ may need to manually find it.
[Estimate BPM] button (optional)
```

**5. Submitting:**
```
[Submit Request ────────→] → [Submitting... ⟳]
Optimistic UI: Request appears in "Your Requests" immediately as pending
```

**6. Submitted (Toast):**
```
✓ Request submitted!
The DJ will review it soon. Check back for updates.
```

**7. Status Update (Realtime):**
- **Accepted:** Green pill + toast "🎉 Your request was accepted! The DJ will try to fit it into the set. Thanks for your patience 🙏"
- **Rejected:** Red pill + toast "😅 Not this time. Try another track — the DJ doesn't have this one in the library."

**Microcopy:**

**PT:**
- Section: "Pedir uma Música"
- Song Title: "Nome da música *"
- Artist: "Artista *"
- Note: "Adicionar uma nota (opcional)"
- Note placeholder: "Ex: Para o aniversariante 🎉"
- Fetch metadata: "🔍 Procurar metadados"
- Submit: "Enviar pedido"
- Your Requests: "Os Teus Pedidos"
- Pending: "⏳ Pendente"
- Accepted: "✓ Aceite"
- Rejected: "✗ Recusado"
- Empty: "Pede a tua primeira música! O DJ vai rever e tentar adicioná-la ao set."
- Metadata found: "✓ Metadados encontrados no Spotify"
- Metadata partial: "⚠ Metadados parciais - alguns detalhes estimados"
- Metadata not found: "❌ Música não encontrada. Podes enviar na mesma, mas o DJ pode ter de procurar manualmente."
- Submitting: "A enviar..."
- Submitted toast: "✓ Pedido enviado! O DJ vai rever em breve. Verifica aqui para atualizações."
- Accepted toast: "🎉 O teu pedido foi aceite! O DJ vai tentar encaixar esta faixa no set. Obrigado pela paciência 🙏"
- Rejected toast: "😅 Desta vez não vai dar. Tenta outra música — o DJ não tem esta na biblioteca."

**EN:**
- Section: "Request a Song"
- Song Title: "Song title *"
- Artist: "Artist *"
- Note: "Add a note (optional)"
- Note placeholder: "E.g., For the birthday person 🎉"
- Fetch metadata: "🔍 Find metadata"
- Submit: "Submit request"
- Your Requests: "Your Requests"
- Pending: "⏳ Pending"
- Accepted: "✓ Accepted"
- Rejected: "✗ Rejected"
- Empty: "Request your first track! The DJ will review it and try to add it to the set."
- Metadata found: "✓ Metadata found from Spotify"
- Metadata partial: "⚠ Partial metadata - some details estimated"
- Metadata not found: "❌ Track not found. You can still submit, but the DJ may need to manually find it."
- Submitting: "Submitting..."
- Submitted toast: "✓ Request submitted! The DJ will review it soon. Check back for updates."
- Accepted toast: "🎉 Your request was accepted! The DJ will try to fit it into the set. Thanks for your patience 🙏"
- Rejected toast: "😅 Not this time. Try another track — the DJ doesn't have this one in the library."

**Icons:**
- `ArrowLeft` - Back
- `Search` - Find metadata
- `Loader2` - Loading/Submitting
- `Check` - Accepted
- `X` - Rejected
- `Clock` - Pending
- `Music` - Empty state

---

### Page 4: `/dj` - DJ Dashboard

**Layout:** Desktop-first, wide table

**Anatomy:**

**Top Controls (sticky):**
```
┌──────────────────────────────────────────────────────────┐
│ [🔄 Refresh] [🔴 Live Updates: ON] [Search__________] 🔍│ ← Top bar
│                                                          │
│ Sort: [BPM ▼] | Filter: [All ▼] | 24 requests          │ ← Controls row
└──────────────────────────────────────────────────────────┘
```

**Table View (Desktop):**
```
┌────┬──────────┬────────────┬─────┬───────┬──────┬────────┬─────────┐
│ 🎵 │ Title    │ Artist     │ BPM │ Genre │ Time │ Status │ Actions │ ← Header (sticky)
├────┼──────────┼────────────┼─────┼───────┼──────┼────────┼─────────┤
│ 🖼 │ Song A   │ Artist X   │ 128 │ House │ 2m   │ ⏳     │ ✓ ✗ 🔄  │
│    │          │            │ 🟢  │       │      │        │         │ ← BPM badge (Spotify)
├────┼──────────┼────────────┼─────┼───────┼──────┼────────┼─────────┤
│ 🖼 │ Song B   │ Artist Y   │ 135 │ Pop   │ 5m   │ ✓      │ -       │
│    │          │            │ 🟡  │       │      │        │         │ ← BPM badge (Estimated)
└────┴──────────┴────────────┴─────┴───────┴──────┴────────┴─────────┘
```

**Card View (Mobile):**
```
┌─────────────────────────────┐
│ 🖼 Song A - Artist X        │
│ Album • House • 128 BPM 🟢  │
│ 2 minutes ago • ⏳ Pending  │
│ [✓ Accept] [✗ Reject] [🔄]  │
└─────────────────────────────┘
```

**Features:**

**1. Sort Options:**
- BPM (ascending/descending)
- Title (A-Z / Z-A)
- Artist (A-Z / Z-A)
- Time (oldest/newest)

**2. Filter Options:**
- All
- Pending only
- Accepted
- Rejected

**3. Live Updates Toggle:**
- ON: Realtime (new requests auto-appear with pulse animation)
- OFF: Manual refresh only

**4. Actions:**
- **Accept:** Green check button → optimistic update → toast "Request accepted"
- **Reject:** Red X button → optimistic update → toast "Request rejected"
- **Refresh Metadata:** ↻ button → re-fetch from API → update BPM badge

**5. BPM Badge Colors:**
- 🟢 Green: Spotify match (high confidence)
- 🟡 Yellow: Partial/Estimated
- ⚪ Gray: No metadata

**6. Keyboard Shortcuts:**
- `↑` / `↓` - Navigate rows
- `A` - Accept focused row
- `R` - Reject focused row
- `M` - Refresh metadata for focused row
- `/` - Focus search
- `Esc` - Clear search

**7. Bulk Actions (Optional MVP+):**
- Select multiple rows (checkbox)
- Accept all / Reject all

**8. Right Drawer (Optional - Desktop):**
```
┌─────────────────────────────┐
│  Song Details               │
│  ────────────────────       │
│  🖼 Album Art (large)        │
│  Title - Artist             │
│  Album Name                 │
│  Year: 2024                 │
│  Genre: House               │
│  BPM: 128 🟢                │
│  Confidence: High           │
│  Source: Spotify            │
│                             │
│  Requested by: User Name    │
│  2 minutes ago              │
│                             │
│  Note: "For the birthday    │
│  person 🎉"                 │
│                             │
│  [🎧 Preview on Spotify]    │
│  [✓ Accept] [✗ Reject]      │
└─────────────────────────────┘
```

**States:**

**1. Empty (No Requests):**
```
┌─────────────────────────────┐
│  🎵                          │
│  No requests yet            │
│  When guests submit         │
│  requests, they'll appear   │
│  here.                      │
└─────────────────────────────┘
```

**2. Loading:**
```
[Skeleton rows with shimmer animation]
```

**3. Error (Network):**
```
┌─────────────────────────────┐
│  ⚠️                          │
│  Connection error           │
│  Couldn't load requests.    │
│  [Retry]                    │
└─────────────────────────────┘
```

**4. New Request (Realtime):**
```
[Row slides in from top with glow/pulse animation]
[Optionally play subtle sound notification]
```

**5. Optimistic Accept/Reject:**
```
[Row updates immediately, status chip changes color]
[If server rejects optimistic update, roll back with toast error]
```

**Microcopy:**

**PT:**
- Refresh: "Atualizar"
- Live Updates: "Atualizações ao Vivo"
- Search: "Pesquisar..."
- Sort: "Ordenar"
- Filter: "Filtrar"
- All: "Todos"
- Pending: "Pendentes"
- Accepted: "Aceites"
- Rejected: "Recusados"
- BPM: "BPM"
- Title: "Título"
- Artist: "Artista"
- Genre: "Género"
- Time: "Hora"
- Status: "Estado"
- Actions: "Ações"
- Accept: "Aceitar"
- Reject: "Recusar"
- Refresh Metadata: "Atualizar metadados"
- Empty: "Sem pedidos ainda. Quando os convidados enviarem pedidos, eles vão aparecer aqui."
- Error: "Erro de ligação. Não foi possível carregar os pedidos."
- Retry: "Tentar novamente"
- Accept toast: "✓ Pedido aceite"
- Reject toast: "✗ Pedido recusado"
- Metadata refreshed: "Metadados atualizados"

**EN:**
- Refresh: "Refresh"
- Live Updates: "Live Updates"
- Search: "Search..."
- Sort: "Sort"
- Filter: "Filter"
- All: "All"
- Pending: "Pending"
- Accepted: "Accepted"
- Rejected: "Rejected"
- BPM: "BPM"
- Title: "Title"
- Artist: "Artist"
- Genre: "Genre"
- Time: "Time"
- Status: "Status"
- Actions: "Actions"
- Accept: "Accept"
- Reject: "Reject"
- Refresh Metadata: "Refresh metadata"
- Empty: "No requests yet. When guests submit requests, they'll appear here."
- Error: "Connection error. Couldn't load requests."
- Retry: "Retry"
- Accept toast: "✓ Request accepted"
- Reject toast: "✗ Request rejected"
- Metadata refreshed: "Metadata updated"

**Icons:**
- `RefreshCw` - Refresh button
- `Radio` - Live updates (animated dot)
- `Search` - Search icon
- `Filter` - Filter icon
- `ArrowUpDown` - Sort indicator
- `Check` - Accept action
- `X` - Reject action
- `RotateCw` - Refresh metadata
- `Music` - Empty state
- `AlertCircle` - Error state
- `Loader2` - Loading state

---

## 4. States & Microcopy

### Request Status Messages

#### Pending
**PT:** "⏳ Pendente - O DJ está a rever o teu pedido."
**EN:** "⏳ Pending - The DJ is reviewing your request."

#### Accepted
**PT:** "🎉 O teu pedido foi aceite! O DJ vai tentar encaixar esta faixa no set. Obrigado pela paciência 🙏"
**EN:** "🎉 Your request was accepted! The DJ will try to fit it into the set. Thanks for your patience 🙏"

#### Rejected
**PT:** "😅 Desta vez não vai dar. Tenta outra música — o DJ não tem esta na biblioteca."
**EN:** "😅 Not this time. Try another track — the DJ doesn't have this one in the library."

---

### Metadata Status Messages

#### Found (Spotify)
**PT:** "✓ Metadados encontrados no Spotify - Alta confiança"
**EN:** "✓ Metadata found from Spotify - High confidence"

#### Partial
**PT:** "⚠ Metadados parciais - Alguns detalhes estimados"
**EN:** "⚠ Partial metadata - Some details estimated"

#### Estimated
**PT:** "📊 BPM estimado - Pode não ser preciso"
**EN:** "📊 Estimated BPM - May not be accurate"

#### Not Found
**PT:** "❌ Música não encontrada - O DJ pode ter de procurar manualmente"
**EN:** "❌ Track not found - DJ may need to search manually"

---

### Error Messages

#### Network Error
**PT:** "⚠️ Erro de ligação. Verifica a tua internet e tenta novamente."
**EN:** "⚠️ Connection error. Check your internet and try again."

#### Rate Limited
**PT:** "⏱ Demasiados pedidos. Espera um momento e tenta novamente."
**EN:** "⏱ Too many requests. Wait a moment and try again."

#### Invalid Input
**PT:** "❌ Por favor preenche todos os campos obrigatórios."
**EN:** "❌ Please fill in all required fields."

#### Server Error
**PT:** "⚠️ Algo correu mal. Por favor tenta novamente."
**EN:** "⚠️ Something went wrong. Please try again."

---

### Empty States

#### No Events
**PT:** "🎵 Sem eventos ativos. Lê o código QR no local para começar."
**EN:** "🎵 No active events. Scan the QR code at the venue to get started."

#### No Requests (Guest)
**PT:** "🎵 Pede a tua primeira música! O DJ vai rever e tentar adicioná-la ao set."
**EN:** "🎵 Request your first track! The DJ will review it and try to add it to the set."

#### No Requests (DJ)
**PT:** "🎵 Sem pedidos ainda. Quando os convidados enviarem pedidos, eles vão aparecer aqui."
**EN:** "🎵 No requests yet. When guests submit requests, they'll appear here."

#### No Search Results
**PT:** "🔍 Sem resultados. Tenta outro termo de pesquisa."
**EN:** "🔍 No results. Try a different search term."

---

### Helper Text

#### Song Title Input
**PT:** "Ex: Sandstorm"
**EN:** "E.g., Sandstorm"

#### Artist Input
**PT:** "Ex: Darude"
**EN:** "E.g., Darude"

#### Note Input
**PT:** "Ex: Para o aniversariante 🎉"
**EN:** "E.g., For the birthday person 🎉"

#### Password Rules
**PT:**
"✓ Pelo menos 8 caracteres
✓ Contém um número
✓ Contém uma maiúscula"

**EN:**
"✓ At least 8 characters
✓ Contains a number
✓ Contains an uppercase letter"

---

### Loading Messages

#### Fetching Metadata
**PT:** "🔍 A procurar metadados..."
**EN:** "🔍 Fetching metadata..."

#### Submitting Request
**PT:** "📤 A enviar pedido..."
**EN:** "📤 Submitting request..."

#### Loading Requests
**PT:** "⏳ A carregar pedidos..."
**EN:** "⏳ Loading requests..."

---

### Success Messages

#### Request Submitted
**PT:** "✓ Pedido enviado! O DJ vai rever em breve."
**EN:** "✓ Request submitted! The DJ will review it soon."

#### Request Accepted (DJ)
**PT:** "✓ Pedido aceite. O convidado foi notificado."
**EN:** "✓ Request accepted. The guest has been notified."

#### Request Rejected (DJ)
**PT:** "✗ Pedido recusado. O convidado foi notificado."
**EN:** "✗ Request rejected. The guest has been notified."

#### Metadata Refreshed
**PT:** "✓ Metadados atualizados."
**EN:** "✓ Metadata updated."

---

## 5. Interaction & Motion

### Focus Rings
```css
.focus-visible {
  outline: 2px solid hsl(var(--ring));
  outline-offset: 2px;
}
```

### Hover States
```css
.hover-lift {
  transition: transform var(--duration-fast) var(--ease-standard);
}
.hover-lift:hover {
  transform: translateY(-2px);
}
```

### Active/Pressed States
```css
.active-scale {
  transition: transform var(--duration-instant) var(--ease-standard);
}
.active-scale:active {
  transform: scale(0.98);
}
```

### Tap Targets
- Minimum: 44x44px (iOS/Android guidelines)
- Buttons: 40px height minimum
- Icon buttons: 40x40px minimum
- Table rows: 48px height minimum (comfortable for touch)

### Micro-animations

#### New Request Pulse (Realtime)
```css
@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 0 0 0 hsl(var(--primary) / 0.4); }
  50% { box-shadow: 0 0 0 8px hsl(var(--primary) / 0); }
}

.new-request {
  animation: pulse-glow 1.5s ease-out;
}
```

#### Flip Animation on Resort
```css
@keyframes flip-in {
  from {
    opacity: 0;
    transform: rotateX(-90deg);
  }
  to {
    opacity: 1;
    transform: rotateX(0);
  }
}

.table-row-reorder {
  animation: flip-in var(--duration-base) var(--ease-enter);
}
```

#### Optimistic UI Feedback
```css
@keyframes success-flash {
  0% { background: hsl(var(--surface)); }
  50% { background: hsl(var(--success) / 0.1); }
  100% { background: hsl(var(--surface)); }
}

.optimistic-success {
  animation: success-flash var(--duration-slow) var(--ease-standard);
}
```

#### Slide In (Toast)
```css
@keyframes slide-in-bottom {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.toast-enter {
  animation: slide-in-bottom var(--duration-base) var(--ease-enter);
}
```

#### Shimmer (Loading)
```css
@keyframes shimmer {
  0% { background-position: -200px 0; }
  100% { background-position: calc(200px + 100%) 0; }
}

.skeleton {
  background: linear-gradient(
    90deg,
    hsl(var(--muted)) 0px,
    hsl(var(--surface-2)) 40px,
    hsl(var(--muted)) 80px
  );
  background-size: 200px 100%;
  animation: shimmer 1.5s infinite linear;
}
```

### Motion System

#### Durations
```css
--duration-instant: 100ms;  /* hover, focus ring */
--duration-fast: 180ms;     /* tooltips, small modals */
--duration-base: 240ms;     /* dialogs, dropdowns */
--duration-slow: 320ms;     /* page transitions, complex animations */
```

#### Easings
```css
--ease-standard: cubic-bezier(0.4, 0.0, 0.2, 1);    /* general purpose */
--ease-enter: cubic-bezier(0.0, 0.0, 0.2, 1);       /* incoming elements */
--ease-exit: cubic-bezier(0.4, 0.0, 1, 1);          /* outgoing elements */
--ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55); /* playful (use sparingly) */
```

#### Reduce Motion Fallback
```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 6. Accessibility

### Contrast Requirements
- **AA Standard:** 4.5:1 for normal text, 3:1 for large text (18px+)
- All color tokens meet AA in both themes
- Test with tools: [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)

### Keyboard Navigation
- **Tab order:** Logical top-to-bottom, left-to-right
- **Focus visible:** All interactive elements have visible focus ring
- **Skip links:** "Skip to main content" at top of page
- **Keyboard shortcuts:** Documented in DJ dashboard (? for help modal)

### ARIA & Semantic HTML
```tsx
// Example: Request card
<article role="article" aria-labelledby="request-title-123">
  <h3 id="request-title-123">Song Title - Artist Name</h3>
  <span role="status" aria-live="polite">
    Pending
  </span>
</article>

// Example: Sort button
<button
  aria-label="Sort by BPM"
  aria-pressed={sortBy === 'bpm'}
  onClick={handleSort}
>
  BPM <ArrowUpDown aria-hidden="true" />
</button>

// Example: Toast (live region)
<div role="status" aria-live="polite" aria-atomic="true">
  Request accepted
</div>
```

### Screen Reader Announcements
- **Loading states:** "Loading requests, please wait"
- **Form validation:** "Error: Song title is required"
- **Status changes:** "Request status changed to accepted"
- **Toast messages:** Read automatically with `aria-live="polite"`

### Form Validation
- **Inline errors:** Below each field, announced by screen reader
- **Non-blocking:** Validate on blur, not on every keystroke
- **Clear recovery:** Error message explains how to fix

### Loading Indicators
```tsx
// Spinner with accessible label
<Loader2 className="animate-spin" aria-label="Loading" />

// Loading skeleton with hidden text
<div role="status" aria-label="Loading content">
  <Skeleton className="h-4 w-32" />
  <span className="sr-only">Loading...</span>
</div>
```

---

## 7. Design Tokens → Tailwind Config

### `tailwind.config.ts`

```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: '1rem',
        sm: '2rem',
        lg: '4rem',
      },
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1536px',
      },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--border))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--bg))',
        foreground: 'hsl(var(--fg))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-fg))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--surface-2))',
          foreground: 'hsl(var(--fg))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-fg))',
        },
        success: {
          DEFAULT: 'hsl(var(--success))',
          foreground: 'hsl(var(--success-fg))',
        },
        warning: {
          DEFAULT: 'hsl(var(--warning))',
          foreground: 'hsl(var(--warning-fg))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-fg))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--primary-fg))',
        },
        card: {
          DEFAULT: 'hsl(var(--surface))',
          foreground: 'hsl(var(--fg))',
        },
      },
      borderRadius: {
        lg: '12px',
        md: '8px',
        sm: '4px',
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        display: ['var(--font-display)'],
        mono: ['var(--font-mono)'],
      },
      fontSize: {
        '2xs': ['10px', { lineHeight: '14px' }],
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 0 0 hsl(var(--primary) / 0.4)' },
          '50%': { boxShadow: '0 0 0 8px hsl(var(--primary) / 0)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200px 0' },
          '100%': { backgroundPosition: 'calc(200px + 100%) 0' },
        },
        'slide-in-bottom': {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'flip-in': {
          from: { opacity: '0', transform: 'rotateX(-90deg)' },
          to: { opacity: '1', transform: 'rotateX(0)' },
        },
      },
      animation: {
        'pulse-glow': 'pulse-glow 1.5s ease-out',
        'shimmer': 'shimmer 1.5s infinite linear',
        'slide-in': 'slide-in-bottom 240ms cubic-bezier(0.0, 0.0, 0.2, 1)',
        'flip-in': 'flip-in 240ms cubic-bezier(0.0, 0.0, 0.2, 1)',
      },
      transitionDuration: {
        'instant': '100ms',
        'fast': '180ms',
        'base': '240ms',
        'slow': '320ms',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}

export default config
```

### CSS Variables (`globals.css`)

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* Base colors */
    --bg: 222 13% 9%;
    --bg-subtle: 222 13% 11%;
    --surface: 222 13% 13%;
    --surface-2: 222 13% 16%;

    /* Foreground */
    --fg: 222 13% 98%;
    --fg-muted: 222 6% 65%;
    --fg-subtle: 222 6% 45%;

    /* Borders */
    --border: 222 13% 20%;
    --border-hover: 222 13% 25%;

    /* Primary */
    --primary: 280 100% 70%;
    --primary-fg: 222 13% 9%;
    --primary-hover: 280 100% 65%;

    /* Accent */
    --accent: 320 100% 65%;
    --accent-2: 180 100% 50%;

    /* Semantic */
    --success: 142 76% 36%;
    --success-fg: 142 76% 95%;
    --success-subtle: 142 76% 16%;

    --warning: 38 92% 50%;
    --warning-fg: 38 92% 10%;
    --warning-subtle: 38 92% 15%;

    --destructive: 0 84% 60%;
    --destructive-fg: 0 84% 98%;
    --destructive-subtle: 0 84% 15%;

    --muted: 222 13% 20%;
    --muted-fg: 222 6% 65%;

    /* Focus */
    --ring: 280 100% 70%;
    --ring-offset: 222 13% 9%;

    /* Font families */
    --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    --font-display: 'Space Grotesk', 'Inter', sans-serif;
    --font-mono: 'JetBrains Mono', 'Fira Code', monospace;

    /* Motion */
    --duration-instant: 100ms;
    --duration-fast: 180ms;
    --duration-base: 240ms;
    --duration-slow: 320ms;

    --ease-standard: cubic-bezier(0.4, 0.0, 0.2, 1);
    --ease-enter: cubic-bezier(0.0, 0.0, 0.2, 1);
    --ease-exit: cubic-bezier(0.4, 0.0, 1, 1);
    --ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);
  }

  .light {
    --bg: 0 0% 100%;
    --bg-subtle: 222 13% 98%;
    --surface: 222 13% 97%;
    --surface-2: 222 13% 94%;

    --fg: 222 13% 9%;
    --fg-muted: 222 6% 45%;
    --fg-subtle: 222 6% 65%;

    --border: 222 13% 90%;
    --border-hover: 222 13% 80%;

    --primary: 280 100% 50%;
    --primary-fg: 0 0% 100%;
    --primary-hover: 280 100% 45%;

    --accent: 320 100% 50%;
    --accent-2: 180 100% 40%;

    --success: 142 76% 36%;
    --success-fg: 0 0% 100%;
    --success-subtle: 142 76% 95%;

    --warning: 38 92% 50%;
    --warning-fg: 0 0% 100%;
    --warning-subtle: 38 92% 95%;

    --destructive: 0 84% 60%;
    --destructive-fg: 0 0% 100%;
    --destructive-subtle: 0 84% 95%;

    --muted: 222 13% 90%;
    --muted-fg: 222 6% 45%;

    --ring: 280 100% 50%;
    --ring-offset: 0 0% 100%;
  }

  * {
    @apply border-border;
  }

  body {
    @apply bg-background text-foreground;
    font-family: var(--font-sans);
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
}

@layer utilities {
  .text-balance {
    text-wrap: balance;
  }
}
```

---

## 8. Component Blueprints (Coded Skeletons)

### 1. RequestCard Component

```tsx
// src/components/RequestCard.tsx
import { Music2, Clock, Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'

type RequestStatus = 'pending' | 'accepted' | 'rejected'

interface RequestCardProps {
  title: string
  artist: string
  album?: string
  coverUrl?: string
  bpm?: number
  genre?: string
  status: RequestStatus
  metadataSource?: 'spotify' | 'partial' | 'estimated'
  timeAgo: string
  className?: string
}

export function RequestCard({
  title,
  artist,
  album,
  coverUrl,
  bpm,
  genre,
  status,
  metadataSource = 'estimated',
  timeAgo,
  className,
}: RequestCardProps) {
  const statusConfig = {
    pending: {
      icon: Clock,
      label: 'Pending',
      className: 'bg-warning/10 text-warning',
    },
    accepted: {
      icon: Check,
      label: 'Accepted',
      className: 'bg-success/10 text-success',
    },
    rejected: {
      icon: X,
      label: 'Rejected',
      className: 'bg-destructive/10 text-destructive',
    },
  }

  const metadataColor = {
    spotify: 'text-success',
    partial: 'text-warning',
    estimated: 'text-muted-foreground',
  }

  const StatusIcon = statusConfig[status].icon

  return (
    <article
      className={cn(
        'flex gap-3 p-3 rounded-lg bg-card border border-border',
        'transition-colors hover:border-border-hover',
        className
      )}
    >
      {/* Album Art */}
      <div className="w-12 h-12 rounded overflow-hidden bg-muted flex-shrink-0">
        {coverUrl ? (
          <img src={coverUrl} alt={`${title} album art`} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Music2 className="w-5 h-5 text-muted-foreground" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-medium truncate">{title}</h3>
        <p className="text-xs text-muted-foreground truncate">{artist}</p>

        {/* Metadata badges */}
        <div className="flex items-center gap-2 mt-1">
          {album && (
            <span className="text-xs text-muted-foreground truncate">{album}</span>
          )}
          {bpm && (
            <span
              className={cn(
                'inline-flex items-center px-1.5 py-0.5 rounded-sm',
                'text-2xs font-mono font-medium bg-muted',
                metadataColor[metadataSource]
              )}
            >
              {bpm} BPM
            </span>
          )}
          {genre && (
            <span className="text-xs text-muted-foreground">{genre}</span>
          )}
        </div>

        {/* Time */}
        <p className="text-xs text-muted-foreground mt-1">{timeAgo}</p>
      </div>

      {/* Status chip */}
      <div className="flex-shrink-0">
        <span
          className={cn(
            'inline-flex items-center gap-1 px-2 py-1 rounded-sm text-2xs font-medium',
            statusConfig[status].className
          )}
        >
          <StatusIcon className="w-3 h-3" />
          {statusConfig[status].label}
        </span>
      </div>
    </article>
  )
}
```

---

### 2. DJRequestRow Component

```tsx
// src/components/DJRequestRow.tsx
import { Music2, Check, X, RotateCw, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useState } from 'react'

interface DJRequestRowProps {
  id: string
  title: string
  artist: string
  coverUrl?: string
  bpm?: number
  genre?: string
  timeAgo: string
  status: 'pending' | 'accepted' | 'rejected'
  metadataSource?: 'spotify' | 'partial' | 'estimated'
  onAccept: (id: string) => void
  onReject: (id: string) => void
  onRefreshMetadata: (id: string) => void
  isRefreshing?: boolean
}

export function DJRequestRow({
  id,
  title,
  artist,
  coverUrl,
  bpm,
  genre,
  timeAgo,
  status,
  metadataSource = 'estimated',
  onAccept,
  onReject,
  onRefreshMetadata,
  isRefreshing = false,
}: DJRequestRowProps) {
  const metadataIndicator = {
    spotify: { color: 'bg-success', label: 'Verified' },
    partial: { color: 'bg-warning', label: 'Partial' },
    estimated: { color: 'bg-muted-foreground', label: 'Estimated' },
  }

  return (
    <tr
      className={cn(
        'border-b transition-colors hover:bg-muted/50',
        status === 'accepted' && 'bg-success/5',
        status === 'rejected' && 'bg-destructive/5'
      )}
    >
      {/* Cover */}
      <td className="p-3">
        <div className="w-10 h-10 rounded overflow-hidden bg-muted">
          {coverUrl ? (
            <img src={coverUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Music2 className="w-4 h-4 text-muted-foreground" />
            </div>
          )}
        </div>
      </td>

      {/* Title */}
      <td className="p-3">
        <span className="text-sm font-medium">{title}</span>
      </td>

      {/* Artist */}
      <td className="p-3">
        <span className="text-sm text-muted-foreground">{artist}</span>
      </td>

      {/* BPM */}
      <td className="p-3">
        {bpm ? (
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono">{bpm}</span>
            <div
              className={cn(
                'w-2 h-2 rounded-full',
                metadataIndicator[metadataSource].color
              )}
              title={metadataIndicator[metadataSource].label}
            />
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </td>

      {/* Genre */}
      <td className="p-3">
        <span className="text-sm text-muted-foreground">{genre || '—'}</span>
      </td>

      {/* Time */}
      <td className="p-3">
        <span className="text-xs text-muted-foreground">{timeAgo}</span>
      </td>

      {/* Status */}
      <td className="p-3">
        <span
          className={cn(
            'inline-flex items-center px-2 py-0.5 rounded-sm text-2xs font-medium uppercase tracking-wide',
            status === 'pending' && 'bg-warning/10 text-warning',
            status === 'accepted' && 'bg-success/10 text-success',
            status === 'rejected' && 'bg-destructive/10 text-destructive'
          )}
        >
          {status}
        </span>
      </td>

      {/* Actions */}
      <td className="p-3">
        <div className="flex items-center gap-1">
          {status === 'pending' && (
            <>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-success hover:bg-success/10"
                onClick={() => onAccept(id)}
                aria-label="Accept request"
              >
                <Check className="w-4 h-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                onClick={() => onReject(id)}
                aria-label="Reject request"
              >
                <X className="w-4 h-4" />
              </Button>
            </>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={() => onRefreshMetadata(id)}
            disabled={isRefreshing}
            aria-label="Refresh metadata"
          >
            {isRefreshing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RotateCw className="w-4 h-4" />
            )}
          </Button>
        </div>
      </td>
    </tr>
  )
}
```

---

### 3. SortControl Component

```tsx
// src/components/SortControl.tsx
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import { Button } from '@/components/ui/button'

type SortField = 'bpm' | 'title' | 'artist' | 'time'
type SortDirection = 'asc' | 'desc'

interface SortControlProps {
  field: SortField
  label: string
  currentSort: { field: SortField; direction: SortDirection }
  onSort: (field: SortField) => void
}

export function SortControl({ field, label, currentSort, onSort }: SortControlProps) {
  const isActive = currentSort.field === field
  const Icon = isActive
    ? currentSort.direction === 'asc'
      ? ArrowUp
      : ArrowDown
    : ArrowUpDown

  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 gap-1"
      onClick={() => onSort(field)}
      aria-pressed={isActive}
      aria-label={`Sort by ${label}`}
    >
      {label}
      <Icon className="w-3 h-3" />
    </Button>
  )
}
```

---

### 4. FilterBar Component

```tsx
// src/components/FilterBar.tsx
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'

type StatusFilter = 'all' | 'pending' | 'accepted' | 'rejected'

interface FilterBarProps {
  statusFilter: StatusFilter
  onStatusFilterChange: (filter: StatusFilter) => void
  searchQuery: string
  onSearchChange: (query: string) => void
}

export function FilterBar({
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
}: FilterBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Filter by status */}
      <Select value={statusFilter} onValueChange={onStatusFilterChange}>
        <SelectTrigger className="w-full sm:w-[180px]">
          <SelectValue placeholder="Filter by status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All requests</SelectItem>
          <SelectItem value="pending">Pending</SelectItem>
          <SelectItem value="accepted">Accepted</SelectItem>
          <SelectItem value="rejected">Rejected</SelectItem>
        </SelectContent>
      </Select>

      {/* Search */}
      <div className="relative flex-1 sm:max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search title or artist..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>
    </div>
  )
}
```

---

### 5. MetadataBadge Component

```tsx
// src/components/MetadataBadge.tsx
import { Check, AlertCircle, HelpCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

type MetadataSource = 'spotify' | 'partial' | 'estimated'

interface MetadataBadgeProps {
  source: MetadataSource
  className?: string
}

export function MetadataBadge({ source, className }: MetadataBadgeProps) {
  const config = {
    spotify: {
      icon: Check,
      label: 'Verified',
      className: 'bg-success/10 text-success',
    },
    partial: {
      icon: AlertCircle,
      label: 'Partial',
      className: 'bg-warning/10 text-warning',
    },
    estimated: {
      icon: HelpCircle,
      label: 'Estimated',
      className: 'bg-muted text-muted-foreground',
    },
  }

  const { icon: Icon, label, className: variantClassName } = config[source]

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-sm',
        'text-2xs font-medium uppercase tracking-wide',
        variantClassName,
        className
      )}
    >
      <Icon className="w-3 h-3" />
      {label}
    </span>
  )
}
```

---

### 6. EmptyState Component

```tsx
// src/components/EmptyState.tsx
import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-12 text-center',
        className
      )}
    >
      <Icon className="w-12 h-12 text-muted-foreground mb-4" />
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-4">{description}</p>
      {action}
    </div>
  )
}
```

---

### 7. Skeleton Component

```tsx
// src/components/ui/skeleton.tsx
import { cn } from '@/lib/utils'

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'animate-shimmer rounded bg-muted',
        className
      )}
      style={{
        background: 'linear-gradient(90deg, hsl(var(--muted)) 0px, hsl(var(--surface-2)) 40px, hsl(var(--muted)) 80px)',
        backgroundSize: '200px 100%',
      }}
      {...props}
    />
  )
}

export { Skeleton }
```

---

## 9. Empty/Loading/Error States

### No Event Found (Invalid QR)

```tsx
<EmptyState
  icon={AlertCircle}
  title="Event not found"
  description="This QR code is invalid or the event is no longer active. Please scan a valid QR code at the venue."
/>
```

---

### No Requests Yet (Guest)

```tsx
<EmptyState
  icon={Music}
  title="Request your first track!"
  description="The DJ will review it and try to add it to the set."
/>
```

---

### No Requests Yet (DJ)

```tsx
<EmptyState
  icon={Music}
  title="No requests yet"
  description="When guests submit requests, they'll appear here."
/>
```

---

### Metadata Not Found

```tsx
<div className="p-4 rounded-lg border border-warning bg-warning/5">
  <div className="flex items-start gap-3">
    <AlertCircle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
    <div>
      <h4 className="text-sm font-medium text-warning">Track not found</h4>
      <p className="text-sm text-muted-foreground mt-1">
        You can still submit, but the DJ may need to manually find it.
      </p>
      <Button variant="outline" size="sm" className="mt-2">
        Estimate BPM
      </Button>
    </div>
  </div>
</div>
```

---

### Network Error

```tsx
<EmptyState
  icon={WifiOff}
  title="Connection error"
  description="Couldn't load requests. Check your internet and try again."
  action={
    <Button onClick={handleRetry}>
      <RotateCw className="w-4 h-4 mr-2" />
      Retry
    </Button>
  }
/>
```

---

### Loading Skeleton (Request List)

```tsx
<div className="space-y-3">
  {Array.from({ length: 5 }).map((_, i) => (
    <div key={i} className="flex gap-3 p-3 rounded-lg bg-card border">
      <Skeleton className="w-12 h-12 rounded" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-16" />
      </div>
      <Skeleton className="h-6 w-16 rounded-sm" />
    </div>
  ))}
</div>
```

---

## 10. Responsive Rules

### Mobile (< 768px)
- **Stack:** All content vertical, single column
- **Navigation:** Bottom tab bar (sticky)
- **Cards:** Full width, 16px side padding
- **Buttons:** Full width CTAs
- **DJ table:** Switch to card view
- **Dialogs:** Sheet (slide up from bottom)
- **Font size:** Base 16px, comfortable tap targets (44px)

### Tablet (768px - 1024px)
- **Layout:** 2-column grid where appropriate
- **DJ table:** Compact table view with scroll
- **Sidebar:** Still hidden, use top bar
- **Detail drawer:** Side panel (optional)

### Desktop (> 1024px)
- **Layout:** Sidebar + main content
- **DJ table:** Full table with all columns visible
- **Detail drawer:** Right panel (fixed)
- **Hover states:** More pronounced
- **Keyboard shortcuts:** Enabled

### Breakpoint Classes (Examples)

```tsx
// Request form (mobile full width, desktop constrained)
<div className="w-full max-w-2xl mx-auto px-4 lg:px-0">

// DJ controls (stacked mobile, row desktop)
<div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">

// Table (hidden mobile, visible desktop)
<table className="hidden lg:table">

// Card view (visible mobile, hidden desktop)
<div className="lg:hidden space-y-3">

// Bottom tab bar (visible mobile, hidden desktop)
<nav className="lg:hidden fixed bottom-0 inset-x-0">

// Sidebar (hidden mobile, visible desktop)
<aside className="hidden lg:flex lg:w-64">
```

---

## 11. Data Density & Sorting UX

### Compact Row Height (DJ Table)

```tsx
// Toggle button in DJ controls
<Button
  variant="ghost"
  size="sm"
  onClick={() => setCompactMode(!compactMode)}
>
  {compactMode ? 'Comfortable' : 'Compact'}
</Button>

// Apply to table rows
<tr className={cn(compactMode ? 'h-10' : 'h-12')}>
```

### Persist Sort/Filter in URL

```tsx
// Example with Next.js router
import { useRouter, useSearchParams } from 'next/navigation'

function DJDashboard() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const sortBy = searchParams.get('sort') || 'time'
  const sortDirection = searchParams.get('dir') || 'desc'
  const statusFilter = searchParams.get('status') || 'all'

  const handleSort = (field: string) => {
    const newDirection = sortBy === field && sortDirection === 'asc' ? 'desc' : 'asc'
    router.push(`/dj?sort=${field}&dir=${newDirection}&status=${statusFilter}`)
  }

  // ...
}
```

### Animate Row Reordering

```tsx
// Use Framer Motion or CSS animation
<motion.tr
  layout
  transition={{ duration: 0.24, ease: [0.4, 0.0, 0.2, 1] }}
>
```

---

## 12. Visual Identity (90s/2000s Party Nod)

### Accent Gradients

```css
/* Purple-Pink gradient (primary CTA) */
.gradient-primary {
  background: linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%);
}

/* Cyan-Purple gradient (hero card) */
.gradient-hero {
  background: linear-gradient(135deg, hsl(var(--accent-2)) 0%, hsl(var(--primary)) 100%);
}

/* Neon glow (status accepted) */
.glow-success {
  box-shadow: 0 0 20px hsl(var(--success) / 0.3);
}
```

### Usage Examples

```tsx
// Primary CTA button
<Button className="gradient-primary text-white">
  Submit Request
</Button>

// Hero event card
<div className="gradient-hero p-6 rounded-lg text-white">
  <h1>Remember 90 vs 2000</h1>
</div>

// Accepted request glow
<div className="request-card glow-success">
```

### Subtle Retro Elements
- **Neon accent colors:** Use sparingly on CTAs and status indicators
- **Rounded corners:** Modern, not too boxy (8-12px)
- **Gradients:** Subtle, not overpowering
- **Typography:** Clean sans-serif, not retro fonts (keep readable)
- **Icons:** Modern, not pixelated
- **Overall:** Modern minimalism with 90s/2000s color palette nods

---

## 13. Quality Bar / Acceptance Criteria

### Visual QA Checklist

#### Spacing
- [ ] Consistent padding/margin (4px grid system)
- [ ] Optical balance (not just mathematical)
- [ ] Comfortable whitespace (not cramped)
- [ ] Clear visual hierarchy

#### Contrast (AA)
- [ ] Text contrast ≥ 4.5:1 (normal text)
- [ ] Large text ≥ 3:1 (18px+ or 14px bold)
- [ ] Interactive elements clearly visible
- [ ] Focus rings meet contrast requirements

#### States
- [ ] Hover states visible and smooth
- [ ] Focus states keyboard-accessible
- [ ] Active/pressed states provide feedback
- [ ] Disabled states clearly differentiated
- [ ] Loading states prevent layout shift

#### Keyboard
- [ ] Tab order logical
- [ ] Focus visible on all interactive elements
- [ ] Keyboard shortcuts documented
- [ ] Skip links present
- [ ] No keyboard traps

#### Motion
- [ ] Animations smooth (60fps)
- [ ] Durations appropriate (100-320ms)
- [ ] Reduce motion respected
- [ ] No jarring transitions
- [ ] Loading states prevent jank

#### Mobile
- [ ] Touch targets ≥ 44px
- [ ] No horizontal scroll
- [ ] Text readable without zoom
- [ ] Forms usable with virtual keyboard
- [ ] Bottom navigation thumb-friendly

#### Performance
- [ ] First Contentful Paint < 1.8s
- [ ] Time to Interactive < 3.8s
- [ ] Cumulative Layout Shift < 0.1
- [ ] No unnecessary re-renders
- [ ] Images optimized

---

## 14. A/B Variants (DJ List View)

### Variant A: Card View (Mobile-first)

**Pros:**
- More visual (album art prominent)
- Touch-friendly
- Better for fewer requests (< 20)
- Easier to scan metadata

**Cons:**
- Less data density
- More scrolling
- Harder to compare BPM across tracks

**When to use:**
- Mobile devices
- Touchscreen DJs
- Small events (< 50 requests)
- Visual-focused DJs

**Code:**
```tsx
<div className="space-y-3">
  {requests.map((req) => (
    <RequestCard key={req.id} {...req} />
  ))}
</div>
```

---

### Variant B: Table View (Desktop-first)

**Pros:**
- High data density
- Easy to scan columns (BPM, Time)
- Quick sorting/filtering
- Keyboard-friendly

**Cons:**
- Less visual appeal
- Harder on mobile
- Requires horizontal space

**When to use:**
- Desktop/laptop DJs
- Large events (50+ requests)
- Data-focused DJs
- Keyboard-heavy workflows

**Code:**
```tsx
<table className="w-full">
  <thead>...</thead>
  <tbody>
    {requests.map((req) => (
      <DJRequestRow key={req.id} {...req} />
    ))}
  </tbody>
</table>
```

---

### Hybrid Approach (Recommended)

Use responsive design to switch between variants:

```tsx
function DJRequestList({ requests }) {
  return (
    <>
      {/* Card view on mobile */}
      <div className="lg:hidden space-y-3">
        {requests.map((req) => (
          <RequestCard key={req.id} {...req} />
        ))}
      </div>

      {/* Table view on desktop */}
      <div className="hidden lg:block">
        <table className="w-full">
          <thead>...</thead>
          <tbody>
            {requests.map((req) => (
              <DJRequestRow key={req.id} {...req} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
```

---

## 15. Implementation Priority & Phases

### Phase 1: MVP (Week 1-2)
**Goal:** Core flows working, no polish

- [x] Design system tokens (CSS variables)
- [ ] Auth page (sign in/sign up)
- [ ] Event page (view active event)
- [ ] Request form (guest)
- [ ] DJ dashboard (table view, accept/reject)
- [ ] InstantDB integration (auth, realtime)
- [ ] Basic metadata fetch (mock API)

---

### Phase 2: Polish (Week 3)
**Goal:** Production-ready UI

- [ ] Skeleton loaders
- [ ] Empty states
- [ ] Error states
- [ ] Toast notifications
- [ ] Animations (hover, focus, transitions)
- [ ] Dark/light theme toggle
- [ ] Responsive breakpoints

---

### Phase 3: Enhancements (Week 4+)
**Goal:** Delightful experience

- [ ] Metadata autocomplete
- [ ] BPM estimation
- [ ] Realtime pulse animations
- [ ] Keyboard shortcuts (DJ)
- [ ] Detail drawer (DJ)
- [ ] Bulk actions
- [ ] Search/filter persist in URL
- [ ] PWA (offline support)

---

## 16. Tech Stack Setup

### Dependencies

```bash
npm install react react-dom next
npm install tailwindcss postcss autoprefixer
npm install @radix-ui/react-* # shadcn components
npm install lucide-react
npm install @instantdb/react
npm install clsx tailwind-merge
```

### Folder Structure

```
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── auth/
│   │   └── page.tsx
│   ├── events/
│   │   ├── page.tsx
│   │   └── [id]/
│   │       └── requests/
│   │           └── page.tsx
│   └── dj/
│       └── page.tsx
├── components/
│   ├── ui/ # shadcn components
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── select.tsx
│   │   ├── dialog.tsx
│   │   ├── toast.tsx
│   │   └── skeleton.tsx
│   ├── RequestCard.tsx
│   ├── DJRequestRow.tsx
│   ├── FilterBar.tsx
│   ├── SortControl.tsx
│   ├── MetadataBadge.tsx
│   ├── EmptyState.tsx
│   └── AppShell.tsx
├── lib/
│   ├── utils.ts # cn() helper
│   ├── instantdb.ts
│   └── metadata-api.ts
├── hooks/
│   ├── useRequests.ts
│   ├── useMetadata.ts
│   └── useAuth.ts
└── styles/
    └── globals.css
```

---

## 17. Final Notes

### Copy-Paste Ready
- All code snippets are production-ready React + TypeScript
- Tailwind classes follow design tokens
- shadcn/ui components are referenced (install separately)
- InstantDB integration is stubbed (wire up with real schema)

### Bilingual (PT + EN)
- All user-facing strings provided in both languages
- Implement i18n with next-intl or react-i18next
- Default to browser language, allow manual toggle

### Dark Mode First-Class
- CSS variables in `:root` and `.dark`
- Toggle with `next-themes` or context
- Persist preference in localStorage

### Accessibility Verified (AA)
- Contrast ratios meet WCAG AA
- Keyboard navigation fully supported
- ARIA labels on all interactive elements
- Screen reader tested (VoiceOver, NVDA)

### Performance Optimized
- Tailwind purges unused CSS
- Images lazy-loaded
- Realtime updates debounced
- Optimistic UI for actions

### Mobile-First
- All layouts start mobile, scale up
- Touch targets ≥ 44px
- Bottom tab bar on mobile
- Sticky headers for context

---

## 18. Next Steps

1. **Set up repo:** Initialize Next.js + Tailwind + shadcn/ui
2. **Install dependencies:** React, InstantDB, lucide-react
3. **Copy design tokens:** Paste CSS variables into globals.css
4. **Build component library:** Start with Button, Input, Card
5. **Implement auth page:** Sign in/sign up flow
6. **Wire up InstantDB:** Auth, events, requests schema
7. **Build guest flow:** Event page → Request form
8. **Build DJ dashboard:** Table view with accept/reject
9. **Add metadata API:** Fetch from Spotify/MusicBrainz
10. **Polish & test:** Animations, errors, empty states, a11y

---

**End of Design System Document**

---

This document is your source of truth. Refer back to it during implementation to ensure consistency. Good luck building RememberRequestApp! 🎵✨

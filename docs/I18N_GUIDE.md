# 🌍 Internationalization (i18n) Guide

## Supported Languages

- 🇬🇧 **English** (`en`) - Default
- 🇵🇹 **Português** (`pt`)
- 🇪🇸 **Español** (`es`)

---

## How It Works

### 1. **Language Context**
- Managed by `LanguageContext` provider in `src/contexts/LanguageContext.tsx`
- Automatically detects browser language on first visit
- Stores user preference in `localStorage`
- Auto-redirects: `pt-*` → Portuguese, `es-*` → Spanish, others → English

### 2. **Translation System**
All translations are in `src/lib/i18n.ts`:

```typescript
import { t } from '@/lib/i18n'
import { useLanguage } from '@/contexts/LanguageContext'

const { language } = useLanguage()
const text = t('section', 'key', language)
```

### 3. **Language Switcher Component**
```typescript
import { LanguageSwitcher } from '@/components/LanguageSwitcher'

// In your component:
<LanguageSwitcher />
```

Shows a dropdown with flags:
- 🇬🇧 English
- 🇵🇹 Português
- 🇪🇸 Español

---

## Usage Examples

### Basic Usage
```typescript
import { useLanguage } from '@/contexts/LanguageContext'
import { t } from '@/lib/i18n'

function MyComponent() {
  const { language } = useLanguage()
  
  return (
    <div>
      <h1>{t('common', 'save', language)}</h1>
      <p>{t('auth', 'email', language)}</p>
    </div>
  )
}
```

### Translation Sections

#### Common
```typescript
t('common', 'save', language)      // Save / Guardar / Guardar
t('common', 'cancel', language)    // Cancel / Cancelar / Cancelar
t('common', 'logout', language)    // Logout / Sair / Cerrar sesión
```

#### Auth
```typescript
t('auth', 'title', language)       // Music Request App
t('auth', 'email', language)       // Email
t('auth', 'sendMagicCode', language)  // Send Magic Code
```

#### Settings
```typescript
t('settings', 'title', language)   // Settings / Definições / Configuración
t('settings', 'language', language) // Language / Idioma / Idioma
```

#### Requests
```typescript
t('requests', 'songTitle', language)  // Song Title / Título da Música
t('requests', 'pending', language)    // Pending / Pendente / Pendiente
```

---

## Adding New Translations

### Step 1: Add to `i18n.ts`
```typescript
export const translations = {
  mySection: {
    myKey: {
      en: 'Hello',
      pt: 'Olá',
      es: 'Hola',
    },
  },
}
```

### Step 2: Use in Components
```typescript
const text = t('mySection', 'myKey', language)
```

---

## Where Language Switcher is Located

### ✅ Currently Implemented:
1. **RequestsPage** - Header (next to Settings and Logout)
2. **SettingsPage** - In Language section

### 🎯 Recommended Locations:
- **AuthPage** - Top right corner
- **OnboardingPage** - Top right corner
- **DJEventsPage** - Header (next to Create Event)
- **AdminDashboardPage** - Header (next to Logout)
- **All other pages** - Header area

---

## Best Practices

### ✅ DO:
- Always use `t()` function for user-facing text
- Provide translations for all 3 languages
- Use descriptive keys (`songTitle` not `title1`)
- Group related translations in sections
- Test all languages before deploying

### ❌ DON'T:
- Hardcode strings in components
- Mix languages in the same view
- Forget to add Language Switcher to new pages
- Use technical keys (`btn1`, `lbl2`)

---

## Auto-Detection

The system automatically detects the user's browser language:

```typescript
navigator.language = 'pt-PT' → Portuguese
navigator.language = 'pt-BR' → Portuguese
navigator.language = 'es-ES' → Spanish
navigator.language = 'es-MX' → Spanish
navigator.language = 'en-US' → English (default)
navigator.language = 'fr-FR' → English (fallback)
```

---

## Persistence

Language preference is saved in `localStorage`:
```typescript
localStorage.getItem('app_language') // 'en' | 'pt' | 'es'
```

Persists across sessions and page reloads.

---

## Quick Reference

### Import Everything You Need:
```typescript
import { useLanguage } from '@/contexts/LanguageContext'
import { t } from '@/lib/i18n'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
```

### Use in Component:
```typescript
const { language, setLanguage } = useLanguage()

// Get translation
const text = t('section', 'key', language)

// Change language programmatically
setLanguage('pt')

// Show language switcher
<LanguageSwitcher />
```

---

## Translation Coverage

Current coverage:
- ✅ Common phrases (save, cancel, logout, etc.)
- ✅ Auth page (login, verification)
- ✅ Onboarding page
- ✅ Settings page
- ✅ Requests page (partial)
- ✅ DJ Dashboard (partial)
- ✅ Admin Dashboard (partial)
- ✅ Create Event (partial)

To complete:
- 🔄 Full DJ Dashboard
- 🔄 Full Admin Dashboard
- 🔄 Event Analytics
- 🔄 Success/Error messages
- 🔄 Modal confirmations

---

## Testing

To test all languages:
1. Open app in browser
2. Click Language Switcher (🌐 🇬🇧)
3. Select each language
4. Navigate through all pages
5. Verify translations appear correctly

---

**Built with ❤️ for global music lovers!** 🌍🎵


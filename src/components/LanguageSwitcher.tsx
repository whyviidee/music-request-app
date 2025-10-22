import { useState } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { LANGUAGES, type Language } from '@/lib/i18n'
import { Globe } from 'lucide-react'

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage()
  const [showDropdown, setShowDropdown] = useState(false)

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="p-2 hover:bg-white/40 rounded-lg transition-colors flex items-center gap-2"
        title="Change Language"
      >
        <Globe className="w-5 h-5 text-gray-700" />
        <span className="text-2xl">{LANGUAGES[language].flag}</span>
      </button>

      {showDropdown && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-[999]"
            onClick={() => setShowDropdown(false)}
          />

          {/* Dropdown Menu */}
          <div className="absolute right-0 mt-2 w-48 rounded-xl bg-white border border-gray-200 shadow-2xl z-[1000] overflow-hidden">
            {Object.entries(LANGUAGES).map(([code, { name, flag }]) => (
              <button
                key={code}
                onClick={() => {
                  setLanguage(code as Language)
                  setShowDropdown(false)
                }}
                className={`w-full px-4 py-3 text-left text-sm font-medium transition-colors flex items-center gap-3 ${
                  language === code
                    ? 'bg-purple-50 text-purple-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className="text-2xl">{flag}</span>
                <span>{name}</span>
                {language === code && (
                  <span className="ml-auto text-purple-600">✓</span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}


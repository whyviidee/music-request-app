import { useState, useEffect, useRef } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { LANGUAGES, type Language } from '@/lib/i18n'
import { Globe } from 'lucide-react'

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage()
  const [showDropdown, setShowDropdown] = useState(false)
  const [dropdownPosition, setDropdownPosition] = useState<'bottom' | 'top'>('bottom')
  const containerRef = useRef<HTMLDivElement>(null)

  // Calculate dropdown position
  useEffect(() => {
    if (showDropdown && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const spaceAbove = rect.top
      
      // If there's not enough space below, show above
      if (spaceBelow < 200 && spaceAbove > 200) {
        setDropdownPosition('top')
      } else {
        setDropdownPosition('bottom')
      }
    }
  }, [showDropdown])

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="p-2 hover:bg-white/40 rounded-lg transition-colors flex items-center gap-2"
        title="Change Language"
      >
        <Globe className="w-5 h-5 theme-text-medium-contrast" />
        <span className="text-2xl">{LANGUAGES[language].flag}</span>
      </button>

      {showDropdown && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-[99999]"
            onClick={() => setShowDropdown(false)}
          />

          {/* Dropdown Menu */}
          <div className={`absolute right-0 w-48 rounded-xl bg-white border border-gray-200 shadow-2xl z-[100000] overflow-hidden ${
            dropdownPosition === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}>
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


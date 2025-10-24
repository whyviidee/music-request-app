/**
 * Keyboard Shortcuts Service
 * Handles keyboard shortcuts for DJ song confirmation
 */

import { useEffect, useCallback } from 'react'

export interface KeyboardShortcut {
  key: string
  ctrlKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
  action: () => void
  description: string
  category: 'confirmation' | 'navigation' | 'utility'
}

export interface ShortcutConfig {
  enabled: boolean
  shortcuts: KeyboardShortcut[]
}

/**
 * Default keyboard shortcuts for song confirmation
 */
export const DEFAULT_SHORTCUTS: Omit<KeyboardShortcut, 'action'>[] = [
  {
    key: 'y',
    description: 'Accept current song match',
    category: 'confirmation'
  },
  {
    key: 'n',
    description: 'Reject current song match',
    category: 'confirmation'
  },
  {
    key: 'a',
    description: 'Ask user to confirm',
    category: 'confirmation'
  },
  {
    key: 'p',
    description: 'Preview song',
    category: 'confirmation'
  },
  {
    key: 's',
    description: 'Skip current song',
    category: 'confirmation'
  },
  {
    key: 'Enter',
    description: 'Accept current song match',
    category: 'confirmation'
  },
  {
    key: 'Escape',
    description: 'Skip current song',
    category: 'confirmation'
  },
  {
    key: 'ArrowUp',
    description: 'Previous song',
    category: 'navigation'
  },
  {
    key: 'ArrowDown',
    description: 'Next song',
    category: 'navigation'
  },
  {
    key: 'ArrowLeft',
    description: 'Previous song',
    category: 'navigation'
  },
  {
    key: 'ArrowRight',
    description: 'Next song',
    category: 'navigation'
  },
  {
    key: 'b',
    ctrlKey: true,
    description: 'Toggle batch mode',
    category: 'utility'
  },
  {
    key: 'h',
    ctrlKey: true,
    description: 'Show shortcuts help',
    category: 'utility'
  }
]

/**
 * Hook for managing keyboard shortcuts
 */
export function useKeyboardShortcuts(
  shortcuts: KeyboardShortcut[],
  enabled: boolean = true
) {
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!enabled) return

    // Don't trigger shortcuts when typing in inputs
    if (event.target instanceof HTMLInputElement || 
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement) {
      return
    }

    const pressedShortcut = shortcuts.find(shortcut => {
      return shortcut.key.toLowerCase() === event.key.toLowerCase() &&
             !!shortcut.ctrlKey === event.ctrlKey &&
             !!shortcut.altKey === event.altKey &&
             !!shortcut.shiftKey === event.shiftKey
    })

    if (pressedShortcut) {
      event.preventDefault()
      event.stopPropagation()
      pressedShortcut.action()
    }
  }, [shortcuts, enabled])

  useEffect(() => {
    if (enabled) {
      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
    }
  }, [handleKeyDown, enabled])
}

/**
 * Create shortcuts for song confirmation actions
 */
export function createConfirmationShortcuts(actions: {
  onAccept: () => void
  onReject: () => void
  onAskUser: () => void
  onPreview: () => void
  onSkip: () => void
  onPrevious?: () => void
  onNext?: () => void
  onToggleBatch?: () => void
  onShowHelp?: () => void
}): KeyboardShortcut[] {
  return [
    {
      key: 'y',
      action: actions.onAccept,
      description: 'Accept current song match',
      category: 'confirmation'
    },
    {
      key: 'n',
      action: actions.onReject,
      description: 'Reject current song match',
      category: 'confirmation'
    },
    {
      key: 'a',
      action: actions.onAskUser,
      description: 'Ask user to confirm',
      category: 'confirmation'
    },
    {
      key: 'p',
      action: actions.onPreview,
      description: 'Preview song',
      category: 'confirmation'
    },
    {
      key: 's',
      action: actions.onSkip,
      description: 'Skip current song',
      category: 'confirmation'
    },
    {
      key: 'Enter',
      action: actions.onAccept,
      description: 'Accept current song match',
      category: 'confirmation'
    },
    {
      key: 'Escape',
      action: actions.onSkip,
      description: 'Skip current song',
      category: 'confirmation'
    },
    ...(actions.onPrevious ? [{
      key: 'ArrowUp',
      action: actions.onPrevious,
      description: 'Previous song',
      category: 'navigation' as const
    }] : []),
    ...(actions.onNext ? [{
      key: 'ArrowDown',
      action: actions.onNext,
      description: 'Next song',
      category: 'navigation' as const
    }] : []),
    ...(actions.onToggleBatch ? [{
      key: 'b',
      ctrlKey: true,
      action: actions.onToggleBatch,
      description: 'Toggle batch mode',
      category: 'utility' as const
    }] : []),
    ...(actions.onShowHelp ? [{
      key: 'h',
      ctrlKey: true,
      action: actions.onShowHelp,
      description: 'Show shortcuts help',
      category: 'utility' as const
    }] : [])
  ]
}

/**
 * Format keyboard shortcut for display
 */
export function formatShortcut(shortcut: KeyboardShortcut): string {
  const parts: string[] = []
  
  if (shortcut.ctrlKey) parts.push('Ctrl')
  if (shortcut.altKey) parts.push('Alt')
  if (shortcut.shiftKey) parts.push('Shift')
  
  parts.push(shortcut.key)
  
  return parts.join(' + ')
}

/**
 * Get shortcuts by category
 */
export function getShortcutsByCategory(shortcuts: KeyboardShortcut[]): Record<string, KeyboardShortcut[]> {
  return shortcuts.reduce((acc, shortcut) => {
    if (!acc[shortcut.category]) {
      acc[shortcut.category] = []
    }
    acc[shortcut.category].push(shortcut)
    return acc
  }, {} as Record<string, KeyboardShortcut[]>)
}

/**
 * Check if a key combination is already used
 */
export function isShortcutConflict(
  shortcuts: KeyboardShortcut[],
  newShortcut: Omit<KeyboardShortcut, 'action'>
): boolean {
  return shortcuts.some(shortcut => 
    shortcut.key.toLowerCase() === newShortcut.key.toLowerCase() &&
    !!shortcut.ctrlKey === !!newShortcut.ctrlKey &&
    !!shortcut.altKey === !!newShortcut.altKey &&
    !!shortcut.shiftKey === !!newShortcut.shiftKey
  )
}

/**
 * Validate shortcut configuration
 */
export function validateShortcuts(shortcuts: KeyboardShortcut[]): {
  valid: boolean
  conflicts: Array<{ shortcut1: KeyboardShortcut; shortcut2: KeyboardShortcut }>
  warnings: string[]
} {
  const conflicts: Array<{ shortcut1: KeyboardShortcut; shortcut2: KeyboardShortcut }> = []
  const warnings: string[] = []

  // Check for conflicts
  for (let i = 0; i < shortcuts.length; i++) {
    for (let j = i + 1; j < shortcuts.length; j++) {
      const shortcut1 = shortcuts[i]
      const shortcut2 = shortcuts[j]
      
      if (shortcut1.key.toLowerCase() === shortcut2.key.toLowerCase() &&
          !!shortcut1.ctrlKey === !!shortcut2.ctrlKey &&
          !!shortcut1.altKey === !!shortcut2.altKey &&
          !!shortcut1.shiftKey === !!shortcut2.shiftKey) {
        conflicts.push({ shortcut1, shortcut2 })
      }
    }
  }

  // Check for common browser shortcuts
  const browserShortcuts = ['F5', 'F11', 'F12', 'Tab', 'F1']
  shortcuts.forEach(shortcut => {
    if (browserShortcuts.includes(shortcut.key)) {
      warnings.push(`Shortcut "${formatShortcut(shortcut)}" might conflict with browser shortcuts`)
    }
  })

  return {
    valid: conflicts.length === 0,
    conflicts,
    warnings
  }
}

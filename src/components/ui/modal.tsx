import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg'
}

export function Modal({ isOpen, onClose, title, children, size = 'md' }: ModalProps) {
  // Prevent body scroll when modal is open
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ 
                duration: 0.2,
                ease: [0.16, 1, 0.3, 1] // Smooth easing
              }}
              className={`w-full ${sizeClasses[size]} pointer-events-auto`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="backdrop-blur-xl theme-card-enhanced border theme-border rounded-2xl shadow-2xl overflow-hidden">
                {/* Header */}
                {title && (
                  <div className="flex items-center justify-between px-6 py-4 border-b theme-border">
                    <h2 className="text-xl font-bold theme-text-high-contrast">{title}</h2>
                    <button
                      onClick={onClose}
                      className="p-2 hover:bg-white/60 dark:hover:bg-white/20 rounded-lg transition-colors"
                      aria-label="Close"
                    >
                      <X className="w-5 h-5 theme-text-medium-contrast" />
                    </button>
                  </div>
                )}

                {/* Content */}
                <div className="px-6 py-6">
                  {children}
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}


import { Check, X, AlertCircle, Info } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useEffect, useState } from 'react'

type ToastVariant = 'success' | 'error' | 'warning' | 'info'

interface ToastProps {
  variant: ToastVariant
  title: string
  description?: string
  onClose?: () => void
  duration?: number
}

const variantConfig = {
  success: {
    icon: Check,
    className: 'border-success bg-success/10 text-success',
  },
  error: {
    icon: X,
    className: 'border-destructive bg-destructive/10 text-destructive',
  },
  warning: {
    icon: AlertCircle,
    className: 'border-warning bg-warning/10 text-warning',
  },
  info: {
    icon: Info,
    className: 'border-primary bg-primary/10 text-primary',
  },
}

export function Toast({
  variant,
  title,
  description,
  onClose,
  duration = 5000,
}: ToastProps) {
  const [isVisible, setIsVisible] = useState(true)
  const { icon: Icon, className } = variantConfig[variant]

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        setIsVisible(false)
        setTimeout(() => onClose?.(), 200)
      }, duration)

      return () => clearTimeout(timer)
    }
  }, [duration, onClose])

  if (!isVisible) return null

  return (
    <div
      className={cn(
        'fixed bottom-4 right-4 z-50 w-full max-w-sm',
        'animate-slide-in',
        'lg:bottom-4 lg:right-4'
      )}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <div
        className={cn(
          'flex items-start gap-3 p-4 rounded-lg border shadow-lg',
          'bg-card',
          className
        )}
      >
        <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold">{title}</h3>
          {description && (
            <p className="text-sm text-muted-foreground mt-1">{description}</p>
          )}
        </div>
        {onClose && (
          <button
            onClick={() => {
              setIsVisible(false)
              setTimeout(() => onClose(), 200)
            }}
            className="text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )
}

// Simple toast manager (can be enhanced with context/state management later)
export function useToast() {
  const [toasts, setToasts] = useState<Array<ToastProps & { id: string }>>([])

  const showToast = (toast: Omit<ToastProps, 'onClose'>) => {
    const id = Math.random().toString(36).substring(7)
    setToasts((prev) => [...prev, { ...toast, id, onClose: () => removeToast(id) }])
  }

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }

  return { toasts, showToast, removeToast }
}

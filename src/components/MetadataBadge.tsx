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

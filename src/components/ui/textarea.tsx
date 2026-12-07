import type { TextareaHTMLAttributes } from 'react'
import { cn } from '../../lib/utils.ts'

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'ui-field min-h-24 px-3 py-2 text-sm leading-relaxed',
        className,
      )}
      {...props}
    />
  )
}

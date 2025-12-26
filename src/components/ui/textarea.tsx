import * as React from "react"

import { cn } from "@/lib/utils"
import { Label } from "./label"

export interface TextareaProps extends React.ComponentProps<"textarea"> {
  label?: string
  labelClassName?: string
  containerClassName?: string
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, labelClassName, containerClassName, id, ...props }, ref) => {
    const generatedId = React.useId()
    const textareaId = id || (label ? `textarea-${generatedId}` : undefined)

    return (
      <div className={cn("w-full", containerClassName)}>
        {label && (
          <Label
            htmlFor={textareaId}
            className={cn("mb-2.5 block font-medium text-sm text-foreground", labelClassName)}
          >
            {label}
          </Label>
        )}
        <div className="mt-0.5">
          <textarea
            ref={ref}
            id={textareaId}
            data-slot="textarea"
            className={cn(
              // Standard size - consistent across all screen sizes (sm, md, lg, xl)
              // Default: min-h-16 (64px), text-sm (14px), px-3 py-2
              "w-full min-h-16",
              // Base styles
              "border-input placeholder:text-muted-foreground",
              "dark:bg-input/30 flex field-sizing-content rounded-md border bg-transparent",
              // Standard padding and text size
              "px-3 py-2 text-sm",
              "shadow-xs transition-[color,box-shadow] outline-none",
              // Focus styles
              "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
              // Invalid state
              "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
              // Disabled state
              "disabled:cursor-not-allowed disabled:opacity-50",
              // Custom className can override any of the above (e.g., min-h-20, text-base, etc.)
              className
            )}
            {...props}
          />
        </div>
      </div>
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }

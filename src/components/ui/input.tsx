"use client"

import * as React from "react"
import { useState } from "react"
import { Eye, EyeOff, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Label } from "./label"

export interface InputProps extends Omit<React.ComponentProps<"input">, "type"> {
  type?: "text" | "password" | "email" | "number" | "tel" | "url" | "search" | "date" | "time" | "datetime-local" | "month" | "week" | "file" | "hidden" | "checkbox" | "radio" | "submit" | "reset" | "button" | "image" | "color"
  showClearButton?: boolean
  onClear?: () => void
  containerClassName?: string
  label?: string
  labelClassName?: string
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", showClearButton = true, onClear, value, onChange, containerClassName, disabled, readOnly, label, labelClassName, id, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false)
    const generatedId = React.useId()
    const isPassword = type === "password"
    const inputType = isPassword && showPassword ? "text" : type
    const hasValue = value !== undefined && value !== null && String(value).trim() !== ""
    const inputId = id || (label ? `input-${generatedId}` : undefined)

    const handleClear = (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      if (onChange) {
        const event = {
          target: { value: "" },
          currentTarget: { value: "" },
        } as React.ChangeEvent<HTMLInputElement>
        onChange(event)
      }
      if (onClear) {
        onClear()
      }
    }

    const showPasswordToggle = isPassword
    const showClear = showClearButton && hasValue && !disabled && !readOnly && type !== "file" && type !== "hidden"

    return (
      <div className={cn("w-full", containerClassName)}>
        {label && (
          <Label
            htmlFor={inputId}
            className={cn("mb-2.5 block font-medium text-sm text-foreground", labelClassName)}
          >
            {label}
          </Label>
        )}
        <div className="relative w-full mt-0.5">
        <input
          ref={ref}
          id={inputId}
          type={inputType}
          data-slot="input"
          value={value}
          onChange={onChange}
          disabled={disabled}
          readOnly={readOnly}
          className={cn(
            // Standard size - consistent across all screen sizes (sm, md, lg, xl)
            // Default: h-9 (36px), text-sm (14px), px-3 py-1
            "h-9 w-full min-w-0",
            // Base styles
            "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
            "border-input dark:border-white/20 rounded-md border bg-transparent dark:bg-input/30",
            "py-1 px-3 text-sm",
            "shadow-xs transition-[color,box-shadow] outline-none",
            // File input styles
            "file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium",
            // Disabled state
            "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
            // Focus styles
            "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
            // Invalid state
            "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
            // Right padding for buttons
            (showPasswordToggle || showClear) && "pr-10",
            showPasswordToggle && showClear && "pr-20",
            // Custom className can override any of the above (e.g., h-10, h-12, text-base, etc.)
            "appearance-none [&::-webkit-search-cancel-button]:appearance-none",
            "[&::-ms-clear]:hidden [&::-ms-reveal]:hidden [&::-webkit-search-results-button]:hidden [&::-webkit-search-results-decoration]:hidden",
            className
          )}
          {...props}
        />
        {(showPasswordToggle || showClear) && (
          <div className="absolute right-0 top-0 flex h-full items-center gap-1.5 pr-2.5">
            {showPasswordToggle && (
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-muted-foreground hover:text-foreground flex h-7 w-7 items-center justify-center rounded transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            )}
            {showClear && (
              <button
                type="button"
                onClick={handleClear}
                className="text-muted-foreground hover:text-foreground flex h-7 w-7 items-center justify-center rounded transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                aria-label="Clear input"
                tabIndex={-1}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
        </div>
      </div>
    )
  }
)
Input.displayName = "Input"

export { Input }

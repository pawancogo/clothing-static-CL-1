"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { X, ChevronDown, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { Label } from "./label"

export interface MultiSelectOption {
  value: string
  label: string
  disabled?: boolean
  description?: string
  colorHex?: string
}

export interface MultiSelectProps {
  options: MultiSelectOption[]
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  containerClassName?: string
  maxHeight?: string
  showClearButton?: boolean
  searchable?: boolean
  searchPlaceholder?: string
  label?: string
  labelClassName?: string
}

export function MultiSelect({
  options,
  value = [],
  onChange,
  placeholder = "Select options...",
  disabled = false,
  className,
  containerClassName,
  maxHeight = "300px",
  showClearButton = true,
  searchable = false,
  searchPlaceholder = "Search...",
  label,
  labelClassName,
}: MultiSelectProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [dropdownPosition, setDropdownPosition] = React.useState<{ top: number; left: number; width: number } | null>(null)
  const [mounted, setMounted] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const buttonRef = React.useRef<HTMLButtonElement>(null)
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Close dropdown when clicking outside
  React.useEffect(() => {
    if (!isOpen) return;
    
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      // Check if click is outside both the container and the portal dropdown
      if (
        containerRef.current && 
        !containerRef.current.contains(target) &&
        !(target instanceof Element && target.closest('[data-multi-select-dropdown]'))
      ) {
        setIsOpen(false);
        setSearchQuery("");
      }
    };

    // Use a small delay to avoid immediate closure
    const timeoutId = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Calculate dropdown position when it opens
  React.useEffect(() => {
    if (isOpen && buttonRef.current) {
      const updatePosition = () => {
        if (buttonRef.current) {
          const rect = buttonRef.current.getBoundingClientRect();
          setDropdownPosition({
            top: rect.bottom + 4, // Fixed positioning uses viewport coordinates
            left: rect.left,
            width: rect.width
          });
        }
      };
      
      // Initial position
      updatePosition();
      
      // Update on scroll/resize
      window.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);
      
      return () => {
        window.removeEventListener('scroll', updatePosition, true);
        window.removeEventListener('resize', updatePosition);
      };
    }
  }, [isOpen]);

  // Focus search input when dropdown opens
  React.useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 0)
    }
  }, [isOpen, searchable])

  const filteredOptions = React.useMemo(() => {
    if (!searchQuery.trim()) return options
    const query = searchQuery.toLowerCase()
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(query) ||
        option.value.toLowerCase().includes(query)
    )
  }, [options, searchQuery])

  const selectedOptions = React.useMemo(() => {
    return options.filter((option) => value.includes(option.value))
  }, [options, value])

  const toggleOption = (optionValue: string) => {
    if (disabled) return

    const newValue = value.includes(optionValue)
      ? value.filter((v) => v !== optionValue)
      : [...value, optionValue]

    onChange(newValue)
  }

  const removeOption = (optionValue: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (disabled) return
    onChange(value.filter((v) => v !== optionValue))
  }

  const clearAll = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (disabled) return
    onChange([])
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return

    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      setIsOpen(!isOpen)
    } else if (e.key === "Escape") {
      setIsOpen(false)
      setSearchQuery("")
    }
  }

  const fieldId = React.useId()
  const buttonId = `multi-select-${fieldId}`

  return (
    <div className={cn("w-full", containerClassName)}>
      {label && (
        <Label
          htmlFor={buttonId}
          className={cn("mb-2.5 block font-medium text-sm text-foreground", labelClassName)}
        >
          {label}
        </Label>
      )}
      <div ref={containerRef} className="relative w-full mt-0.5">
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        className={cn(
          // Responsive size - min height for small screens, auto grow for content
          // Default: min-h-9 (36px min), text-sm (14px), px-3 py-2
          "min-h-9 w-full min-w-0",
          // Allow height to grow on small/medium screens or with many selections, but constrain max height
          "h-auto sm:h-auto md:max-h-24 lg:max-h-28",
          // Base styles
          "border-input dark:border-white/20 data-[placeholder]:text-muted-foreground",
          "dark:bg-input/30 dark:hover:bg-input/50",
          "relative flex items-start sm:items-start md:items-start lg:items-center justify-between rounded-md border bg-transparent",
          // Ensure proper alignment when content wraps
          "gap-1 sm:gap-1 md:gap-1 lg:gap-0",
          // Prevent overflow
          "overflow-hidden",
          "text-sm shadow-xs transition-[color,box-shadow] outline-none",
          // Focus styles
          "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
          // Invalid state
          "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
          // Disabled state
          "disabled:cursor-not-allowed disabled:opacity-50",
          // Padding - responsive for small/medium screens
          "px-2 py-1.5 sm:px-2.5 sm:py-1.5 md:px-3 md:py-2",
          // Text alignment
          "text-left",
          // Open state
          isOpen && "ring-ring/50 ring-[3px] border-ring",
          // Custom className can override any of the above (e.g., h-10, h-12, text-base, etc.)
          className
        )}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-disabled={disabled}
      >
        <div className="flex flex-1 flex-wrap items-center gap-1 sm:gap-1.5 md:gap-1.5 overflow-y-auto overflow-x-hidden max-h-16 sm:max-h-20 md:max-h-[5.5rem] lg:max-h-28 min-h-[1.5rem] w-full">
          {selectedOptions.length === 0 ? (
            <span className="text-muted-foreground py-0.5">{placeholder}</span>
          ) : (
            selectedOptions.map((option) => (
              <span
                key={option.value}
                className="inline-flex items-center gap-0.5 sm:gap-1 md:gap-1 rounded bg-primary/10 px-1.5 sm:px-2 md:px-2 py-0.5 text-xs text-primary"
              >
                {option.colorHex && (
                  <span
                    className="h-3 w-3 rounded-full border border-white shadow-sm"
                    style={{ backgroundColor: option.colorHex }}
                    title={option.colorHex}
                  />
                )}
                <span className="truncate max-w-[120px] sm:max-w-[150px] md:max-w-none">{option.label}</span>
                {!disabled && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => removeOption(option.value, e)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        removeOption(option.value, e as any);
                      }
                    }}
                    className="hover:text-primary/80 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 rounded flex-shrink-0 ml-0.5 cursor-pointer"
                    aria-label={`Remove ${option.label}`}
                  >
                    <X className="h-3 w-3" />
                  </span>
                )}
              </span>
            ))
          )}
        </div>
        <div className="flex items-center gap-1 sm:gap-1.5 pl-1 sm:pl-2 flex-shrink-0 mt-0.5 sm:mt-0">
          {showClearButton && selectedOptions.length > 0 && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={clearAll}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  clearAll(e as any);
                }
              }}
              className="text-muted-foreground hover:text-foreground flex h-5 w-5 items-center justify-center rounded transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 cursor-pointer"
              aria-label="Clear all selections"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 opacity-50 transition-transform",
              isOpen && "rotate-180"
            )}
          />
        </div>
      </button>

      {isOpen && mounted && dropdownPosition && createPortal(
        <div
          data-multi-select-dropdown
          className={cn(
            // Dropdown surface – sits above page content but below header mega menu
            "fixed z-40 rounded-md border border-border dark:border-white/20 bg-popover text-popover-foreground shadow-md",
            "animate-in fade-in-0 zoom-in-95"
          )}
          style={{ 
            maxHeight,
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: `${dropdownPosition.width}px`
          }}
          onClick={(e) => {
            e.stopPropagation();
          }}
              onKeyDown={(e) => {
            // Filter on type without showing search input
            if (searchable && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
              e.preventDefault();
              setSearchQuery((prev) => prev + e.key);
            } else if (searchable && e.key === 'Backspace' && searchQuery.length > 0) {
              e.preventDefault();
              setSearchQuery((prev) => prev.slice(0, -1));
            } else if (searchable && e.key === 'Escape') {
              e.preventDefault();
              setSearchQuery('');
            }
          }}
          tabIndex={searchable ? 0 : -1}
        >
          <div className="overflow-hidden rounded-md">
            {/* Hidden search input for accessibility - visually hidden but functional */}
            {searchable && (
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="sr-only"
                aria-label="Search options"
                tabIndex={-1}
              />
            )}
            <div className="overflow-y-auto p-1" style={{ maxHeight: `calc(${maxHeight} - 0.5rem)` }}>
              {filteredOptions.length === 0 ? (
                <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                  No options found
                </div>
              ) : (
                filteredOptions.map((option) => {
                  const isSelected = value.includes(option.value)
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleOption(option.value);
                      }}
                      disabled={option.disabled || disabled}
                      className={cn(
                        "relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 px-2 text-sm outline-none transition-colors",
                        "hover:bg-accent hover:text-accent-foreground",
                        "focus:bg-accent focus:text-accent-foreground",
                        isSelected && "bg-accent text-accent-foreground",
                        (option.disabled || disabled) && "pointer-events-none opacity-50"
                      )}
                    >
                      <div className="flex items-center gap-2 flex-1">
                        <div
                          className={cn(
                            "flex h-4 w-4 items-center justify-center rounded-sm border border-primary",
                            isSelected && "bg-primary text-primary-foreground"
                          )}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </div>
                        <div className="flex flex-col flex-1 text-left">
                          <span className="flex items-center gap-2">
                            {option.colorHex && (
                              <span
                                className="h-4 w-4 rounded border border-gray-300"
                                style={{ backgroundColor: option.colorHex }}
                                aria-hidden="true"
                              />
                            )}
                            <span>{option.label}</span>
                          </span>
                          {option.description && (
                            <span className="text-[11px] text-muted-foreground">
                              {option.description}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
      </div>
    </div>
  )
}


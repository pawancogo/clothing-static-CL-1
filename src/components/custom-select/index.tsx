"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
}

export interface CustomSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  isLoading?: boolean;
  searchable?: boolean;
  className?: string; // applied to the trigger container (like MultiSelect)
}

export function CustomSelect({
  options,
  value,
  onChange,
  placeholder = "Select...",
  disabled = false,
  isLoading = false,
  searchable = false,
  className,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownPosition, setDropdownPosition] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const [mounted, setMounted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const selectedOption = options.find((opt) => opt.value === value);

  // Filter options based on search query (optional)
  const displayOptions = useMemo(() => {
    if (!searchable || !searchQuery.trim()) {
      return options;
    }
    const query = searchQuery.toLowerCase().trim();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(query) ||
        (opt.value && opt.value.toLowerCase().includes(query))
    );
  }, [options, searchQuery, searchable]);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        !(target instanceof Element && target.closest("[data-custom-select-dropdown]")) // portal
      ) {
        setIsOpen(false);
        setSearchQuery("");
      }
    };

    const timeoutId = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Calculate dropdown position when it opens
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const updatePosition = () => {
        if (buttonRef.current) {
          const rect = buttonRef.current.getBoundingClientRect();
          setDropdownPosition({
            top: rect.bottom + 4,
            left: rect.left,
            width: rect.width,
          });
        }
      };

      updatePosition();
      window.addEventListener("scroll", updatePosition, true);
      window.addEventListener("resize", updatePosition);

      return () => {
        window.removeEventListener("scroll", updatePosition, true);
        window.removeEventListener("resize", updatePosition);
      };
    }
  }, [isOpen]);

  return (
    <div ref={containerRef} className={cn("w-full", className)}>
      <div className="relative w-full mt-0.5">
        <button
          ref={buttonRef}
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          className={cn(
            // EXACT same visual styling as MultiSelect trigger
            "min-h-9 w-full min-w-0",
            "h-auto sm:h-auto md:max-h-24 lg:max-h-28",
            "border-input dark:border-white/20 data-[placeholder]:text-muted-foreground",
            "dark:bg-input/30 dark:hover:bg-input/50",
            "relative flex items-start sm:items-start md:items-start lg:items-center justify-between rounded-md border bg-transparent",
            "gap-1 sm:gap-1 md:gap-1 lg:gap-0",
            "overflow-hidden",
            "text-sm shadow-xs transition-[color,box-shadow] outline-none",
            "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
            "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "px-2 py-1.5 sm:px-2.5 sm:py-1.5 md:px-3 md:py-2",
            "text-left",
            isOpen && "ring-ring/50 ring-[3px] border-ring"
          )}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
        >
          <span className="flex-1 truncate text-left">
            {selectedOption ? (
              selectedOption.label
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 opacity-50 transition-transform",
              isOpen && "rotate-180"
            )}
          />
        </button>

        {isOpen &&
          !disabled &&
          mounted &&
          dropdownPosition &&
          createPortal(
            <div
              data-custom-select-dropdown
              className={cn(
                // Match MultiSelect dropdown styling, but keep below header mega menu (z-50)
                "fixed z-40 rounded-md border border-border dark:border-white/20 bg-popover text-popover-foreground shadow-md",
                "animate-in fade-in-0 zoom-in-95"
              )}
              style={{
                top: `${dropdownPosition.top}px`,
                left: `${dropdownPosition.left}px`,
                width: `${dropdownPosition.width}px`,
                maxHeight: "260px",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="overflow-hidden rounded-md">
                <div className="overflow-y-auto p-1 max-h-64">
                  {isLoading ? (
                    <div className="px-2 py-4 text-sm text-muted-foreground text-center">
                      Loading...
                    </div>
                  ) : displayOptions.length === 0 ? (
                    <div className="px-2 py-4 text-sm text-muted-foreground text-center">
                      No options found
                    </div>
                  ) : (
                    displayOptions.map((option) => {
                      const isSelected = value === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onChange(option.value);
                            setIsOpen(false);
                            setSearchQuery("");
                          }}
                          className={cn(
                            "relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 px-2 text-sm outline-none transition-colors",
                            "hover:bg-accent hover:text-accent-foreground",
                            isSelected && "bg-accent text-accent-foreground"
                          )}
                        >
                          <span className="truncate">{option.label}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>
    </div>
  );
}


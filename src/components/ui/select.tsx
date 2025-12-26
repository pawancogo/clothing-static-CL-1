"use client"

import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Label } from "./label"

function Select({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />
}

function SelectGroup({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />
}

function SelectValue({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />
}

export interface SelectTriggerProps extends React.ComponentProps<typeof SelectPrimitive.Trigger> {
  showClearButton?: boolean
  onClear?: () => void
  value?: string
}

function SelectTrigger({
  className,
  children,
  showClearButton = true,
  onClear,
  value,
  disabled,
  ...props
}: SelectTriggerProps) {
  const hasValue = value !== undefined && value !== null && value !== ""
  const showClear = showClearButton && hasValue && !disabled

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (onClear) {
      onClear()
    }
  }

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      disabled={disabled}
      className={cn(
        // Standard size - consistent across all screen sizes (sm, md, lg, xl)
        // Default: h-9 (36px), text-sm (14px), px-3 py-2
        "h-9 w-full min-w-0",
        // Base styles
        "border-input data-[placeholder]:text-muted-foreground",
        "[&_svg:not([class*='text-'])]:text-muted-foreground",
        "dark:bg-input/30 dark:hover:bg-input/50",
        "relative flex items-center justify-between rounded-md border bg-transparent",
        "text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none",
        // Focus styles
        "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
        // Invalid state
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        // Disabled state
        "disabled:cursor-not-allowed disabled:opacity-50",
        // Value display
        "*:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2",
        // Icon styles
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        // Padding - adjust for clear button
        "pl-3 py-2",
        showClear ? "pr-20" : "pr-10",
        // Custom className can override any of the above (e.g., h-10, h-12, text-base, etc.)
        className
      )}
      {...props}
    >
      {children}
      <div className="absolute right-0 top-0 flex h-full items-center gap-1.5 pr-2.5">
        {showClear && (
          <span
            role="button"
            onClick={handleClear}
            className="text-muted-foreground hover:text-foreground flex h-7 w-7 items-center justify-center rounded transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 [&_svg]:pointer-events-auto"
            aria-label="Clear selection"
            tabIndex={-1}
          >
            <X className="h-4 w-4" />
          </span>
        )}
        <SelectPrimitive.Icon asChild>
          <ChevronDownIcon className="size-4 opacity-50 [&]:pointer-events-none" />
        </SelectPrimitive.Icon>
      </div>
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  className,
  children,
  position = "popper",
  align = "center",
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(
          "bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative z-50 max-h-[300px] min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border shadow-md",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
          className
        )}
        position={position}
        align={align}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            "p-1",
            position === "popper" &&
              "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1"
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("text-muted-foreground px-2 py-1.5 text-xs", className)}
      {...props}
    />
  )
}

function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "focus:bg-accent focus:text-accent-foreground [&_svg:not([class*='text-'])]:text-muted-foreground relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className
      )}
      {...props}
    >
      <span className="absolute right-2 flex size-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("bg-border pointer-events-none -mx-1 my-1 h-px", className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1",
        className
      )}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </SelectPrimitive.ScrollUpButton>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1",
        className
      )}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </SelectPrimitive.ScrollDownButton>
  )
}

// SelectField wrapper component with label support
export interface SelectFieldProps extends React.ComponentProps<typeof SelectPrimitive.Root> {
  label?: string
  labelClassName?: string
  containerClassName?: string
  triggerClassName?: string
  showClearButton?: boolean
  children: React.ReactNode
}

export function SelectField({
  label,
  labelClassName,
  containerClassName,
  triggerClassName,
  showClearButton = true,
  children,
  value,
  onValueChange,
  ...selectProps
}: SelectFieldProps) {
  const fieldId = React.useId()
  const triggerId = `select-trigger-${fieldId}`

  const handleClear = () => {
    if (onValueChange) {
      ;(onValueChange as any)(undefined)
    }
  }

  return (
    <div className={cn("w-full", containerClassName)}>
      {label && (
        <Label
          htmlFor={triggerId}
          className={cn("mb-2.5 block font-medium text-sm text-foreground", labelClassName)}
        >
          {label}
        </Label>
      )}
      <div className="mt-0.5">
        <Select {...selectProps} value={value} onValueChange={onValueChange}>
          {React.Children.map(children, (child) => {
            if (React.isValidElement(child) && child.type === SelectTrigger) {
              const childElement = child as React.ReactElement<any>;
              return React.cloneElement(childElement, {
                id: triggerId,
                value: value,
                showClearButton: showClearButton,
                onClear: handleClear,
                className: cn(triggerClassName, childElement.props.className),
              })
            }
            return child
          })}
        </Select>
      </div>
    </div>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}

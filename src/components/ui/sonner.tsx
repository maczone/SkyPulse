"use client"

import { useSyncExternalStore } from "react"
import { useTheme } from "next-themes"
import { Toaster as Sonner, ToasterProps } from "sonner"

// Stable module-level references for useSyncExternalStore
const _noop = () => {};
const _subscribeNoop = () => _noop;
const _getTrue = () => true;
const _getFalse = () => false;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()
  const mounted = useSyncExternalStore(_subscribeNoop, _getTrue, _getFalse)

  return (
    <Sonner
      theme={mounted ? (theme as ToasterProps["theme"]) : undefined}
      className="toaster group"
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }

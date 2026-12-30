import { CheckIcon, CopyIcon } from "lucide-react"
import { useEffect, useRef, useState, type CSSProperties } from "react"

import { Button } from "@/components/ui/button"

/** How long the tick shows before the button goes back, in ms. */
const SHOWN_FOR = 1800

/**
 * Copies the address, for people whose mail is not the system's mail app.
 * The copy icon turns into a tick, which pops in and settles; a polite live
 * region says "Copied" for screen readers. If the clipboard is refused, it
 * does nothing: the address is right there on the button beside it.
 */
export function CopyEmail({
  email,
  className = "",
  style,
}: {
  email: string
  className?: string
  style?: CSSProperties
}) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email)
    } catch {
      return
    }
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), SHOWN_FOR)
  }

  return (
    <>
      <Button
        variant="outline"
        size="icon-lg"
        onClick={copy}
        aria-label={`Copy ${email}`}
        title="Copy the address"
        data-copied={copied || undefined}
        style={style}
        className={`group/copy relative ${className}`}
      >
        {/* Both icons are always there, crossfading, so the button never
          changes size */}
        <CopyIcon className="transition duration-200 group-data-copied/copy:scale-50 group-data-copied/copy:opacity-0" />
        <CheckIcon className="absolute scale-50 opacity-0 transition duration-300 ease-[cubic-bezier(0.34,1.6,0.64,1)] group-data-copied/copy:scale-100 group-data-copied/copy:opacity-100 dark:text-primary" />
      </Button>
      {/* Outside the button, whose label would otherwise drown it out */}
      <output aria-live="polite" className="sr-only">
        {copied ? "Copied" : ""}
      </output>
    </>
  )
}

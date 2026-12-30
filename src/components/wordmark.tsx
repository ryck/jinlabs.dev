import { MarkIcon } from "./mark"
import { site } from "@/lib/site"

/** `jinlabs` with the tail in amber, the way the sibling sites split their names. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className}>
      <MarkIcon className="mr-2 inline size-5 align-[-4px]" />
      <span className="font-mono">{site.nameLead}</span>
      <span className="font-mono text-primary">{site.nameAccent}</span>
    </span>
  )
}

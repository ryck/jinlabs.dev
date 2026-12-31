import { MarkIcon } from "./mark"
import { site } from "@/lib/site"

/** `jinlabs` with the tail in the accent, the way the sibling sites split their names. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className}>
      <MarkIcon className="mr-2 inline size-5 align-[-4px]" />
      <span className="font-mono">{site.nameLead}</span>
      {/* Amber is ~2:1 on white, too faint for text this size: bronze in
          light, as on the sibling sites */}
      <span className="font-mono text-bronze dark:text-primary">
        {site.nameAccent}
      </span>
    </span>
  )
}

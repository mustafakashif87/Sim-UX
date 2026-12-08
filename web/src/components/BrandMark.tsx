import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
}

// The icon was originally a vitals-trace (ECG) glyph inherited from
// site-doctor — the clearest single piece of its "clinical instrument"
// visual metaphor. Replaced with three dots (one per persona), matching
// index.html's favicon, so the mark itself says "three personas," not
// "heart monitor."
//
// Fixed navy chip + cream dots always — a logo mark reads as "the same
// everywhere," not something that should flip with the page theme. (The
// old `inverse` prop existed to flip it for use on the dark nav/footer
// bands; those bands are themselves fixed navy now too, so every call
// site wanted the same look — the prop was dropped rather than kept
// as dead weight.)
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <span className={cn("group inline-flex items-center gap-2.5", className)}>
      <span
        className="grid h-8 w-8 place-items-center rounded-md bg-navy text-cream transition-transform duration-300 group-hover:-rotate-3"
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="h-[16px] w-[16px]">
          <circle cx="7" cy="16" r="3" fill="currentColor" />
          <circle cx="16" cy="16" r="3" fill="currentColor" />
          <circle cx="25" cy="16" r="3" fill="currentColor" />
        </svg>
      </span>
      <span className="font-display text-lg font-bold tracking-tight text-cream">SimUX</span>
    </span>
  );
}

import {
  AudioLines,
  BellRing,
  BookOpen,
  Brain,
  FastForward,
  Glasses,
  Hourglass,
  Keyboard,
  LifeBuoy,
  ListChecks,
  Repeat,
  Shuffle,
  Smartphone,
  User,
  Zap,
  ZoomIn,
  type LucideIcon,
} from "lucide-react";
import type { PersonaId } from "@/lib/api";
import { cn } from "@/lib/utils";

export type Tint = "lav" | "pink" | "sage" | "amber" | "blue";

/** Full class strings per poster tint (Tailwind only sees literal names).
 *  `onInk` pairs with `on`: a selected card's background switches to this
 *  light tint, so its (theme-adaptive, cream-in-navy-mode) text needs to
 *  switch too, to the tint's own fixed dark "-ink" colour, or it goes
 *  nearly invisible on the now-light selected card. */
export const TINT: Record<Tint, { bg: string; ink: string; on: string; onInk: string }> = {
  lav: { bg: "bg-lav", ink: "text-lav-ink", on: "group-data-[state=on]:bg-lav", onInk: "group-data-[state=on]:text-lav-ink" },
  pink: { bg: "bg-pink", ink: "text-pink-ink", on: "group-data-[state=on]:bg-pink", onInk: "group-data-[state=on]:text-pink-ink" },
  sage: { bg: "bg-sage", ink: "text-sage-ink", on: "group-data-[state=on]:bg-sage", onInk: "group-data-[state=on]:text-sage-ink" },
  amber: { bg: "bg-amber", ink: "text-amber-ink", on: "group-data-[state=on]:bg-amber", onInk: "group-data-[state=on]:text-amber-ink" },
  blue: { bg: "bg-blue", ink: "text-blue-ink", on: "group-data-[state=on]:bg-blue", onInk: "group-data-[state=on]:text-blue-ink" },
};

// Each persona keeps one icon and one tint everywhere (identity, not rank).
const PERSONA: Record<PersonaId, [LucideIcon, Tint]> = {
  error_prone: [Shuffle, "pink"],
  memoryless: [Brain, "lav"],
  low_literacy: [BookOpen, "amber"],
  screen_reader: [AudioLines, "lav"],
  keyboard_only: [Keyboard, "pink"],
  touch_imprecise: [Smartphone, "sage"],
  low_vision_zoom: [ZoomIn, "blue"],
  skimmer: [FastForward, "amber"],
  interrupted: [BellRing, "pink"],
  slow_network: [Hourglass, "blue"],
  help_seeker: [LifeBuoy, "sage"],
  habitual: [Repeat, "blue"],
  power_user: [Zap, "amber"],
  older_adult: [Glasses, "sage"],
};

export const tintOf = (id: string): Tint => (id === "scan" ? "blue" : (PERSONA[id as PersonaId]?.[1] ?? "lav"));

/** A persona's icon in its tinted rounded square; `scan` draws the rule scan's. */
export function PersonaIcon({
  id,
  size = "md",
  className,
}: {
  id: PersonaId | "scan" | string;
  size?: "sm" | "md" | "lg";
  /** Accepted from callers on dark panels; the tint reads on both. */
  inverse?: boolean;
  className?: string;
}) {
  const Icon = id === "scan" ? ListChecks : (PERSONA[id as PersonaId]?.[0] ?? User);
  const tint = TINT[tintOf(id)];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-xl",
        size === "sm" ? "h-8 w-8" : size === "md" ? "h-10 w-10" : "h-12 w-12",
        tint.bg,
        tint.ink,
        className,
      )}
    >
      <Icon className={size === "lg" ? "h-6 w-6" : size === "md" ? "h-5 w-5" : "h-4 w-4"} />
    </span>
  );
}

import { cn } from "@/lib/utils";

/**
 * The pass/fail mark for a showcase finding's fix->sandbox->verify
 * walkthrough (M10). Uses M1's hard, zero-blur "stamp" shadows
 * deliberately — the opposite treatment from every other card's soft
 * `shadow-chart`/`shadow-lift` elevation, so this one reads as a
 * physical stamp pressed onto the page, not another floating panel.
 */
export function VerifyStamp({ result }: { result: "pass" | "fail" }) {
  const isPass = result === "pass";

  return (
    <div
      className={cn(
        // Fixed cream (not --paper-raised, which now flips with the
        // theme) — a stamp reads as a physical mark pressed onto paper,
        // so it stays a light card either way; its dark severity-ink
        // text needs that fixed-light surface to stay legible.
        "inline-flex -rotate-2 items-center gap-2 rounded-md border-2 bg-cream px-4 py-2 font-display text-sm font-bold uppercase tracking-wide",
        isPass
          ? "border-minor text-[hsl(var(--minor-ink))] shadow-stamp-pass"
          : "border-critical text-[hsl(var(--critical-ink))] shadow-stamp-fail",
      )}
    >
      {isPass ? "Verified — fix holds" : "Verify failed"}
    </div>
  );
}

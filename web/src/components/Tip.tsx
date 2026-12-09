import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A tooltip on hover and on keyboard focus, in plain CSS (no positioning
 * library). The child gets `aria-describedby`, so a screen reader reads the
 * tip as the element's description. `side` flips it below for things near
 * the top of the screen, where the sticky nav would cover it.
 */
export function Tip({
  content,
  children,
  side = "top",
  className,
  wide = false,
  align = "center",
}: {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom";
  className?: string;
  wide?: boolean;
  /** "end" pins the tip's right edge to the element's, for things at the right of a row. */
  align?: "center" | "end";
}) {
  const id = useId();
  const child = isValidElement(children)
    ? cloneElement(children as ReactElement<{ "aria-describedby"?: string }>, { "aria-describedby": id })
    : children;
  return (
    <span className={cn("group/tip relative block", className)}>
      {child}
      <span
        role="tooltip"
        id={id}
        className={cn(
          "pointer-events-none absolute z-40 w-max rounded-lg bg-navy px-3 py-2 text-left font-body text-[0.8125rem] font-normal normal-case leading-snug tracking-normal text-cream opacity-0 shadow-[0_12px_32px_-12px_hsl(var(--shadow)/0.6)] transition-[opacity,transform] delay-0 duration-150",
          wide ? "max-w-[22rem]" : "max-w-[16rem]",
          align === "end" ? "right-0" : "left-1/2 -translate-x-1/2",
          side === "top"
            ? "bottom-full mb-2 translate-y-1 group-focus-within/tip:translate-y-0 group-hover/tip:translate-y-0"
            : "top-full mt-2 -translate-y-1 group-focus-within/tip:translate-y-0 group-hover/tip:translate-y-0",
          // Hover gets a short show-delay so sweeping the mouse across several
          // tooltipped elements doesn't flash one at every stop; keyboard
          // focus shows instantly, since that's a deliberate move, not a sweep.
          // Leaving (back to opacity-0) stays on the base delay-0 — exits are
          // never delayed.
          "group-focus-within/tip:opacity-100 group-hover/tip:opacity-100 group-hover/tip:delay-300",
        )}
      >
        {content}
      </span>
    </span>
  );
}

/** A small (i) that explains the thing beside it. */
export function InfoTip({ content, side = "top" }: { content: ReactNode; side?: "top" | "bottom" }) {
  return (
    <Tip content={content} side={side} className="inline-block align-middle" wide>
      <button
        type="button"
        aria-label="More about this"
        className="grid h-6 w-6 place-items-center rounded-full text-ink-3 transition-colors hover:bg-ink/10 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
      >
        <Info className="h-4 w-4" />
      </button>
    </Tip>
  );
}

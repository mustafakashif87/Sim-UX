import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A small sign-up page, drawn rather than screenshotted, that the hero demo
 * and the persona explorer show through each persona's limit. Targets are
 * numbered for `focus` and `ring`: 0 Full name, 1 Email, 2 the button, 3 Help.
 */
export const MOCK_TEXT = "Join to track your orders and save your details for next time.";

export function SignupMock({
  para = MOCK_TEXT,
  name = "",
  email = "",
  button = "Create account",
  focus,
  ring,
  dim = false,
  className,
}: {
  para?: ReactNode;
  name?: ReactNode;
  email?: ReactNode;
  button?: ReactNode;
  /** A keyboard focus ring on this target. */
  focus?: number;
  /** The element a persona is about to act on (the live view's blue outline). */
  ring?: number;
  /** Everything but `ring` fades back. */
  dim?: boolean;
  className?: string;
}) {
  const mark = (i: number) =>
    cn(
      "transition-[box-shadow,opacity] duration-300",
      focus === i && "shadow-[0_0_0_2px_hsl(var(--paper-raised)),0_0_0_4px_hsl(var(--ink))]",
      ring === i && "shadow-[0_0_0_2px_hsl(212_90%_52%),0_0_0_5px_hsl(212_90%_52%/0.2)]",
      dim && ring !== i && "opacity-35",
    );
  return (
    <div className={cn("w-full rounded-lg border border-ink/10 bg-paper-raised p-4 text-left text-ink", className)}>
      <div className={cn("flex items-center justify-between", dim && "opacity-35")}>
        <span className="font-display text-[0.8125rem] font-bold">SimShop</span>
        <span className={cn("rounded px-1 font-display text-[0.6875rem] text-blue-ink underline", mark(3))}>Help</span>
      </div>
      <div className={cn(dim && "opacity-35")}>
        <p className="mt-3 font-display text-base font-bold leading-tight">Create your account</p>
        <p className="mt-1 text-[0.75rem] leading-snug text-ink-2">{para}</p>
      </div>
      <label className={cn("mt-3 block text-[0.6875rem] font-semibold", dim && "opacity-35")}>Full name</label>
      <div className={cn("mt-1 h-7 rounded border border-ink/25 px-2 py-1 font-mono text-[0.6875rem]", mark(0))}>{name}</div>
      <label className={cn("mt-2 block text-[0.6875rem] font-semibold", dim && "opacity-35")}>Email address</label>
      <div className={cn("mt-1 h-7 rounded border border-ink/25 px-2 py-1 font-mono text-[0.6875rem]", mark(1))}>{email}</div>
      <div className={cn("mt-3 inline-flex h-8 items-center rounded-md bg-ink px-3 font-display text-[0.75rem] font-semibold text-paper-raised", mark(2))}>
        {button}
      </div>
    </div>
  );
}

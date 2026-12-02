import { cn } from "@/lib/utils";

/** Decoration behind a page's top: soft poster-tint shapes and a faint dot
 *  grid that fades out downwards. The parent needs `relative isolate`. */
export function Backdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 top-0 -z-10 h-[64rem] overflow-hidden", className)}>
      <div className="absolute -right-40 -top-32 h-[36rem] w-[36rem] rounded-full bg-lav blur-3xl" />
      <div className="absolute right-[24%] top-48 h-[20rem] w-[20rem] rounded-full bg-pink opacity-90 blur-3xl" />
      <div className="absolute -left-56 top-[24rem] h-[32rem] w-[32rem] rounded-full bg-sage opacity-90 blur-3xl" />
      <div className="absolute left-[30%] top-[40rem] h-[18rem] w-[18rem] rounded-full bg-amber opacity-70 blur-3xl" />
      <div className="absolute inset-0 bg-[radial-gradient(hsl(var(--ink)/0.08)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black_10%,transparent_85%)]" />
    </div>
  );
}

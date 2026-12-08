import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LoaderCircle } from "lucide-react";
import { frameUrl, type Frame } from "@/lib/api";
import { transition } from "@/lib/motion";

/**
 * A small browser window showing the page as a persona was about to act,
 * with the element it targets outlined. Screenshots are for people watching:
 * the persona itself only ever gets the accessibility tree. Each new frame is
 * loaded before it is shown, then crossfaded in, so the window never blinks.
 */
export function LiveBrowser({ runId, frames, live }: { runId: string; frames: Frame[]; live: boolean }) {
  const latest = frames[frames.length - 1];
  const [shown, setShown] = useState<Frame | null>(null);

  useEffect(() => {
    if (!latest || latest.step === shown?.step) return;
    const img = new Image();
    img.onload = () => setShown(latest);
    img.src = frameUrl(runId, latest.step);
    return () => {
      img.onload = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new frame is a new step
  }, [runId, latest?.step]);

  const w = shown?.width || 1280;
  const h = shown?.height || 720;
  const box = shown?.box;
  const inView = box && box.width > 0 && box.y < h && box.y + box.height > 0 && box.x < w && box.x + box.width > 0;

  return (
    // Fixed navy/cream chrome, not theme-adaptive ink/paper — this window
    // frames a live screenshot of an external page, same reasoning as
    // PipelineStages' BrowserChrome.
    <figure className="overflow-hidden rounded-xl border border-cream/15 bg-navy shadow-[0_12px_32px_-12px_rgb(0_0_0/0.6)]">
      <div className="flex items-center gap-2 border-b border-cream/10 bg-cream/[0.07] px-2.5 py-1.5">
        <span className="flex gap-1" aria-hidden>
          <span className="h-2 w-2 rounded-full bg-cream/25" />
          <span className="h-2 w-2 rounded-full bg-cream/25" />
          <span className="h-2 w-2 rounded-full bg-cream/25" />
        </span>
        <span className="min-w-0 flex-1 truncate rounded-full bg-cream/10 px-2.5 py-0.5 font-mono text-[0.625rem] text-cream/70">
          {shown ? address(shown.url) : "opening the page…"}
        </span>
        {shown && <span className="font-mono text-[0.625rem] text-cream/50">step {shown.step + 1}</span>}
      </div>
      <div className="relative overflow-hidden bg-cream/[0.04]" style={{ aspectRatio: `${w} / ${h}` }}>
        <AnimatePresence initial={false}>
          {shown && (
            <motion.img
              key={shown.step}
              src={frameUrl(runId, shown.step)}
              alt={`The page at step ${shown.step + 1}, before the persona acts`}
              className="absolute inset-0 h-full w-full object-cover object-top"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={transition(0.45)}
            />
          )}
        </AnimatePresence>
        {inView && (
          <motion.div
            aria-hidden
            // A focus-ring blue: reads as "this element" on any page
            className="pointer-events-none absolute rounded-[3px] border-2 border-[hsl(212_90%_52%)] bg-[hsl(212_90%_52%/0.12)] shadow-[0_0_0_4px_hsl(212_90%_52%/0.25)]"
            initial={false}
            animate={{
              left: `${(box.x / w) * 100}%`,
              top: `${(box.y / h) * 100}%`,
              width: `${(box.width / w) * 100}%`,
              height: `${(box.height / h) * 100}%`,
            }}
            transition={transition(0.5)}
          />
        )}
        {!shown && live && (
          <div className="absolute inset-0 grid place-items-center text-cream/50">
            <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden />
          </div>
        )}
      </div>
    </figure>
  );
}

function address(url: string): string {
  try {
    const u = new URL(url);
    const local = u.protocol === "file:" || ["127.0.0.1", "localhost"].includes(u.hostname); // the test pages' server
    return local ? u.pathname.replace(/^.*\//, "") || url : u.host + u.pathname;
  } catch {
    return url;
  }
}

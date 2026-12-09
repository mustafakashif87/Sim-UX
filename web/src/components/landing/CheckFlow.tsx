import { useEffect, useRef, useState, type RefObject } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "motion/react";
import { ArrowRight, Compass, FileCode2, ListChecks, Target } from "lucide-react";
import { SectionHeading } from "@/components/SectionHeading";
import { Button } from "@/components/ui/button";
import { EASE } from "@/lib/motion";
import { NIELSEN } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * How a check works, in the order the user does it: add a page, choose
 * the checks, read the accessibility report. The report sketch on the
 * right is an illustration of the real report page (pages/Report.tsx),
 * labelled as such: no numbers on it come from a run. The three steps
 * are joined by a line that draws itself in on scroll, 1 to 2 to 3, so
 * the sequence reads as a process rather than three unrelated cards.
 */
const CHECKS = [
  {
    icon: ListChecks,
    title: "Rule scan",
    text: "Crawls your site and checks every page against WCAG 2.2, Nielsen's heuristics and the keyboard. No AI.",
  },
  {
    icon: Target,
    title: "Persona task",
    text: "A persona tries one real task under its limits: an older adult, a screen-reader user, a skimmer.",
  },
  {
    icon: Compass,
    title: "Persona explore",
    text: "No task: the persona looks around like a first-time visitor and reports what blocks it.",
  },
];

// Illustration only: which tiles and steps look how in the sketch.
const SKETCH_TILES = new Set([2, 4, 8]);
const SKETCH_ROWS = [
  { name: "Older adult", steps: "oooxoomoog" },
  { name: "Screen-reader user", steps: "ooxxooxx" },
  { name: "Skimmer", steps: "oomoog" },
];

export function CheckFlow() {
  const stepsRef = useRef<HTMLDivElement>(null);
  return (
    <section id="check" className="scroll-mt-24 py-20 md:py-28">
      <div className="container">
        <SectionHeading
          eyebrow="How a check works"
          title={
            <>
              Add a page. Choose who checks it. Read{" "}
              <span className="text-accent">the accessibility report</span>.
            </>
          }
          lede={
            <>
              Paste your HTML, upload a file or give a web address. Pick any mix of the three checks and up to four
              personas. SimUX runs them in a real browser and puts every finding in{" "}
              <span className="font-display font-bold text-accent">one accessibility report</span>, mapped to the
              rule it breaks.
            </>
          }
        />

        <div className="mt-14 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <div ref={stepsRef} className="relative">
              <StepLine containerRef={stepsRef} />
              <ol className="space-y-8">
                <li className="flex gap-4">
                  <Num n={1} />
                  <div>
                    <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                      <FileCode2 className="h-5 w-5" /> Your page
                    </h3>
                    <p className="mt-1 text-ink-2">
                      Pasted HTML, an uploaded .html file, a public web address, or a page from the seeded test app.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <Num n={2} />
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink">What to check, and who</h3>
                    <ul className="mt-3 space-y-3">
                      {CHECKS.map(({ icon: Icon, title, text }) => (
                        <li key={title} className="card-glass flex gap-3 p-4">
                          <Icon className="mt-0.5 h-5 w-5 shrink-0 text-ink" />
                          <p className="text-[0.9375rem] text-ink-2">
                            <span className="font-display font-bold text-ink">{title}. </span>
                            {text}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
                <li className="flex gap-4">
                  <Num n={3} />
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink">The accessibility report</h3>
                    <p className="mt-1 text-ink-2">
                      Every finding on a board of Nielsen&apos;s 10 heuristics and WCAG&apos;s 4 principles, each
                      persona&apos;s journey step by step, and for each finding what to change.
                    </p>
                  </div>
                </li>
              </ol>
            </div>
            <Button asChild size="lg" className="mt-8 group">
              <Link to="/new-run">
                Check a page
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </Button>
          </div>

          <figure className="card-glass-lg self-start p-6" aria-label="Illustration of the accessibility report page">
            <p className="font-mono text-[0.6875rem] uppercase tracking-wide text-ink-3">
              Illustration of the accessibility report page
            </p>
            <p className="mt-2 font-display text-xl font-bold tracking-tight text-ink">Accessibility Report</p>
            <p className="mt-5 font-display text-sm font-bold text-ink">Nielsen&apos;s 10 heuristics</p>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {NIELSEN.map(([id, title], i) => (
                <div
                  key={id}
                  title={title}
                  className={cn(
                    "rounded-md border px-2 py-3 font-mono text-[0.6875rem] text-ink",
                    SKETCH_TILES.has(i) ? "border-caution/60 bg-caution/15" : "border-rule",
                    i === 4 && "border-critical/60 bg-critical/15",
                  )}
                >
                  H{i + 1}
                </div>
              ))}
            </div>
            <p className="mt-6 font-display text-sm font-bold text-ink">Personas, side by side</p>
            <ul className="mt-2 space-y-2">
              {SKETCH_ROWS.map((row) => (
                <li key={row.name} className="flex items-center gap-3">
                  <span className="w-36 shrink-0 text-sm text-ink-2">{row.name}</span>
                  <span className="flex gap-1">
                    {[...row.steps].map((s, i) => (
                      <span
                        key={i}
                        className={cn(
                          "h-3.5 w-3.5 rounded-[3px]",
                          s === "g" ? "bg-minor" : s === "x" ? "bg-critical" : s === "m" ? "bg-caution" : "bg-ink/25",
                        )}
                      />
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            <figcaption className="mt-6 text-xs text-ink-3">
              Squares are steps: amber is a mistake the persona&apos;s limit caused, red an action the
              page broke, green the task done.
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

function Num({ n }: { n: number }) {
  return (
    <span
      data-step-dot
      className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy font-mono text-sm text-cream"
    >
      {n}
    </span>
  );
}

/**
 * The hairline connecting the three `Num` circles, measured rather than
 * guessed: step 2's nested card list makes each `<li>`'s own height vary a
 * lot, so the line's exact span (one circle's centre to the last) comes
 * from `getBoundingClientRect()` against the shared container, not a
 * hardcoded offset (the kind of thing CapabilityGrid's sticky-panel math
 * already learned the hard way isn't safe to eyeball). A static track sits
 * underneath at low opacity for context; the accent-coloured line on top
 * draws itself from the first circle to the last on scroll, in one motion,
 * so "1 to 2 to 3" reads as one continuous step rather than three fades.
 */
function StepLine({ containerRef }: { containerRef: RefObject<HTMLDivElement | null> }) {
  const [span, setSpan] = useState<{ top: number; height: number } | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const inView = useInView(trackRef, { once: true, amount: 0.4 });

  useEffect(() => {
    const measure = () => {
      const container = containerRef.current;
      if (!container) return;
      const dots = container.querySelectorAll<HTMLElement>("[data-step-dot]");
      if (dots.length < 2) return;
      const containerTop = container.getBoundingClientRect().top;
      const centres = Array.from(dots).map((dot) => {
        const rect = dot.getBoundingClientRect();
        return rect.top - containerTop + rect.height / 2;
      });
      setSpan({ top: centres[0], height: centres[centres.length - 1] - centres[0] });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [containerRef]);

  if (!span) return null;
  return (
    <div ref={trackRef} aria-hidden="true" className="pointer-events-none absolute left-[17px] top-0 w-px">
      <div className="absolute w-px bg-ink/10" style={{ top: span.top, height: span.height }} />
      <motion.div
        className="absolute w-px origin-top bg-accent"
        style={{ top: span.top, height: span.height }}
        initial={{ scaleY: 0 }}
        animate={inView ? { scaleY: 1 } : undefined}
        transition={{ duration: 1.1, ease: EASE }}
      />
    </div>
  );
}

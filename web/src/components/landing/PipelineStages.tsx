import { useRef, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/utils";
import { SeverityTag } from "@/components/SeverityTag";
import { PageMockup } from "@/components/personas/PageMockup";
import { AccessibilityRestrictedView, READING_ORDER } from "@/components/personas/AccessibilityRestrictedView";
import { MotorImprecisePointer } from "@/components/personas/MotorImprecisePointer";
import { useDemoRun } from "@/hooks/useDemoRun";
import { EASE } from "@/lib/motion";
import type { DemoRun, Finding, Persona } from "@/lib/types";

/** The pipeline every check runs, as built: nothing here is planned work.
 *  The example follows one real kind of problem (an icon-only button a
 *  screen reader cannot name) from first look to the report. */
interface Stage {
  id: string;
  label: string;
  description: string;
}
const STAGES: Stage[] = [
  { id: "crawl", label: "Open the page", description: "SimUX opens your page in a real browser and maps its structure. The rule scan follows its links to check more pages." },
  { id: "attempt", label: "Persona attempts", description: "Each persona tries the task seeing only what its limit allows. This screen-reader persona gets the page as a list, never the screenshot." },
  { id: "slips", label: "Slips, injected", description: "The harness adds the mistakes real people make: a tap that lands beside the button, a typo, a double press, a field left empty." },
  { id: "detect", label: "Detect", description: "Detectors read the run's logs, not the model's story, and mark the step where it broke. Here: a button with no name." },
  { id: "ground", label: "Ground", description: "The problem is tied to WCAG 2.2 and Nielsen. A quote is kept only if it matches the source word for word." },
  { id: "change", label: "Change to make", description: "Every finding says what to change on your page, and where: the step, the element, the fix." },
  { id: "report", label: "One report", description: "Every persona and the rule scan in one report, worst first. Watch it fill in live, then download it as PDF, Word or Markdown." },
];

/**
 * Full rebuild, replacing the static 7-card grid with a scroll-driven
 * product walkthrough — the section now behaves like a pinned "watch
 * SimUX run" demo instead of a list of steps. Previous version (a
 * progress spine + 4/3-column card grid, each card revealing
 * independently on scroll) is gone entirely, not layered underneath.
 *
 * The whole story is built on ONE real fixture finding
 * (`a11y-checkout-continue-button` — accessibility persona, WCAG 2.2
 * SC 4.1.2, already has a full proposedFix/sandboxNote/verifyResult in
 * fixtures/demoRun.ts) rather than inventing generic placeholder
 * content — every card in every stage below is that same finding
 * moving through the pipeline, so "issue -> fix -> sandbox -> verify"
 * is one coherent thread, not seven unrelated illustrations. The
 * Aggregate stage is the only place other findings appear, exactly
 * because aggregation is where multiple findings actually converge.
 *
 * Animation library: `motion` (Framer Motion) — already the ONLY
 * animation dependency in this project (see package.json; no GSAP
 * anywhere). `useScroll({ target, offset: ["start start", "end end"] })`
 * against a tall `relative` section containing one `sticky top-0`
 * child gives exactly the pin-and-scrub behavior this section needs,
 * with scrollYProgress running 0->1 across the whole pinned duration
 * and reversing for free on scroll-up — no second animation library
 * needed. `activeStage` (discrete, 0-6) is the only piece of actual
 * React state driven by scroll, updated at most 6 times across the
 * entire scroll range; everything continuous (the crawl-stage outline
 * reveals) runs on MotionValues via useTransform, which don't trigger
 * React re-renders at all. This is deliberately NOT per-pixel
 * scroll-scrubbed for every visual (e.g. a persona cursor does not
 * track literal scroll position frame-by-frame) — each stage is a
 * scroll-controlled "scene" instead, which keeps the implementation
 * legible and performant while still fully satisfying "scroll down
 * advances it, scroll up reverses it, nothing plays on its own."
 *
 * Structural note carried over from CapabilityGrid.tsx's sticky-panel
 * work this session: the sticky child must be a DIRECT child of its
 * `relative` containing-block ancestor. An intermediate plain wrapper
 * div between them silently breaks `position: sticky` in this exact
 * Chromium build (verified via an isolated repro this session) — the
 * element still reports `position: sticky` via getComputedStyle but
 * never actually locks. Kept that constraint in mind throughout below.
 *
 * Below `lg`, and whenever `prefers-reduced-motion` is set (at ANY
 * width), the pinned/scrubbed experience is replaced entirely by
 * `MobileStages` — a plain stacked sequence, one block per stage,
 * rendered in place with no scroll-triggered reveal and no scroll-jacking.
 * Scroll-jacked pinned sections are exactly the kind of motion a
 * reduced-motion user is asking to opt out of, and a pinned section on
 * a small viewport (address-bar collapse, awkward touch-scroll
 * physics) is a known bad combination — so both cases share the one
 * fallback rather than each getting a bespoke treatment.
 */

const TOTAL_STAGES = 7;
const TASK_LABEL = "Complete a purchase";

export function PipelineStages() {
  const run = useDemoRun();
  const reduce = useReducedMotion() ?? false;

  const persona = run.personas.find((p) => p.id === "accessibility")!;
  const finding = run.findings.find((f) => f.id === "a11y-checkout-continue-button")!;

  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  const [activeStage, setActiveStage] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const idx = Math.min(TOTAL_STAGES - 1, Math.max(0, Math.floor(v * TOTAL_STAGES)));
    setActiveStage((prev) => (prev === idx ? prev : idx));
  });

  // Seven explicit calls (not a .map loop) so this satisfies the rules
  // of hooks the same way CapabilityGrid's four useSectionInView calls
  // do — a fixed, known, always-seven-item count. Each is 0 outside its
  // own 1/7 slice of overall scroll and ramps 0->1 within it (clamped),
  // driving the Crawl stage's staggered outline reveal continuously.
  const p0 = useTransform(scrollYProgress, [0 / 7, 1 / 7], [0, 1]);
  const p1 = useTransform(scrollYProgress, [1 / 7, 2 / 7], [0, 1]);
  const p2 = useTransform(scrollYProgress, [2 / 7, 3 / 7], [0, 1]);
  const p3 = useTransform(scrollYProgress, [3 / 7, 4 / 7], [0, 1]);
  const p4 = useTransform(scrollYProgress, [4 / 7, 5 / 7], [0, 1]);
  const p5 = useTransform(scrollYProgress, [5 / 7, 6 / 7], [0, 1]);
  const p6 = useTransform(scrollYProgress, [6 / 7, 7 / 7], [0, 1]);
  const localProgress = [p0, p1, p2, p3, p4, p5, p6];

  return (
    // Fixed navy/cream throughout this component (not --ink/--paper, which
    // now flip with SimUX's own theme) — this band was always meant to read
    // as dark chrome regardless of theme, same reasoning as the nav/footer.
    <div id="how" className="scroll-mt-20 bg-navy">
      <MobileStages run={run} persona={persona} finding={finding} className={reduce ? "block" : "block lg:hidden"} />

      {!reduce && (
        <section ref={sectionRef} className="relative hidden h-[420vh] lg:block">
          <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden py-10">
            <div className="container">
              <p className="font-mono text-micro uppercase tracking-wide text-cream/50">How it works</p>
              <h2 className="mt-3 font-hero text-d2 text-cream">Seven stages, one ranked report.</h2>
              <p className="mt-3 max-w-[54ch] text-sm leading-relaxed text-cream/60">
                Every check runs this pipeline. Scroll to follow one real kind of problem, a button a screen reader cannot name, from the first look to the report.
              </p>

              <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_460px] lg:items-center lg:gap-16">
                <div className="relative min-h-[180px]">
                  <AnimatePresence>
                    <motion.div
                      key={activeStage}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -16 }}
                      transition={{ duration: 0.45, ease: EASE }}
                      className="absolute inset-0"
                    >
                      <span className="font-mono text-[0.6875rem] uppercase tracking-wide text-cream/40">
                        Stage {String(activeStage + 1).padStart(2, "0")} / 07
                      </span>
                      <h3 className="mt-3 font-display text-2xl font-bold tracking-tight text-cream md:text-3xl">
                        {STAGES[activeStage].label}
                      </h3>
                      <p className="mt-3 max-w-[42ch] text-[0.9375rem] leading-relaxed text-cream/65">
                        {STAGES[activeStage].description}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                  {/* Sizing spacer — same technique as CapabilityGrid's panel:
                      the animated block above is absolutely positioned so
                      outgoing/incoming stage text can crossfade without a
                      layout jump, and this invisible copy holds the height. */}
                  <div className="invisible">
                    <span className="font-mono text-[0.6875rem] uppercase tracking-wide">Stage 01 / 07</span>
                    <h3 className="mt-3 font-display text-2xl font-bold md:text-3xl">{STAGES[0].label}</h3>
                    <p className="mt-3 max-w-[42ch] text-[0.9375rem] leading-relaxed">
                      {STAGES[0].description}
                    </p>
                  </div>
                </div>

                <div className="relative min-h-[420px] w-full">
                  {/* Absolutely positioned during the crossfade, same
                      reason as the left column's spacer trick above:
                      each stage's visual is a different height (the
                      persona reading-order list is much taller than,
                      say, the fix card), and without this, the outgoing
                      and incoming stage both contributing to normal-flow
                      height at once made the tallest one overflow
                      upward into the heading text above during the
                      transition. `min-h-[420px]` is sized for the
                      tallest stage (persona attempts); shorter stages
                      just center within the extra space. */}
                  <AnimatePresence>
                    <motion.div
                      key={activeStage}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.45, ease: EASE }}
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      <StageVisual
                        index={activeStage}
                        run={run}
                        persona={persona}
                        finding={finding}
                        local={localProgress[activeStage]}
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <PipelineIndicator stages={STAGES} activeStage={activeStage} progress={scrollYProgress} />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

// Exported — Running.tsx (M8) reuses this directly so the live
// walkthrough and this landing-page preview never show two different
// visual languages for the same pipeline. Its sub-components
// (PersonaVisual, FixVisual, VerifyVisual) branch on `persona.id`/
// `finding.id` rather than assuming accessibility — Running.tsx passes
// whichever persona was actually selected on the New Run screen; this
// file's own two call sites (below) keep passing the accessibility
// persona/finding, unchanged.
export function StageVisual({
  index,
  run,
  persona,
  finding,
  local,
}: {
  index: number;
  run: DemoRun;
  persona: Persona;
  finding: Finding;
  local: MotionValue<number>;
}) {
  switch (index) {
    case 0:
      return <CrawlVisual local={local} />;
    case 1:
      return <PersonaVisual persona={persona} task={TASK_LABEL} />;
    case 2:
      return <SlipVisual />;
    case 3:
      return <DetectVisual />;
    case 4:
      return <GroundVisual finding={finding} />;
    case 5:
      return <FixVisual finding={finding} />;
    case 6:
      return <ReportVisual run={run} />;
    default:
      return null;
  }
}

/* -------------------------------------------------------------------------
   Stage 1 — Crawl
------------------------------------------------------------------------- */

function CrawlVisual({ local }: { local: MotionValue<number> }) {
  const contentOpacity = useTransform(local, [0.05, 0.3], [0, 1]);
  const formOpacity = useTransform(local, [0.35, 0.6], [0, 1]);
  const ctaOpacity = useTransform(local, [0.65, 0.9], [0, 1]);

  return (
    <BrowserChrome>
      <div className="relative w-[280px]">
        <PageMockup />
        <StructureOutline style={{ opacity: contentOpacity }} rect="top-[50px] h-[48px]" label="content" />
        <StructureOutline style={{ opacity: formOpacity }} rect="top-[114px] h-[26px]" label="form" />
        <StructureOutline style={{ opacity: ctaOpacity }} rect="top-[154px] h-[36px]" label="cta" />
      </div>
    </BrowserChrome>
  );
}

function StructureOutline({ style, rect, label }: { style: MotionStyle; rect: string; label: string }) {
  // These overlay PageMockup, which is a fixed-light card (always cream,
  // regardless of SimUX's own theme — it's mocking up an external site's
  // page, not SimUX's own UI) — fixed dark navy tones here too, not the
  // theme-adaptive ink/cream used everywhere else in this file, so the
  // outline stays visible against that fixed-light card either way. A
  // `border-paper/60` outline on a paper-colored card was previously
  // invisible; caught via computed-style inspection, not by eye.
  return (
    <motion.div
      style={style}
      className={cn("pointer-events-none absolute inset-x-4 rounded-[3px] border border-dashed border-navy/45", rect)}
    >
      <span className="absolute -top-4 left-0 whitespace-nowrap font-mono text-[0.5625rem] uppercase tracking-wide text-navy/60">
        {label}
      </span>
    </motion.div>
  );
}

function BrowserChrome({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-lg border border-cream/15 bg-navy shadow-[0_30px_70px_-30px_rgba(0,0,0,0.7)]">
      <div className="flex items-center gap-1.5 border-b border-cream/10 bg-cream/[0.04] px-3 py-2.5">
        <span className="h-2 w-2 rounded-full bg-cream/25" aria-hidden="true" />
        <span className="h-2 w-2 rounded-full bg-cream/25" aria-hidden="true" />
        <span className="h-2 w-2 rounded-full bg-cream/25" aria-hidden="true" />
        <span className="ml-3 rounded-sm bg-cream/[0.06] px-2 py-0.5 font-mono text-[0.625rem] text-cream/40">
          marlow.example/checkout
        </span>
      </div>
      <div className="flex justify-center bg-cream/[0.03] p-7">{children}</div>
    </div>
  );
}

/* -------------------------------------------------------------------------
   Stage 2 — Persona attempts
------------------------------------------------------------------------- */

const PERSONA_DOT: Record<string, string> = {
  accessibility: "bg-persona-accessibility",
  motor: "bg-persona-motor",
};

function PersonaVisual({ persona, task }: { persona: Persona; task: string }) {
  return (
    <div className="flex w-full max-w-[300px] flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
        <span className="inline-flex items-center gap-1.5 font-mono text-[0.625rem] uppercase tracking-wide text-cream/60">
          <span className={cn("h-1.5 w-1.5 rounded-full", PERSONA_DOT[persona.id])} aria-hidden="true" />
          {persona.name}
        </span>
        <span className="text-cream/25" aria-hidden="true">
          ·
        </span>
        <span className="font-mono text-[0.625rem] uppercase tracking-wide text-cream/45">Task: {task}</span>
      </div>
      {persona.id === "motor" ? (
        // Motor's actual restriction (imprecise clicks) needs to be SEEN
        // happening, not read as a list — "full" size here, unlike
        // accessibility's thumbnail-plus-list below, since there's no
        // separate text readout for this persona to show instead.
        <MotorImprecisePointer size="full" active />
      ) : (
        <>
          {/* Thumbnail only, not AccessibilityRestrictedView's "full"
              2-column grid — that variant needs ~500px+ (280px mockup +
              a readable list column) and this stage's column is ~460px
              at most. The list below is built directly from the same
              exported READING_ORDER instead, stacked under the
              thumbnail rather than beside it. */}
          <AccessibilityRestrictedView size="thumbnail" active />
          <div className="w-full rounded-md border border-rule bg-paper-sunk p-3.5">
            <p className="mb-2 font-mono text-[0.5625rem] uppercase tracking-wide text-ink-3">
              What it actually perceives
            </p>
            <ol className="space-y-1 font-mono text-xs text-ink-2">
              {READING_ORDER.map((line, i) => (
                <li
                  key={i}
                  className={cn(
                    "border-b border-rule/60 py-1 last:border-0",
                    i === READING_ORDER.length - 1 && "text-critical",
                  )}
                >
                  {i + 1}. {line}
                </li>
              ))}
            </ol>
          </div>
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------
   Stage 3 — Ground
------------------------------------------------------------------------- */

function GroundVisual({ finding }: { finding: Finding }) {
  const citation = finding.citation!;
  return (
    <div className="w-full max-w-[340px] space-y-2.5">
      <GroundCard eyebrow="Candidate issue">
        <p className="text-sm font-semibold leading-snug text-cream">{finding.title}</p>
      </GroundCard>
      <Arrow />
      <GroundCard eyebrow={citation.id}>
        <p className="text-sm font-semibold leading-snug text-cream">{citation.title}</p>
        <p className="mt-2 font-body text-xs italic leading-relaxed text-cream/55">
          &ldquo;{citation.text.slice(0, 110)}…&rdquo;
        </p>
      </GroundCard>
      <Arrow />
      <div className="flex items-center justify-center gap-2 rounded-md border border-[hsl(var(--minor))]/35 bg-[hsl(var(--minor))]/10 px-3 py-2.5">
        <DrawnCheck />
        <span className="font-mono text-[0.6875rem] uppercase tracking-wide text-cream/80">Quote matches, word for word</span>
      </div>
    </div>
  );
}

function GroundCard({ eyebrow, children }: { eyebrow: string; children: ReactNode }) {
  return (
    <div className="rounded-md border border-cream/15 bg-cream/[0.04] p-3.5">
      <p className="font-mono text-[0.5625rem] uppercase tracking-wide text-cream/40">{eyebrow}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function Arrow() {
  return (
    <div className="flex justify-center text-cream/25" aria-hidden="true">
      ↓
    </div>
  );
}

/* -------------------------------------------------------------------------
   Stage 4 — Propose fix
------------------------------------------------------------------------- */

// Small, abstract code-flavor tag per showcase finding — deliberately
// NOT trying to be a real diff or a general-purpose renderer for
// arbitrary findings; there are exactly two showcase findings in this
// POC (POC_SPEC.md §6 item 5), so a direct lookup is more honest than a
// generalized "generate a snippet from a finding" abstraction would be.
const FIX_SNIPPETS: Record<string, string> = {
  "a11y-checkout-continue-button": 'aria-label="Continue to payment"',
  "motor-checkout-apply-button-size": "min-width: 24px; min-height: 24px",
};

// Exported alongside StageVisual — FindingDetail.tsx (M10) reuses these
// three directly for its own fix -> sandbox -> verify walkthrough (the
// two showcase findings only), so that walkthrough and this landing
// page's/Running.tsx's previews of the same pipeline never drift into
// different visual languages for the same three steps.
export function FixVisual({ finding }: { finding: Finding }) {
  const snippet = FIX_SNIPPETS[finding.id];
  return (
    <div className="w-full max-w-[340px] space-y-2.5">
      <GroundCard eyebrow="Issue">
        <p className="text-sm leading-snug text-cream/70">{finding.title}</p>
      </GroundCard>
      <Arrow />
      <div className="rounded-md border border-[hsl(var(--minor))]/35 bg-[hsl(var(--minor))]/10 p-3.5">
        <p className="font-mono text-[0.5625rem] uppercase tracking-wide text-[hsl(var(--minor))]">Change to make</p>
        <p className="mt-1.5 text-sm leading-relaxed text-cream">{finding.showcase!.proposedFix}</p>
        {snippet && (
          <p className="mt-3 w-fit rounded-sm bg-navy px-2 py-1 font-mono text-[0.625rem] text-cream/55">{snippet}</p>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
   Stage 7 — Aggregate
------------------------------------------------------------------------- */

const SEVERITY_RANK: Record<Finding["severity"], number> = { high: 0, medium: 1, low: 2 };

function ReportVisual({ run }: { run: DemoRun }) {
  const ranked = [...run.findings].sort((x, y) => SEVERITY_RANK[x.severity] - SEVERITY_RANK[y.severity]).slice(0, 4);
  return (
    <div className="w-full max-w-[380px] space-y-3">
      <p className="font-mono text-[0.5625rem] uppercase tracking-wide text-cream/40">Worst first, every persona and the scan</p>
      <ol className="space-y-2">
        {ranked.map((f, i) => (
          <li key={f.id} className="flex items-center gap-2.5 rounded-md border border-cream/10 bg-cream/[0.03] px-3 py-2">
            <span className="font-mono text-[0.625rem] text-cream/35">#{i + 1}</span>
            <SeverityTag severity={f.severity} />
            <span className="truncate text-xs text-cream/75">{f.title}</span>
          </li>
        ))}
      </ol>
      <div className="flex gap-2 pt-1">
        {["PDF", "Word", "Markdown"].map((name) => (
          <span key={name} className="rounded-full border border-cream/20 px-2.5 py-0.5 font-mono text-[0.625rem] text-cream/70">
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
   Stage 3 — Slips
------------------------------------------------------------------------- */

function SlipVisual() {
  return (
    <div className="flex w-full max-w-[320px] flex-col items-center gap-4">
      <span className="font-mono text-[0.625rem] uppercase tracking-wide text-cream/60">Touch, imprecise · a tap misses</span>
      <MotorImprecisePointer size="full" active />
      <ul className="flex flex-wrap justify-center gap-1.5 font-mono text-[0.625rem] text-cream/60">
        {["mis-tap", "typo", "double press", "skipped field"].map((slip) => (
          <li key={slip} className="rounded-full border border-cream/20 px-2 py-0.5">
            {slip}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------
   Stage 4 — Detect
------------------------------------------------------------------------- */

const LOG = [
  { step: 2, line: 'type "SAVE10" into Promo code', ok: true },
  { step: 3, line: "press Tab", ok: true },
  { step: 4, line: "focus → button (no name)", ok: false },
  { step: 5, line: "click → nothing announced", ok: false },
];

function DetectVisual() {
  return (
    <div className="w-full max-w-[340px] space-y-2.5">
      <div className="rounded-md border border-cream/15 bg-cream/[0.04] p-3.5 font-mono text-xs">
        <p className="mb-2 text-[0.5625rem] uppercase tracking-wide text-cream/40">Run log</p>
        <ol className="space-y-1.5">
          {LOG.map((l) => (
            <li key={l.step} className={cn("flex gap-2", l.ok ? "text-cream/55" : "text-critical")}>
              <span className="text-cream/30">{l.step}</span>
              {l.line}
            </li>
          ))}
        </ol>
      </div>
      <Arrow />
      <div className="flex items-center justify-between rounded-md border border-critical/40 bg-critical/10 px-3.5 py-2.5">
        <span className="font-mono text-[0.6875rem] text-cream/85">unnamed_control</span>
        <span className="font-mono text-[0.625rem] uppercase tracking-wide text-cream/50">step 4</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
   Shared small marks
------------------------------------------------------------------------- */

function DrawnCheck() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}


/* -------------------------------------------------------------------------
   Pipeline indicator
------------------------------------------------------------------------- */

function PipelineIndicator({
  stages,
  activeStage,
  progress,
}: {
  stages: Stage[];
  activeStage: number;
  progress: MotionValue<number>;
}) {
  return (
    <div className="mt-10 lg:mt-12">
      <div className="relative h-px w-full bg-cream/15">
        <motion.div
          style={{ scaleX: progress }}
          className="absolute inset-y-0 left-0 w-full origin-left bg-cream/70"
        />
      </div>
      <div className="mt-4 flex items-center justify-between">
        {stages.map((stage, i) => (
          <div key={stage.id} className="flex flex-col items-center gap-1">
            <span
              className={cn(
                "font-mono text-[0.6875rem] tabular-nums transition-colors duration-300",
                i === activeStage ? "text-cream" : i < activeStage ? "text-cream/55" : "text-cream/25",
              )}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
          </div>
        ))}
      </div>
      <div className="relative mt-2 h-4 text-center">
        <AnimatePresence>
          <motion.p
            key={activeStage}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-x-0 font-mono text-[0.6875rem] uppercase tracking-wide text-cream/60"
          >
            {stages[activeStage].label}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
   Mobile / reduced-motion fallback — plain stacked sequence, no pinning,
   no scroll-scrub, no scroll-triggered reveal. Reuses the same per-stage
   visual components above so the two experiences never drift apart in
   content — this one just renders every stage in place immediately, vs.
   scroll-scrubbed above.
------------------------------------------------------------------------- */

function MobileStages({
  run,
  persona,
  finding,
  className,
}: {
  run: DemoRun;
  persona: Persona;
  finding: Finding;
  className?: string;
}) {
  // Crawl's outline reveal takes a MotionValue driven by real scroll
  // progress on desktop; here there is no scroll-scrub to drive it, so
  // a constant "fully revealed" value stands in — the outlines just
  // appear already drawn when the block scrolls into view instead of
  // staggering in, which is the right simplification for a
  // non-scroll-jacked fallback.
  const staticProgress = useMotionValue(1);

  return (
    <div className={cn("py-16", className)}>
      <div className="container">
        <p className="font-mono text-micro uppercase tracking-wide text-cream/50">How it works</p>
        <h2 className="mt-3 font-hero text-d2 text-cream">Seven stages, one ranked report.</h2>
        <p className="mt-3 max-w-[54ch] text-sm leading-relaxed text-cream/60">
          Every check runs this pipeline. Scroll to follow one real kind of problem, a button a screen reader cannot name, from the first look to the report.
        </p>

        <ol className="mt-12 space-y-14">
          {STAGES.map((stage, i) => (
            <li key={stage.id}>
              <span className="font-mono text-[0.6875rem] uppercase tracking-wide text-cream/40">
                Stage {String(i + 1).padStart(2, "0")} / 07
              </span>
              <h3 className="mt-2 font-display text-xl font-bold tracking-tight text-cream">{stage.label}</h3>
              <p className="mt-2 max-w-[48ch] text-sm leading-relaxed text-cream/65">{stage.description}</p>
              <div className="mt-6 flex justify-center">
                <StageVisual index={i} run={run} persona={persona} finding={finding} local={staticProgress} />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

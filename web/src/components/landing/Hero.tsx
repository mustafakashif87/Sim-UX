import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, AudioLines, Globe, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SeverityTag } from "@/components/SeverityTag";
import { PersonaIcon } from "@/components/PersonaIcon";
import { SignupMock } from "./SignupMock";
import { containerVariants, itemVariants, transition } from "@/lib/motion";
import { cn } from "@/lib/utils";

// One real limit per persona SimUX actually runs (docs/persona-catalogue.md),
// not invented marketing copy — each phrase is grounded the same way the
// product's own findings are. Order mixes human/condition personas rather
// than grouping them, so the rhythm doesn't telegraph a pattern.
// Kept short enough (<=19 characters) to never wrap to a second line at
// any width this heading renders at — "remember the last step." and
// "wait for a slow page." used to run long enough to wrap, which grew
// the heading's own height on just those two words and jittered
// everything below it downward as the cycle passed them.
const PROBLEMS = [
  "see your screen.",
  "use a mouse.",
  "read small text.",
  "remember a step.",
  "handle a slow page.",
  "stay focused.",
  "tap a small target.",
  "read a hard word.",
];
const PROBLEMS_SR =
  "Some users can't see your screen, use a mouse, read small text, remember a step, " +
  "handle a slow page, stay focused, tap a small target, or read a hard word.";

/** "Some users can't" stays put; what follows cycles through real persona
 *  limits (screen reader, keyboard-only, low vision, memoryless, slow
 *  connection, interrupted, touch-imprecise, low-literacy) instead of
 *  naming just one. Screen readers get the full list once, written out
 *  plainly (`sr-only`) — the rotating word itself is `aria-hidden`, since
 *  a live region re-announcing every ~2s would be exactly the kind of
 *  friction this product exists to catch. */
function ProblemCycle() {
  const reduce = useReducedMotion() ?? false;
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const timer = setInterval(() => setI((n) => (n + 1) % PROBLEMS.length), 2200);
    return () => clearInterval(timer);
  }, [reduce]);
  return (
    <span className="relative inline-block">
      <span className="sr-only">{PROBLEMS_SR}</span>
      {/* text-d1's own line-height (0.94, tight by design for the big
          headline) is shorter than descenders need — "stay", "tap" were
          getting their y/p clipped by this span's own overflow-hidden.
          leading-[1.3] + pb gives the glyphs room without touching the
          heading's other line. */}
      {/* whitespace-nowrap: a second guarantee (on top of keeping every
          phrase short) that this line can never wrap to a second line
          and grow the heading's height mid-cycle, whatever the exact
          pixel width of a given word turns out to be. */}
      <span
        aria-hidden="true"
        className="relative inline-block overflow-hidden whitespace-nowrap pb-[0.1em] align-bottom leading-[1.3] text-accent"
      >
        <AnimatePresence initial={false}>
          <motion.span
            key={reduce ? "static" : i}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16, position: "absolute" }}
            transition={transition(0.4)}
            className="inline-block"
          >
            {PROBLEMS[reduce ? 0 : i]}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}

const CTA_SIZE = "h-16 px-9 text-lg";

/**
 * Says what SimUX is in one read, and shows it: a screen-reader persona
 * fills in a sign-up form in a browser window (the report's live view, in
 * miniature), the blue outline on the element it acts on, and the run ends
 * in the kind of finding a real report gives. An illustration, labelled so.
 */
export function Hero() {
  return (
    <section className="relative overflow-hidden pb-20 pt-14 md:pb-28 md:pt-20">
      <div className="container">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <motion.div variants={containerVariants} initial="hidden" animate="visible" className="lg:col-span-7">
            <motion.p variants={itemVariants} className="eyebrow-sans">
              Usability and accessibility testing with simulated users
            </motion.p>

            <motion.h1 variants={itemVariants} className="mt-5 max-w-[20ch] text-d1 font-hero">
              Some users can&rsquo;t
              <br />
              <ProblemCycle />
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="mt-6 max-w-[48ch] text-lg leading-relaxed text-ink-2"
            >
              Restricted AI personas try real tasks on your product — every finding grounded in
              WCAG 2.2 or Nielsen, never invented.
            </motion.p>

            <motion.div variants={itemVariants} className="mt-9 flex flex-wrap items-center gap-3">
              <Button asChild variant="accent" className={cn("group", CTA_SIZE)}>
                <Link to="/new-run">
                  Test Your Website
                  <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button asChild variant="outline" className={CTA_SIZE}>
                <a href="#check">How it works</a>
              </Button>
            </motion.div>

            <motion.ul variants={itemVariants} className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-2">
              {(
                [
                  [Globe, "Real browser, real tasks"],
                  [AudioLines, "Limits in code, not in the prompt"],
                  [ShieldCheck, "Grounded in WCAG 2.2 and Nielsen"],
                ] as const
              ).map(([Icon, text]) => (
                <li key={text} className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-ink-3" aria-hidden /> {text}
                </li>
              ))}
            </motion.ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={transition(0.8, 0.25)}
            className="lg:col-span-5"
          >
            <LiveCheckDemo />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/** One run, scripted: what the persona thinks, what it touches, what it found. */
const BEATS = [
  { ring: 0, name: "", email: "", thought: "A form. I'll start with my name." },
  { ring: 1, name: "Ada Lovelace", email: "", thought: "Name done. Next field: email address." },
  { ring: 2, name: "Ada Lovelace", email: "ada@example.com", thought: "Now a button… but it has no name I can hear." },
  { ring: undefined, name: "Ada Lovelace", email: "ada@example.com", thought: "I can't tell what this button does. I give up." },
];
const BEAT_MS = 2200;

function LiveCheckDemo() {
  const reduce = useReducedMotion();
  // beats, then the finding; reduced motion shows the finished run
  const [at, setAt] = useState(reduce ? BEATS.length : 0);
  useEffect(() => {
    if (reduce) return;
    const t = setTimeout(() => setAt((v) => (v + 1) % (BEATS.length + 1)), at >= BEATS.length ? BEAT_MS * 2 : BEAT_MS);
    return () => clearTimeout(t);
  }, [at, reduce]);
  const beat = BEATS[Math.min(at, BEATS.length - 1)];
  const found = at >= BEATS.length;

  return (
    <figure className="card-chart overflow-hidden">
      <div className="flex items-center gap-2 border-b border-rule bg-paper-sunk px-3 py-2">
        <span className="flex gap-1" aria-hidden>
          <span className="h-2 w-2 rounded-full bg-ink/20" />
          <span className="h-2 w-2 rounded-full bg-ink/20" />
          <span className="h-2 w-2 rounded-full bg-ink/20" />
        </span>
        <span className="min-w-0 flex-1 truncate rounded-full bg-paper-raised px-2.5 py-0.5 font-mono text-[0.6875rem] text-ink-3">
          yourshop.com/signup
        </span>
        <span className="flex items-center gap-1.5 font-mono text-[0.625rem] uppercase tracking-wide text-ink-3">
          <span className={cn("h-1.5 w-1.5 rounded-full", found ? "bg-ink/30" : "animate-pulse bg-critical")} />
          {found ? "done" : "live"}
        </span>
      </div>

      <div className="relative p-4">
        <SignupMock name={beat.name} email={beat.email} button="→" ring={found ? 2 : beat.ring} />

        {/* One fixed slot below the page: the persona's thought, then the finding. */}
        <div className="mt-3 h-[7.75rem]">
          <AnimatePresence mode="wait" initial={false}>
            {found ? (
              <motion.div
                key="finding"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={transition(0.35)}
                className="rounded-xl border border-ink/10 bg-paper-raised p-3.5 shadow-chart"
              >
                <div className="flex items-center justify-between gap-2">
                  <SeverityTag severity="high" />
                  <span className="font-mono text-[0.625rem] text-ink-3">WCAG 4.1.2 · Nielsen 6</span>
                </div>
                <p className="mt-2 font-display text-sm font-bold leading-snug text-ink">
                  The button has no name a screen reader can read
                </p>
                <p className="mt-1 text-[0.8125rem] leading-snug text-ink-2">
                  <span className="font-semibold text-ink">Change:</span> add aria-label=&ldquo;Create account&rdquo; to the
                  arrow button.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key={beat.thought}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className="flex items-start gap-2.5 pt-1"
              >
                <PersonaIcon id="screen_reader" size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[0.625rem] uppercase tracking-wide text-ink-3">
                    Screen-reader user · step {Math.min(at, BEATS.length - 1) + 1}
                  </p>
                  <p className="text-sm italic leading-snug text-ink-2">&ldquo;{beat.thought}&rdquo;</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <figcaption className="border-t border-rule px-4 py-2 font-mono text-[0.625rem] uppercase tracking-wide text-ink-3">
        An illustration of one persona run
      </figcaption>
    </figure>
  );
}

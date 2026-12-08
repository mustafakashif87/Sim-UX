import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { MessageSquareText, Search } from "lucide-react";
import { SectionHeading } from "@/components/SectionHeading";
import { PersonaIcon, TINT, tintOf } from "@/components/PersonaIcon";
import { PERSONA_GROUPS, PERSONAS, personasIn, type PersonaGroup, type PersonaId } from "@/lib/api";
import { cn } from "@/lib/utils";
import { SignupMock } from "./SignupMock";

/**
 * All fourteen personas in one place: pick one and see the same small
 * sign-up page through its limit. Replaces the two persona sections (the
 * old two-card showcase and the static roster). Each view illustrates the
 * limit the harness enforces (agent/persona.py, docs/persona-catalogue.md);
 * the wording under it is PERSONAS[id].restriction. Until someone picks a
 * persona it steps through them on its own, only while on screen.
 */
export function PersonaExplorer() {
  const groups = Object.keys(PERSONA_GROUPS) as PersonaGroup[];
  const order = groups.flatMap((g) => personasIn(g));
  const [active, setActive] = useState<PersonaId>(order[0]);
  const [touched, setTouched] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduce = useReducedMotion();

  useEffect(() => {
    if (touched || !inView || reduce) return;
    const t = setTimeout(() => setActive(order[(order.indexOf(active) + 1) % order.length]), 4500);
    return () => clearTimeout(t);
  }, [active, touched, inView, reduce, order]);

  const pick = (id: PersonaId) => {
    setTouched(true);
    setActive(id);
  };
  const p = PERSONAS[active];

  return (
    <section id="personas" className="scroll-mt-24 py-20 md:py-28">
      <div className="container">
        <SectionHeading
          eyebrow="Fourteen personas"
          title="Restricted on purpose, not roleplayed."
          lede="Each persona is a limit enforced in code: what it can see, what it can do, what it remembers and the mistakes it makes. Pick one to see the same page through it."
        />
        <div ref={ref} className="mt-14 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-12">
          <div className="space-y-8">
            {groups.map((g) => (
              <div key={g}>
                <p className="font-display text-base font-bold text-ink">{PERSONA_GROUPS[g].title}</p>
                <p className="mt-0.5 text-sm text-ink-3">{PERSONA_GROUPS[g].blurb}</p>
                <div role="tablist" aria-label={PERSONA_GROUPS[g].title} className="mt-4 flex flex-wrap gap-2">
                  {personasIn(g).map((id) => {
                    const on = id === active;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={on}
                        aria-controls="persona-view"
                        onClick={() => pick(id)}
                        className={cn(
                          "flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 font-display text-sm font-semibold transition-[background-color,border-color,transform] duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink",
                          on ? "border-ink bg-ink text-paper-raised" : "border-rule bg-paper-raised text-ink",
                        )}
                      >
                        <PersonaIcon id={id} size="sm" />
                        {PERSONAS[id].name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div
            id="persona-view"
            role="tabpanel"
            aria-live="polite"
            className={cn("relative overflow-hidden rounded-3xl p-5 md:p-6", TINT[tintOf(active)].bg)}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                {/* Fixed tint-ink text — the panel's own bg is always a
                    light pastel, so text sitting directly on it (not inside
                    the nested bg-paper lens box below) must stay dark
                    regardless of which way the page theme flips. */}
                <div className="flex items-center gap-3">
                  <PersonaIcon id={active} size="lg" />
                  <div>
                    <p className={cn("font-mono text-[0.6875rem] uppercase tracking-wide opacity-70", TINT[tintOf(active)].ink)}>
                      {p.code} · {p.axis}
                    </p>
                    <p className={cn("font-display text-xl font-bold tracking-tight", TINT[tintOf(active)].ink)}>{p.name}</p>
                  </div>
                </div>
                <div className="relative mt-5 h-[19rem] overflow-hidden rounded-2xl bg-paper/70 p-4">
                  <Lens id={active} />
                </div>
                <div className="mt-4 min-h-[9.5rem] space-y-2.5">
                  <p className={cn("flex gap-2 font-body text-[0.9375rem] italic leading-snug", TINT[tintOf(active)].ink)}>
                    <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 opacity-70" aria-hidden />
                    &ldquo;{DETAIL[active].thought}&rdquo;
                  </p>
                  <p className={cn("text-[0.9375rem] leading-relaxed opacity-85", TINT[tintOf(active)].ink)}>
                    <span className={cn("font-display font-semibold opacity-100", TINT[tintOf(active)].ink)}>The limit: </span>
                    {p.restriction}
                  </p>
                  <p className={cn("flex gap-2 text-[0.9375rem] leading-relaxed opacity-85", TINT[tintOf(active)].ink)}>
                    <Search className="mt-1 h-4 w-4 shrink-0 opacity-70" aria-hidden />
                    <span>
                      <span className={cn("font-display font-semibold opacity-100", TINT[tintOf(active)].ink)}>It catches: </span>
                      {DETAIL[active].catches}
                    </span>
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---- what each persona says, and what it catches (grounding/signal_map.yaml, by source) ---- */

const DETAIL: Record<PersonaId, { thought: string; catches: string }> = {
  error_prone: {
    thought: "I typed it and pressed it. Why are there two orders?",
    catches: "errors that do not say what went wrong or how to fix it, data lost on an error, double submissions, deletes with no confirm, no way back.",
  },
  memoryless: {
    thought: "What code? It is not on this page.",
    catches: "pages that make you remember something from an earlier step, losing your place, no sign of how far along you are.",
  },
  low_literacy: {
    thought: "I can't tell what this is asking me to do.",
    catches: "labels and instructions in words most readers do not know, and pages in the wrong language.",
  },
  screen_reader: {
    thought: "A button… but what does it do?",
    catches: "buttons with no name, images that carry information, pages with no headings, fake buttons, updates that are never announced.",
  },
  keyboard_only: {
    thought: "Where is the focus now? I can't see it.",
    catches: "focus you cannot see, focus that jumps around, controls Tab cannot reach, and keyboard traps.",
  },
  touch_imprecise: {
    thought: "I tapped the button. Why did something else open?",
    catches: "targets too small or too close together, and taps that do damage when they miss.",
  },
  low_vision_zoom: {
    thought: "Half the form is off the side of the screen.",
    catches: "pages that do not reflow when zoomed, clipped text, and focus hidden behind sticky bars.",
  },
  skimmer: {
    thought: "Where do I click? I'm not reading all that.",
    catches: "key information buried in text, the main button below the fold, and headings that say nothing.",
  },
  interrupted: {
    thought: "I was halfway through. Where did it all go?",
    catches: "timeouts with no warning, work lost on a timeout or reload, and no cue for where you left off.",
  },
  slow_network: {
    thought: "Did that work? I'll press it again.",
    catches: "no loading feedback, and network failures the page never mentions.",
  },
  help_seeker: {
    thought: "I'm stuck. Is there any help on this page?",
    catches: "help that cannot be reached from where you are stuck, or that moves from page to page.",
  },
  habitual: {
    thought: "The button was right here last time.",
    catches: "the same thing named or placed differently across pages, and clicks that land on something new.",
  },
  power_user: {
    thought: "Enter should submit this. Why doesn't it?",
    catches: "Enter that does not submit, no way to act on many items at once, and flows with more steps than they need.",
  },
  older_adult: {
    thought: "Everything is slower, bigger, and I keep missing.",
    catches: "the problems that pile up when several limits meet: small targets at large text, slow pages, content off screen.",
  },
};

/* ---- what each persona meets on the same page ---- */

const Unknown = () => <span className="rounded bg-amber px-1 font-mono text-[0.6875rem] text-amber-ink">[unknown]</span>;
const Note = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn("absolute rounded-full bg-ink px-2.5 py-1 font-mono text-[0.625rem] text-paper-raised shadow-chart", className)}>
    {children}
  </span>
);

/** Steps through 0..n-1 while mounted (one persona's view). */
function useTick(n: number, ms: number) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), ms);
    return () => clearInterval(t);
  }, [n, ms, reduce]);
  return i;
}

const READ = [
  ['link', '"Help"'],
  ["heading", '"Create your account"'],
  ["text", '"Join to track your orders…"'],
  ["textbox", '"Full name"'],
  ["textbox", '"Email address"'],
  ["button", '"Create account"'],
];

function ScreenReaderLens() {
  const at = useTick(READ.length, 900);
  return (
    <ol className="space-y-1.5 font-mono text-[0.8125rem]">
      {READ.map(([role, name], i) => (
        <li
          key={i}
          className={cn(
            "flex gap-2 rounded-md px-2 py-1 transition-colors duration-300",
            i === at ? "bg-ink text-paper-raised" : "text-ink-2",
          )}
        >
          <span className={i === at ? "text-paper-raised/60" : "text-ink-3"}>{role}</span>
          {name}
        </li>
      ))}
      <li className="px-2 pt-2 font-body text-[0.75rem] italic text-ink-3">No screenshot, no layout: only this list, in reading order.</li>
    </ol>
  );
}

function KeyboardLens() {
  const at = useTick(4, 1000);
  return (
    <>
      <SignupMock focus={[3, 0, 1, 2][at]} />
      <Note className="bottom-3 right-3">Tab ⇥</Note>
    </>
  );
}

function TapLens({ zoom = false }: { zoom?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <>
      <div className={cn(zoom && "origin-top-left scale-[1.45]")}>
        <SignupMock name="Ada Lovelace" email="ada@example.com" />
      </div>
      {!reduce && !zoom && (
        <motion.span
          aria-hidden
          className="absolute h-6 w-6 rounded-full border-2 border-ink/70 bg-ink/15"
          initial={{ left: "70%", top: "20%" }}
          animate={{ left: ["70%", "47%", "47%", "18%", "18%"], top: ["20%", "84%", "84%", "84%", "84%"] }}
          transition={{ duration: 3.2, times: [0, 0.35, 0.55, 0.8, 1], repeat: Infinity, repeatDelay: 0.6 }}
        />
      )}
      <Note className="bottom-3 right-3">{zoom ? "large text · slow · taps miss" : "tap lands beside the button"}</Note>
    </>
  );
}

function MemorylessLens() {
  const at = useTick(2, 2400);
  const chip = (n: number, on: boolean, gone: boolean) => (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 transition-colors duration-300",
        on ? "bg-ink text-paper-raised" : "border border-dashed border-ink/25 text-ink-3",
        gone && "line-through",
      )}
    >
      step {n}
      {on && ": now"}
    </span>
  );
  return (
    <>
      <div className="mb-2 flex gap-1.5 font-mono text-[0.625rem]">
        {chip(1, at === 0, at === 1)}
        {chip(2, at === 1, false)}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={at}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.25 }}
          className="rounded-lg border border-ink/10 bg-paper-raised p-4 text-ink"
        >
          <span className="font-display text-[0.8125rem] font-bold">SimShop</span>
          {at === 0 ? (
            <>
              <p className="mt-3 font-display text-base font-bold">Check your email</p>
              <p className="mt-1 text-[0.75rem] text-ink-2">We sent you a code. Your code is:</p>
              <p className="mt-3 font-mono text-2xl tracking-[0.3em]">4821</p>
              <div className="mt-4 inline-flex h-8 items-center rounded-md bg-ink px-3 font-display text-[0.75rem] font-semibold text-paper-raised">
                Continue
              </div>
            </>
          ) : (
            <>
              <p className="mt-3 font-display text-base font-bold">Enter your code</p>
              <p className="mt-1 text-[0.75rem] text-ink-2">Type the code from the previous page.</p>
              <div className="mt-3 h-8 w-32 rounded border border-ink/25 shadow-[0_0_0_2px_hsl(212_90%_52%),0_0_0_5px_hsl(212_90%_52%/0.2)]" />
              <div className="mt-4 inline-flex h-8 items-center rounded-md bg-ink px-3 font-display text-[0.75rem] font-semibold text-paper-raised">
                Verify
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
      <Note className="bottom-3 right-3">{at === 0 ? "sees the code…" : "…then forgets it"}</Note>
    </>
  );
}

function Lens({ id }: { id: PersonaId }) {
  switch (id) {
    case "error_prone":
      return (
        <>
          <SignupMock
            name="Ada Lovelace"
            email={
              <>
                ada@ex<span className="rounded bg-pink px-0.5 text-pink-ink">ma</span>ple.com
              </>
            }
            ring={2}
          />
          <Note className="bottom-3 right-3">typo · pressed twice</Note>
        </>
      );
    case "memoryless":
      return <MemorylessLens />;
    case "low_literacy":
      return (
        <SignupMock
          para={
            <>
              Join to track your orders and <Unknown /> <Unknown /> purchases.
            </>
          }
        />
      );
    case "screen_reader":
      return <ScreenReaderLens />;
    case "keyboard_only":
      return <KeyboardLens />;
    case "touch_imprecise":
      return <TapLens />;
    case "low_vision_zoom":
      return (
        <>
          <div className="origin-top-left scale-[2]">
            <SignupMock />
          </div>
          <Note className="bottom-3 right-3">text twice the size · cut off</Note>
        </>
      );
    case "skimmer":
      return (
        <>
          <SignupMock para="Join to track your orders and save your…" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 top-[58%] border-t-2 border-dashed border-ink/30 bg-paper/80" />
          <Note className="bottom-3 right-3">reads above the fold only</Note>
        </>
      );
    case "interrupted":
      return (
        <>
          <SignupMock />
          <div className="absolute inset-0 grid place-items-center bg-paper/60">
            <span className="rounded-full bg-ink px-3 py-1.5 font-mono text-[0.6875rem] text-paper-raised">15 minutes later · page reloaded, form empty</span>
          </div>
        </>
      );
    case "slow_network":
      return (
        <>
          <SignupMock
            name="Ada Lovelace"
            email="ada@example.com"
            ring={2}
          />
          <Note className="bottom-3 right-3">pressed · 3 s, nothing on screen changes</Note>
        </>
      );
    case "help_seeker":
      return (
        <>
          <SignupMock ring={3} dim />
          <Note className="bottom-3 right-3">stuck: looks for help</Note>
        </>
      );
    case "habitual":
      return (
        <>
          <SignupMock name="Ada Lovelace" email="ada@example.com" />
          <span aria-hidden className="absolute bottom-[14%] right-[12%] h-9 w-28 rounded-md border-2 border-dashed border-ink/40" />
          <Note className="bottom-3 left-3">clicks where the button was last time</Note>
        </>
      );
    case "power_user":
      return (
        <>
          <SignupMock name="Ada Lovelace" email="ada@example.com" focus={1} />
          <div className="absolute bottom-3 left-4 right-4 flex items-center gap-3">
            <span className="rounded-md border border-ink/30 bg-paper-raised px-2 py-0.5 font-mono text-[0.6875rem] shadow-[0_2px_0_hsl(var(--ink)/0.3)]">Enter ↵</span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
              <span className="block h-full w-3/4 rounded-full bg-ink" />
            </span>
            <span className="font-mono text-[0.625rem] text-ink-3">steps left</span>
          </div>
        </>
      );
    case "older_adult":
      return <TapLens zoom />;
    default:
      return null;
  }
}

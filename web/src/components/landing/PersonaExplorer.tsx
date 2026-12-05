import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { LoaderCircle } from "lucide-react";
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
    <section id="personas" className="scroll-mt-24 border-t border-rule py-20 md:py-28">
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
                <div className="flex items-center gap-3">
                  <PersonaIcon id={active} size="lg" />
                  <div>
                    <p className="font-mono text-[0.6875rem] uppercase tracking-wide text-ink-3">
                      {p.code} · {p.axis}
                    </p>
                    <p className="font-display text-xl font-bold tracking-tight text-ink">{p.name}</p>
                  </div>
                </div>
                <div className="relative mt-5 h-[19rem] overflow-hidden rounded-2xl bg-paper/70 p-4">
                  <Lens id={active} />
                </div>
                <p className="mt-4 text-[0.9375rem] leading-relaxed text-ink-2">{p.restriction}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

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
      return (
        <>
          <div className="mb-2 flex gap-1.5 font-mono text-[0.625rem]">
            <span className="rounded-full border border-dashed border-ink/25 px-2 py-0.5 text-ink-3 line-through">step 1</span>
            <span className="rounded-full border border-dashed border-ink/25 px-2 py-0.5 text-ink-3 line-through">step 2</span>
            <span className="rounded-full bg-ink px-2 py-0.5 text-paper-raised">step 3: now</span>
          </div>
          <SignupMock name="Ada Lovelace" ring={1} />
          <Note className="bottom-3 right-3">earlier steps: forgotten</Note>
        </>
      );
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
            button={
              <span className="flex items-center gap-1.5">
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden /> Create account
              </span>
            }
          />
          <Note className="bottom-3 right-3">no sign it is working · presses again</Note>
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

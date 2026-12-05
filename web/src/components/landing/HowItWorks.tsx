import { motion } from "motion/react";
import { Eye, Brain, MousePointerClick, ShieldCheck, Quote } from "lucide-react";
import { containerVariants, itemVariants } from "@/lib/motion";

/**
 * How one persona run works: the real loop in agent/loop.py, step by step,
 * with what the model is actually given (an accessibility tree, never a
 * screenshot) and what it may answer. Replaces the scroll-pinned
 * PipelineStages, which narrated an unbuilt fix-and-verify pipeline. Static
 * apart from one reveal, so nothing runs while the page scrolls.
 */

const STEPS = [
  {
    icon: Eye,
    name: "Look",
    text: "The persona gets the page as an accessibility tree, cut down by its limit: a screen reader gets no visuals, a zoomed screen shows less.",
  },
  {
    icon: Brain,
    name: "Think",
    text: "A model picks one action from the few this persona may take. It never sees a screenshot and cannot declare success.",
  },
  {
    icon: MousePointerClick,
    name: "Act",
    text: "The harness does it in a real Chromium and adds the persona's slips: a typo, a mis-tap, a double click, a forgotten field.",
  },
  {
    icon: ShieldCheck,
    name: "Check",
    text: "The harness decides if the task succeeded. Detectors read the logs, not the model's story, for 49 signals of friction.",
  },
  {
    icon: Quote,
    name: "Ground",
    text: "Each finding maps to WCAG 2.2 and Nielsen. A quote counts only if it matches the source word for word.",
  },
];

const TREE = [
  ['heading', '"Create account"', ""],
  ["textbox", '"Full name"', "e5"],
  ["textbox", '"Email address"', "e7"],
  ["button", '"Create account"', "e9"],
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 bg-ink py-20 text-paper md:py-28">
      <div className="container">
        <p className="font-mono text-micro uppercase tracking-wide text-paper/50">How it works</p>
        <h2 className="mt-3 max-w-[22ch] font-hero text-d2 text-paper">One loop, run until the task is done or given up.</h2>
        <p className="mt-4 max-w-[60ch] text-[0.9375rem] leading-relaxed text-paper/65">
          Every persona runs the same loop. What differs is what it may see, do and remember, and the
          mistakes it makes. Those limits live in code, so they hold whatever the model would prefer.
        </p>

        <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16">
          <motion.ol
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-15% 0px" }}
            className="relative space-y-7"
          >
            <span aria-hidden className="absolute bottom-3 left-[1.1875rem] top-3 w-px bg-paper/15" />
            {STEPS.map(({ icon: Icon, name, text }, i) => (
              <motion.li key={name} variants={itemVariants} className="relative flex gap-5">
                <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full border border-paper/20 bg-ink">
                  <Icon className="h-[1.125rem] w-[1.125rem] text-paper/85" strokeWidth={1.75} aria-hidden />
                </span>
                <div className="pt-1.5">
                  <p className="font-display text-lg font-bold tracking-tight text-paper">
                    <span className="mr-2 font-mono text-[0.75rem] font-normal text-paper/40">0{i + 1}</span>
                    {name}
                  </p>
                  <p className="mt-1 max-w-[58ch] text-[0.9375rem] leading-relaxed text-paper/65">{text}</p>
                </div>
              </motion.li>
            ))}
          </motion.ol>

          <div className="space-y-4 self-center">
            <figure className="rounded-xl border border-paper/12 bg-paper/[0.04] p-5">
              <figcaption className="font-mono text-[0.6875rem] uppercase tracking-wide text-paper/45">
                What the model is given
              </figcaption>
              <ul className="mt-3 space-y-1.5 font-mono text-[0.8125rem]">
                {TREE.map(([role, name, ref]) => (
                  <li key={role + name} className="flex gap-2">
                    <span className="text-paper/50">{role}</span>
                    <span className="text-paper/90">{name}</span>
                    {ref && <span className="ml-auto rounded bg-paper/10 px-1.5 text-[0.6875rem] text-paper/60">{ref}</span>}
                  </li>
                ))}
              </ul>
            </figure>
            <figure className="rounded-xl border border-paper/12 bg-paper/[0.04] p-5">
              <figcaption className="font-mono text-[0.6875rem] uppercase tracking-wide text-paper/45">
                What it may answer
              </figcaption>
              <pre className="mt-3 whitespace-pre-wrap font-mono text-[0.8125rem] leading-relaxed text-paper/90">
                {'{ "action": "click", "ref": "e9",\n  "thought": "Both fields are filled, so I\'ll create the account." }'}
              </pre>
            </figure>
            <p className="px-1 text-sm leading-relaxed text-paper/55">
              An illustration of one step; a real report lists every step like this, with the slip the
              harness added and what the page did.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

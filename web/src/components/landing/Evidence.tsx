import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { SectionHeading } from "@/components/SectionHeading";
import { containerVariants, itemVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Why the personas' limits matter, in the evaluation's own numbers. Typed in
 * from evaluation/2026-12-05-statistics/summary.md, 2026-12-05-ablation and
 * 2026-12-05-w3c-bad/summary.md (as Results.tsx's stat boxes are).
 */
const FACTS = [
  {
    value: "25 of 36",
    claim: "bugs found by a persona that the same model with no limits missed",
    tint: "bg-lav",
  },
  {
    value: "7 of 7",
    claim: "findings vanish when the one coded limit behind each is switched off",
    tint: "bg-pink",
  },
  {
    value: "1 in 180",
    claim: "runs on a clean page raised a finding at all",
    tint: "bg-sage",
  },
  {
    value: "95%",
    claim: "of results come out the same on all five seeds",
    tint: "bg-amber",
  },
  {
    value: "22 of 110",
    claim: "of W3C's own failures on its demo site found by the rule scan, with no false alarms (axe-core alone: 18)",
    tint: "bg-blue",
  },
];

export function Evidence() {
  return (
    <section id="evidence" className="scroll-mt-24 border-t border-rule py-20 md:py-28">
      <div className="container">
        <SectionHeading
          eyebrow="Evidence"
          title="The limits do the work, not the prompt."
          lede="Every persona and the no-limits baseline get the same model and the same prompt. So when a persona finds a bug the baseline misses, the limit found it. We checked that twice: by switching each limit off, and on pages built without the bug."
        />
        <motion.ul
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-10% 0px" }}
          className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-6"
        >
          {FACTS.map((f, i) => (
            <motion.li
              key={f.value}
              variants={itemVariants}
              className={cn(
                "flex flex-col justify-between rounded-3xl p-6",
                f.tint,
                i < 2 ? "lg:col-span-3" : "lg:col-span-2",
              )}
            >
              <p className="font-hero text-[2.75rem] leading-none text-ink md:text-[3.25rem]">{f.value}</p>
              <p className="mt-6 max-w-[36ch] text-[0.9375rem] leading-relaxed text-ink-2">{f.claim}</p>
            </motion.li>
          ))}
        </motion.ul>
        <Link
          to="/results"
          className="mt-8 inline-block font-mono text-[0.75rem] uppercase tracking-wide text-ink-3 underline decoration-rule underline-offset-4 hover:text-ink"
        >
          Every bug, every system →
        </Link>
      </div>
    </section>
  );
}

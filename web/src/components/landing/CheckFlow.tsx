import { Link } from "react-router-dom";
import { ArrowRight, Compass, FileCode2, ListChecks, Target } from "lucide-react";
import { SectionHeading } from "@/components/SectionHeading";
import { Button } from "@/components/ui/button";
import { NIELSEN } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * How a check works, in the order the user does it: add a page, choose
 * the checks, read one report. The report sketch on the right is an
 * illustration of the real report's layout (pages/Report.tsx), labelled
 * as such: no numbers on it come from a run.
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
  return (
    <section id="check" className="scroll-mt-24 border-t border-rule py-20 md:py-28">
      <div className="container">
        <SectionHeading
          eyebrow="How a check works"
          title="Add a page. Choose who checks it. Read one report."
          lede="Paste your HTML, upload a file or give a web address. Pick any mix of the three checks and up to four personas. SimUX runs them in a real browser and puts every result in one report, mapped to the rule each problem breaks."
        />

        <div className="mt-14 grid gap-10 lg:grid-cols-2 lg:gap-16">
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
                    <li key={title} className="card-chart flex gap-3 p-4">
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
                <h3 className="font-display text-lg font-bold text-ink">One report</h3>
                <p className="mt-1 text-ink-2">
                  Every problem on a board of Nielsen&apos;s 10 heuristics and WCAG&apos;s 4 principles, each
                  persona&apos;s journey step by step, and for each problem what to change.
                </p>
              </div>
            </li>
            <Button asChild size="lg" className="group">
              <Link to="/new-run">
                Check a page
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </Button>
          </ol>

          <figure className="card-chart-lg self-start p-6" aria-label="Sketch of a report">
            <p className="font-mono text-[0.6875rem] uppercase tracking-wide text-ink-3">
              Illustration of the report layout
            </p>
            <p className="mt-4 font-display text-sm font-bold text-ink">Nielsen&apos;s 10 heuristics</p>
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
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink font-mono text-sm text-paper-raised">
      {n}
    </span>
  );
}

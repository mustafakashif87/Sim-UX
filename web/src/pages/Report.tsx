import { useEffect, useState, type ReactNode } from "react";
import { LiveBrowser } from "@/components/LiveBrowser";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  Check,
  CircleCheck,
  Download,
  FileText,
  LoaderCircle,
  Printer,
  MessageSquareText,
  ShieldCheck,
  Target,
  TriangleAlert,
} from "lucide-react";
import { SiteNav } from "@/components/SiteNav";
import { Footer } from "@/components/Footer";
import { Findings } from "@/components/FindingList";
import { SeverityTag } from "@/components/SeverityTag";
import { PersonaIcon, TINT, type Tint } from "@/components/PersonaIcon";
import { InfoTip, Tip } from "@/components/Tip";
import { useOptions, useRuns } from "@/hooks/useRun";
import {
  ENDED,
  NIELSEN,
  PERSONA_GROUPS,
  PERSONAS,
  WCAG_PRINCIPLES,
  severityTag,
  type Action,
  type Finding,
  type PersonaId,
  type RunSnapshot,
  type RunStatus,
  type ScanResult,
  type ScannedPage,
  type StepRecord,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import { transition } from "@/lib/motion";
import { download, fileStem, markdownToHtml, toMarkdown, type ReportData } from "@/lib/reportExport";

/**
 * One check, several runs: the rule scan and every persona run started
 * together from New check, read side by side. While they run, a live panel
 * shows what each is doing (the persona's latest thought and action, the
 * pages the scan has finished). Then: problems by who found them, a board
 * of the rules they break, each persona's journey, the scan's pages, and
 * every finding. Runs are polled until all end.
 */

type Level = "high" | "medium" | "low";
interface Issue {
  criterion: string;
  level: Level;
  source: string; // "Rule scan" or a persona's name
}

const LEVELS: Level[] = ["high", "medium", "low"];
const RANK: Record<Level, number> = { high: 3, medium: 2, low: 1 };
const IMPACT: Record<string, Level> = { critical: "high", serious: "high", moderate: "medium", minor: "low" };
const FILL: Record<Level, string> = { high: "bg-critical", medium: "bg-caution", low: "bg-minor" };
const LEVEL_NAME: Record<Level, string> = { high: "High", medium: "Medium", low: "Low" };

// The perturbation names agent/perturb.py logs, in plain words.
const MISTAKE: Record<string, string> = {
  typo: "typo",
  skip_field: "skipped a field",
  double_submit: "pressed twice",
  back_press: "hit Back by mistake",
  mis_tap: "missed the target",
  capture: "focus trapped",
  impatient_retry: "pressed again, impatient",
};

export default function Report() {
  const [params] = useSearchParams();
  const note = (useLocation().state as { note?: string } | null)?.note;
  const ids = (params.get("runs") ?? "").split(",").filter(Boolean);
  const { runs, errors } = useRuns(ids);
  const { options } = useOptions();

  const loaded = ids.map((id) => runs[id]).filter((r): r is RunSnapshot => Boolean(r));
  const scans = loaded.filter(isScan);
  const personaRuns = loaded.filter((r) => !isScan(r));
  const endedCount = loaded.filter((r) => ENDED.has(r.status)).length + Object.keys(errors).length;
  const allEnded = ids.length > 0 && endedCount === ids.length;
  const issues = collectIssues(loaded);
  const findings = personaRuns.flatMap((r) => r.findings).sort((a, b) => b.severity - a.severity);
  const page = loaded[0] ? pageOf(loaded[0]) : "…";
  const taskRuns = personaRuns.filter((r) => mode(r) === "task");
  const finishedTask = taskRuns.filter((r) => r.status === "succeeded").length;
  const maxSteps = (id: string) => options?.personas.find((p) => p.id === id)?.max_steps ?? 15;

  return (
    <>
      <div className="print:hidden">
        <SiteNav variant="app" />
      </div>
      <main>
        <div className="container hidden pt-6 print:block">
          <p className="font-display text-sm text-ink-2">SimUX report</p>
          <h1 className="font-hero text-d2 text-ink">{page}</h1>
        </div>
        {/* Fixed navy/cream (forest + cream, not paper/ink which now flip
            with the page theme) — this band was always meant to read as
            dark chrome regardless of theme, same reasoning as the nav/footer. */}
        <section className="relative isolate overflow-hidden bg-forest pb-14 pt-14 text-cream print:hidden md:pt-20">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -right-32 -top-40 h-[30rem] w-[30rem] bg-[radial-gradient(closest-side,hsl(var(--sage))_35%,transparent)] opacity-[0.12]" />
            <div className="absolute -left-40 bottom-0 h-[24rem] w-[24rem] bg-[radial-gradient(closest-side,hsl(var(--lav))_35%,transparent)] opacity-[0.08]" />
            <div className="absolute inset-0 bg-[radial-gradient(hsl(var(--cream)/0.07)_1px,transparent_1px)] [background-size:22px_22px]" />
          </div>
          <div className="container">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="font-display text-sm font-medium tracking-[0.08em] text-cream/60">
                  Report · {ids.length} {ids.length === 1 ? "check" : "checks"} on
                </p>
                <h1 className="mt-2 break-words font-hero text-d2 text-cream">{page}</h1>
              </div>
              {allEnded && (
                <a
                  href="#results"
                  className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 font-display text-sm font-semibold text-cream transition-transform [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5"
                >
                  See the results <ArrowDown className="h-4 w-4" />
                </a>
              )}
            </div>
            <Progress done={endedCount} total={ids.length} />
            {note && (
              <p role="alert" className="mt-4 rounded-lg border border-caution/60 p-3 text-sm">
                {note}
              </p>
            )}
            {ids.length === 0 && (
              <p className="mt-8 text-cream/80">
                No checks to show.{" "}
                <Link to="/new-run" className="underline">
                  Start a check
                </Link>
                .
              </p>
            )}
            <ul className="mt-8 space-y-3" aria-label="Checks">
              {ids.map((id) => {
                const run = runs[id];
                if (!run)
                  return (
                    <li key={id} className="rounded-2xl border border-cream/10 p-4 font-mono text-sm text-cream/60">
                      {errors[id] ?? "Loading…"}
                    </li>
                  );
                return <Lane key={id} run={run} maxSteps={maxSteps(personaOf(run))} />;
              })}
            </ul>
          </div>
        </section>

        <div id="results" className="container scroll-mt-24 py-14 md:py-20">
          <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              icon={<TriangleAlert className="h-5 w-5" />}
              tint="pink"
              value={issues.length}
              label="problems found"
              tip="Every problem from the scan and the personas, counted once per rule it breaks."
            />
            <Stat
              icon={<Target className="h-5 w-5" />}
              tint="lav"
              value={taskRuns.length ? `${finishedTask}/${taskRuns.length}` : "–"}
              label="tasks completed"
              tip="Persona task runs where the harness saw the goal on screen. The AI cannot claim success itself."
            />
            <Stat
              icon={<ShieldCheck className="h-5 w-5" />}
              tint="blue"
              value={distinct(issues, "WCAG")}
              label="WCAG criteria broken"
              tip="Distinct WCAG 2.2 success criteria hit by at least one problem."
            />
            <Stat
              icon={<CircleCheck className="h-5 w-5" />}
              tint="sage"
              value={`${distinct(issues, "Nielsen")}/10`}
              label="Nielsen heuristics broken"
              tip="Distinct Nielsen heuristics hit by at least one problem."
            />
          </section>

          <SourceChart runs={loaded} />
          <StandardsBoard issues={issues} />

          {personaRuns.length > 0 && (
            <section aria-labelledby="personas-heading" className="mt-16">
              <Heading
                id="personas-heading"
                tip="Each square is one step: grey a normal action, amber a mistake the persona's limit caused, red an action the page broke, green the goal reached. Hover a square for what happened."
              >
                Journeys, side by side
              </Heading>
              <ul className="mt-5 space-y-3">
                {personaRuns.map((r) => (
                  <PersonaRow key={r.run_id} run={r} />
                ))}
              </ul>
            </section>
          )}

          {scans.map((r) => (
            <ScanSection key={r.run_id} scan={r.scan} status={r.status} error={r.error ?? r.meta?.error} />
          ))}

          {personaRuns.length > 0 && allEnded && (
            <div className="mt-6">
              <Findings findings={findings} showPersona heading="What the personas found" />
            </div>
          )}

          {allEnded && loaded.length > 0 && (
            <Downloads
              data={() => ({
                page,
                generated: new Date(),
                totals: {
                  problems: issues.length,
                  tasks: taskRuns.length ? `${finishedTask}/${taskRuns.length}` : "none",
                  wcag: distinct(issues, "WCAG"),
                  nielsen: distinct(issues, "Nielsen"),
                },
                checks: loaded.map((r) => ({
                  name: isScan(r) ? "Rule scan" : nameOf(r),
                  kind: isScan(r) ? "rules, no AI" : mode(r),
                  outcome: summary(r, maxSteps(personaOf(r))).text,
                  status: statusLabel(r),
                })),
                scanPages: scans.flatMap((r) =>
                  (r.scan?.pages ?? []).map((p) => ({
                    url: shown(p.url),
                    title: p.title,
                    error: p.error,
                    items: scanItems(p).map((i) => ({ ...i, level: LEVEL_NAME[i.level] })),
                  })),
                ),
                findings,
                journeys: personaRuns.map((r) => ({ name: nameOf(r), mode: mode(r), steps: r.steps })),
              })}
            />
          )}

          <Link
            to="/new-run"
            className="mt-14 inline-flex print:hidden items-center gap-2 font-display text-sm font-medium text-ink underline decoration-rule underline-offset-4 hover:decoration-ink"
          >
            Start another check <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
      <div className="print:hidden">
        <Footer />
      </div>
    </>
  );
}

/** Save the finished report: Markdown, Word, or PDF through the print dialog. */
function Downloads({ data }: { data: () => ReportData }) {
  const save = (kind: "md" | "doc") => {
    const d = data();
    const md = toMarkdown(d);
    const stem = fileStem(d.page, d.generated);
    if (kind === "md") download(`${stem}.md`, md, "text/markdown;charset=utf-8");
    else download(`${stem}.doc`, markdownToHtml(md, `SimUX report: ${d.page}`), "application/msword");
  };
  const button =
    "inline-flex items-center gap-2 rounded-full border border-rule bg-paper-raised px-4 py-2.5 font-display text-sm font-semibold text-ink transition-[opacity,transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_10px_20px_-14px_hsl(var(--ink)/0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink";
  return (
    <section aria-labelledby="download-heading" className="card-chart-lg mt-16 p-6 print:hidden">
      <Heading id="download-heading" tip="The whole report as a file: summary, every finding with its fix and quotes, the scan's pages and each persona's steps.">
        Download the report
      </Heading>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => window.print()} className={button}>
          <Printer className="h-4 w-4" aria-hidden /> PDF
        </button>
        <button type="button" onClick={() => save("doc")} className={button}>
          <FileText className="h-4 w-4" aria-hidden /> Word (.doc)
        </button>
        <button type="button" onClick={() => save("md")} className={button}>
          <Download className="h-4 w-4" aria-hidden /> Markdown (.md)
        </button>
      </div>
      <p className="mt-3 text-sm text-ink-3">PDF opens your browser&apos;s print dialog: choose &ldquo;Save as PDF&rdquo;.</p>
    </section>
  );
}

const isScan = (r: RunSnapshot) => r.request?.mode === "scan" || r.meta?.mode === "scan";
const mode = (r: RunSnapshot) =>
  r.request?.mode ?? (r.meta?.task === "explore" ? "explore" : (r.meta?.mode ?? "task"));
const personaOf = (r: RunSnapshot) => (r.request?.persona ?? r.meta?.persona ?? "") as string;
const nameOf = (r: RunSnapshot) => PERSONAS[personaOf(r) as PersonaId]?.name ?? personaOf(r);

function pageOf(r: RunSnapshot): string {
  return (
    r.request?.page ??
    r.request?.url ??
    (r.request ? "Your page" : (r.meta?.page?.replace(/\.html$/, "") ?? "…"))
  );
}

function distinct(issues: Issue[], prefix: string): number {
  return new Set(issues.filter((i) => i.criterion.startsWith(prefix)).map((i) => i.criterion)).size;
}

/** Every problem, once per criterion it breaks, from every run. */
function collectIssues(runs: RunSnapshot[]): Issue[] {
  const out: Issue[] = [];
  for (const r of runs) {
    for (const f of r.findings) {
      const source = PERSONAS[f.persona as PersonaId]?.name ?? f.persona;
      for (const c of f.candidate_criteria) out.push({ criterion: c, level: severityTag(f.severity), source });
    }
    for (const p of r.scan?.pages ?? [])
      for (const item of scanItems(p))
        for (const c of item.criteria) out.push({ criterion: c, level: item.level, source: "Rule scan" });
  }
  return out;
}

/** A scan problem's level from its severity; scans saved before the API sent
 *  severity fall back to the old mapping. */
function scanLevel(item: { severity?: Finding["severity"] }, fallback: Level): Level {
  return item.severity ? severityTag(item.severity) : fallback;
}

type ScanItemProps = Parameters<typeof ScanItem>[0] & { key: string };

/** Every problem on one scanned page, most severe first (keyboard, then axe-core,
 *  then heuristics within a level). */
function scanItems(p: ScannedPage): ScanItemProps[] {
  const items: ScanItemProps[] = [
    ...(p.keyboard ?? []).map((k) => ({
      key: `k-${k.check}`,
      level: scanLevel(k, "high"),
      criteria: [k.criterion],
      title: k.title,
      elements: k.elements,
      kind: "Keyboard",
    })),
    ...(p.axe ?? []).map((v) => ({
      key: `a-${v.rule}`,
      level: scanLevel(v, IMPACT[v.impact ?? "minor"]),
      criteria: v.criteria,
      title: v.help,
      elements: v.elements,
      count: v.count,
      kind: "axe-core",
      href: v.help_url,
    })),
    ...(p.heuristics ?? []).map((h) => ({
      key: `h-${h.check}`,
      level: scanLevel(h, "medium"),
      criteria: [h.criterion],
      title: h.title,
      fix: h.fix,
      elements: h.elements,
      count: h.count,
      kind: "Heuristic",
    })),
  ];
  return items.sort((a, b) => RANK[b.level] - RANK[a.level]);
}

/** Problems on one scanned page, each counted once (not once per criterion). */
function pageProblems(p: ScannedPage): Level[] {
  return scanItems(p).map((i) => i.level);
}

function worst(levels: Level[]): Level | null {
  return levels.reduce<Level | null>((w, l) => (!w || RANK[l] > RANK[w] ? l : w), null);
}

function describe(a: Action | null): string {
  if (!a) return "nothing reached the page";
  if (a.action === "type") return `type “${a.text ?? ""}”`;
  if (a.action === "press") return `press ${a.key ?? ""}`;
  if (a.action === "give_up") return "gives up";
  return `${a.action}${a.ref ? ` ${a.ref}` : ""}`;
}

// --- live panel ----------------------------------------------------------
// Entirely inside the fixed-navy `bg-forest` report header (see Report's
// return above) — fixed cream/navy throughout, not --paper/--ink, for the
// same reason as the nav/footer: this band stays dark regardless of
// which way the page theme currently flips.

function Progress({ done, total }: { done: number; total: number }) {
  const [seconds, setSeconds] = useState(0);
  const running = total > 0 && done < total;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);
  if (total === 0) return null;
  return (
    <div className="mt-6 max-w-xl" aria-live="polite">
      <div className="flex items-baseline justify-between font-mono text-sm text-cream/70">
        <span>{running ? `Checking… ${done} of ${total} done` : `All ${total} checks done`}</span>
        {running && <span>{seconds}s</span>}
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream/10">
        <motion.div
          className="h-full rounded-full bg-accent"
          initial={false}
          animate={{ width: `${Math.max(4, (done / total) * 100)}%` }}
          transition={transition(0.6)}
        />
      </div>
    </div>
  );
}

const LOOP = ["Look", "Think", "Act", "Check"];

/** The four things the harness does every step; the highlight walks them
 *  while a run is live. It marks the cycle, not the exact moment. */
function LoopStrip() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setI((n) => (n + 1) % LOOP.length), 900);
    return () => clearInterval(timer);
  }, []);
  return (
    <Tip
      wide
      content="Every step: look at the accessibility tree, think (the AI picks an action), act (after the persona's limits apply), check whether the goal is on screen."
    >
      <span tabIndex={0} className="flex gap-1 font-mono text-[0.6875rem] uppercase tracking-wide">
        {LOOP.map((name, n) => (
          <span
            key={name}
            className={cn(
              "rounded px-1.5 py-0.5 transition-colors duration-300",
              n === i ? "bg-accent text-cream" : "text-cream/40",
            )}
          >
            {name}
          </span>
        ))}
      </span>
    </Tip>
  );
}

type Tone = "live" | "good" | "bad" | "muted";
const BAR: Record<Tone, string> = {
  live: "bg-accent",
  good: "bg-sage",
  bad: "bg-critical",
  muted: "bg-cream/40",
};
const BADGE: Record<Tone, string> = {
  live: "bg-accent text-cream",
  good: "bg-sage text-sage-ink",
  bad: "bg-critical text-cream",
  muted: "bg-amber text-amber-ink",
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** What a run did, in one plain sentence, with how full its bar is. */
function summary(run: RunSnapshot, cap: number): { text: string; pct: number; tone: Tone } {
  const k = run.steps.length;
  if (isScan(run)) {
    const pages = run.scan?.pages ?? run.scanned ?? [];
    const max = run.request?.max_pages ?? Math.max(pages.length, 1);
    if (!ENDED.has(run.status))
      return {
        text: pages.length ? `Checked ${plural(pages.length, "page")} so far…` : "Opening the first page…",
        pct: (pages.length / max) * 100,
        tone: "live",
      };
    if (run.status !== "succeeded") return { text: "The scan did not finish", pct: 100, tone: "bad" };
    const n = pages.reduce((sum, p) => sum + pageProblems(p).length, 0);
    return {
      text: `Checked ${plural(pages.length, "page")}: ${n ? plural(n, "problem") : "no problems"}`,
      pct: 100,
      tone: "good",
    };
  }
  const explore = mode(run) === "explore";
  switch (run.status) {
    case "queued":
      return { text: "Waiting for a free browser…", pct: 0, tone: "live" };
    case "running":
      return { text: k ? `Step ${k} of up to ${cap}` : "Opening the page…", pct: (k / cap) * 100, tone: "live" };
    case "succeeded":
      return { text: `Reached the goal in ${plural(k, "step")}`, pct: 100, tone: "good" };
    case "gave_up":
    case "step_cap":
      if (explore) return { text: `Looked around for ${plural(k, "step")}`, pct: 100, tone: "good" };
      return run.status === "gave_up"
        ? { text: `Gave up after ${plural(k, "step")}`, pct: 100, tone: "bad" }
        : { text: `Ran out of steps (${cap}) before the goal`, pct: 100, tone: "bad" };
    case "aborted_provider":
      return { text: `The AI service stopped answering at step ${k}`, pct: 100, tone: "muted" };
    case "crashed":
      return { text: `The run crashed at step ${k}`, pct: 100, tone: "bad" };
    default:
      return { text: "The run could not start", pct: 100, tone: "bad" };
  }
}

/** One row per check: who, what happened in words, a bar, and live detail. */
function Lane({ run, maxSteps }: { run: RunSnapshot; maxSteps: number }) {
  const scan = isScan(run);
  const live = !ENDED.has(run.status);
  const cap = (run.meta as { step_cap?: number } | null)?.step_cap ?? maxSteps;
  const last = run.steps[run.steps.length - 1];
  const error = run.error ?? run.meta?.error;
  const pages = run.scan?.pages ?? run.scanned ?? [];
  const { text, pct, tone } = summary(run, cap);
  // The live browser window: a persona run that is running or has screenshots
  const watch = !scan && (run.status === "running" || (run.frames?.length ?? 0) > 0);
  return (
    <motion.li
      layout
      className={cn(
        "grid gap-4 rounded-3xl border p-4 md:grid-cols-[15rem_minmax(0,1fr)_auto] md:items-start md:p-5",
        live ? "border-cream/25 bg-cream/[0.08]" : "border-cream/10 bg-cream/[0.03]",
      )}
    >
      <div className="flex items-center gap-3">
        <PersonaIcon id={scan ? "scan" : personaOf(run)} size="lg" />
        <div className="min-w-0">
          <p className="font-display text-lg font-bold leading-tight">{scan ? "Rule scan" : nameOf(run).replace(/ (.*)$/, "")}</p>
          <p className="font-mono text-[0.6875rem] uppercase tracking-wide text-cream/55">
            {scan ? "Rules · no AI" : mode(run) === "explore" ? "Explores freely" : "Tries the task"}
          </p>
        </div>
      </div>

      <div className="min-w-0">
        <p className="font-display text-[0.9375rem] font-semibold">{text}</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream/10">
          <motion.div
            className={cn("h-full rounded-full", BAR[tone])}
            initial={false}
            animate={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
            transition={transition(0.5)}
          />
        </div>

        <div className={cn(watch && "mt-3 grid gap-3 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start")}>
        {watch && <LiveBrowser runId={run.run_id} frames={run.frames ?? []} live={live} />}
        {scan ? (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Pages checked">
            <AnimatePresence initial={false}>
              {pages.map((p) => {
                const levels = pageProblems(p);
                const top = worst(levels);
                return (
                  <motion.li
                    key={p.url}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={transition(0.3)}
                    className="flex items-center gap-2 rounded-full bg-cream/10 py-1 pl-3 pr-1 font-mono text-[0.75rem]"
                  >
                    {shown(p.url)}
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold",
                        p.error ? BADGE.muted : top ? PILL[top] : BADGE.good,
                      )}
                    >
                      {p.error ? "error" : levels.length ? plural(levels.length, "problem") : "clean"}
                    </span>
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {live && (
              <li className="flex items-center gap-1.5 rounded-full border border-dashed border-cream/25 px-3 py-1 font-mono text-[0.75rem] text-cream/60">
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden /> next page
              </li>
            )}
          </ul>
        ) : live && run.status === "running" ? (
          <div className={cn("space-y-2", !watch && "mt-3")}>
            <LoopStrip />
            <AnimatePresence mode="popLayout" initial={false}>
              {last && (
                <motion.div
                  key={last.step}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={transition(0.35)}
                  className="rounded-2xl bg-cream/[0.08] p-3"
                >
                  {last.intended_action.thought && (
                    <p className="flex gap-2 text-sm italic text-cream/85">
                      <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-cream/50" aria-hidden />
                      {last.intended_action.thought}
                    </p>
                  )}
                  <p className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[0.75rem]">
                    <span className="rounded-full bg-cream/15 px-2 py-0.5">{describe(last.executed_action)}</span>
                    {last.perturbation && (
                      <span className="rounded-full bg-amber px-2 py-0.5 text-amber-ink">
                        limit: {MISTAKE[last.perturbation] ?? last.perturbation}
                      </span>
                    )}
                    {last.result !== "ok" && (
                      <span className="rounded-full bg-critical px-2 py-0.5 text-cream">{last.result}</span>
                    )}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : !live && error ? (
          <p className="mt-2 line-clamp-2 font-mono text-[0.75rem] text-cream/55">{error}</p>
        ) : !live && last?.intended_action.thought ? (
          <p className="mt-2 line-clamp-1 text-sm italic text-cream/60">
            Last thought: “{last.intended_action.thought}”
          </p>
        ) : null}
        </div>
      </div>

      <span
        className={cn(
          "inline-flex items-center gap-1.5 justify-self-start rounded-full px-3 py-1 font-mono text-[0.75rem] md:justify-self-end",
          BADGE[tone],
        )}
      >
        {live && <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden />}
        {live ? (run.status === "queued" ? "Queued" : "Live") : statusLabel(run)}
      </span>
    </motion.li>
  );
}

const STATUS: Record<RunStatus, string> = {
  queued: "Waiting",
  running: "Running",
  succeeded: "Task done",
  gave_up: "Gave up",
  step_cap: "Out of steps",
  aborted_provider: "AI unavailable",
  crashed: "Crashed",
  failed: "Could not start",
};

function statusLabel(run: RunSnapshot): string {
  if (isScan(run)) return run.status === "succeeded" ? "Done" : STATUS[run.status];
  return mode(run) === "explore" && (run.status === "gave_up" || run.status === "step_cap")
    ? "Explored"
    : STATUS[run.status];
}

// --- results -----------------------------------------------------------------

function Heading({ id, tip, children }: { id: string; tip: string; children: string }) {
  return (
    <h2 id={id} className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
      <span className="mr-1 h-7 w-1 rounded-full bg-green" aria-hidden />
      {children}
      <InfoTip content={tip} />
    </h2>
  );
}

function Stat({ icon, tint, value, label, tip }: { icon: ReactNode; tint: Tint; value: number | string; label: string; tip: string }) {
  return (
    <Tip content={tip} wide>
      <div
        tabIndex={0}
        className="card-chart flex items-center gap-4 p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
      >
        <span className={cn("grid h-12 w-12 place-items-center rounded-2xl", TINT[tint].bg, TINT[tint].ink)}>{icon}</span>
        <span>
          <span className="block font-display text-3xl font-bold leading-none text-ink">{value}</span>
          <span className="mt-1 block text-sm text-ink-2">{label}</span>
        </span>
      </div>
    </Tip>
  );
}

/** Problems by who found them, stacked by severity: one bar per check. */
function SourceChart({ runs }: { runs: RunSnapshot[] }) {
  const rows = runs
    .filter((r) => ENDED.has(r.status))
    .map((r) => ({
      key: r.run_id,
      id: isScan(r) ? "scan" : personaOf(r),
      name: isScan(r) ? "Rule scan" : nameOf(r),
      explore: !isScan(r) && mode(r) === "explore",
      levels: isScan(r) ? (r.scan?.pages ?? []).flatMap(pageProblems) : r.findings.map((f) => severityTag(f.severity)),
    }));
  if (rows.length === 0) return null;
  const max = Math.max(1, ...rows.map((r) => r.levels.length));
  return (
    <section aria-labelledby="sources-heading" className="mt-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Heading
          id="sources-heading"
          tip="How many problems each check found, split by severity. The scan reads pages as they load; personas find what only shows when someone uses them."
        >
          Who found what
        </Heading>
        <ul className="flex gap-4 text-sm text-ink-2" aria-label="Legend">
          {LEVELS.map((l) => (
            <li key={l} className="flex items-center gap-1.5">
              <span className={cn("h-3 w-3 rounded-sm", FILL[l])} aria-hidden /> {LEVEL_NAME[l]}
            </li>
          ))}
        </ul>
      </div>
      <ul className="mt-5 space-y-3" aria-hidden>
        {rows.map((r) => (
          <li key={r.key} className="grid grid-cols-[minmax(9rem,15rem)_1fr_2.5rem] items-center gap-3">
            <span className="flex min-w-0 items-center gap-2 text-sm text-ink">
              <PersonaIcon id={r.id} size="sm" />
              <span className="truncate">
                {r.name}
                {r.explore && <span className="text-ink-3"> · explore</span>}
              </span>
            </span>
            <span className="flex h-6 items-center gap-[2px]">
              {r.levels.length === 0 && <span className="h-6 w-1 rounded-r bg-rule" />}
              {LEVELS.map((l) => {
                const n = r.levels.filter((x) => x === l).length;
                if (!n) return null;
                return (
                  <motion.span
                    key={l}
                    title={`${r.name}: ${n} ${LEVEL_NAME[l].toLowerCase()}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${(n / max) * 100}%` }}
                    transition={transition(0.7)}
                    style={{ minWidth: 6 }}
                    className={cn("block h-full last:rounded-r", FILL[l])}
                  />
                );
              })}
            </span>
            <span className="text-right font-mono text-sm text-ink">{r.levels.length}</span>
          </li>
        ))}
      </ul>
      <table className="sr-only">
        <caption>Problems by check and severity</caption>
        <thead>
          <tr>
            <th>Check</th>
            {LEVELS.map((l) => (
              <th key={l}>{LEVEL_NAME[l]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td>{r.name}</td>
              {LEVELS.map((l) => (
                <td key={l}>{r.levels.filter((x) => x === l).length}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

// Severity pills: solid, with the level named for screen readers and in the legend.
const PILL: Record<Level, string> = {
  high: "bg-critical text-cream",
  medium: "bg-caution text-cream",
  low: "bg-minor text-cream",
};
// Tile colours follow the poster: WCAG principle 1 lavender, 2 pink, 3 sage, 4 amber,
// and each Nielsen heuristic takes the colour of the principle the poster pairs it with.
const PRINCIPLE_TINT: Record<string, Tint> = { "1": "lav", "2": "pink", "3": "sage", "4": "amber" };
const NIELSEN_TINT: Record<string, Tint> = {
  "1": "amber",
  "2": "sage",
  "3": "pink",
  "4": "amber",
  "5": "sage",
  "6": "lav",
  "7": "pink",
  "8": "lav",
  "9": "sage",
  "10": "sage",
};

function tileTip(gist: string, hits: Issue[]) {
  const by = new Map<string, number>();
  hits.forEach((h) => by.set(h.source, (by.get(h.source) ?? 0) + 1));
  return (
    <>
      {gist}
      <span className="mt-1 block text-cream/60">
        {hits.length === 0
          ? "Nothing here hit it: not proof that the page passes."
          : [...by.entries()].map(([s, n]) => `${s} ×${n}`).join(" · ")}
      </span>
    </>
  );
}

function RuleTile({
  code,
  title,
  gist,
  hits,
  tint,
  extra,
}: {
  code: string;
  title: string;
  gist: string;
  hits: Issue[];
  tint: Tint;
  extra?: string;
}) {
  const level = worst(hits.map((h) => h.level));
  return (
    <Tip content={tileTip(gist, hits)} wide>
      <div
        tabIndex={0}
        className={cn(
          "flex h-full min-h-[6.5rem] flex-col rounded-xl border border-ink/[0.06] p-3 transition-[transform,box-shadow,opacity] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink",
          "[@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_12px_24px_-16px_hsl(var(--ink)/0.5)]",
          TINT[tint].bg,
          !level && "opacity-60 hover:opacity-100",
        )}
      >
        <span className={cn("flex items-center justify-between font-mono text-[0.6875rem]", TINT[tint].ink)}>
          {code}
          {level ? (
            <span className={cn("rounded-full px-2 py-0.5 font-display text-sm font-bold leading-none", PILL[level])}>
              {hits.length}
              <span className="sr-only"> problems, worst {LEVEL_NAME[level].toLowerCase()}</span>
            </span>
          ) : (
            <Check className="h-3.5 w-3.5" aria-label="nothing found" />
          )}
        </span>
        <span className="mt-auto pt-2 font-display text-[0.8125rem] font-bold leading-tight text-ink">{title}</span>
        {extra && <span className="mt-1 font-mono text-[0.6875rem] text-ink-2">{extra}</span>}
      </div>
    </Tip>
  );
}

function StandardsBoard({ issues }: { issues: Issue[] }) {
  const wcag = issues.filter((i) => i.criterion.startsWith("WCAG"));
  return (
    <section aria-labelledby="standards-heading" className="mt-16">
      <Heading
        id="standards-heading"
        tip="Every problem placed on the rule it breaks. Tile colours are the WCAG principles, as on the poster; the number is how many problems hit that rule, coloured by the worst. Faded tiles: nothing here hit them."
      >
        Against the standards
      </Heading>
      <ul className="mt-3 flex flex-wrap gap-4 text-sm text-ink-2" aria-label="Severity legend">
        {LEVELS.map((l) => (
          <li key={l} className="flex items-center gap-1.5">
            <span className={cn("h-3 w-3 rounded-full", FILL[l])} aria-hidden /> {LEVEL_NAME[l]}
          </li>
        ))}
      </ul>
      <div className="mt-5 grid gap-6 xl:grid-cols-[3fr_2fr]">
        <div className="rounded-3xl border border-rule bg-paper-raised p-5 shadow-chart">
          <p className="font-display text-sm font-bold text-ink">Nielsen&apos;s 10 heuristics</p>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {NIELSEN.map(([id, title, gist]) => (
              <li key={id}>
                <RuleTile
                  code={`H${id.replace("Nielsen ", "")}`}
                  title={title}
                  gist={gist}
                  tint={NIELSEN_TINT[id.replace("Nielsen ", "")]}
                  hits={issues.filter((i) => i.criterion === id)}
                />
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl border border-rule bg-paper-raised p-5 shadow-chart">
          <p className="font-display text-sm font-bold text-ink">WCAG 2.2 principles</p>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {WCAG_PRINCIPLES.map(([n, title, gist]) => {
              const hits = wcag.filter((i) => i.criterion.startsWith(`WCAG ${n}.`));
              const criteria = [...new Set(hits.map((h) => h.criterion.replace("WCAG ", "")))].sort((a, b) =>
                a.localeCompare(b, undefined, { numeric: true }),
              );
              return (
                <li key={n}>
                  <RuleTile code={n} title={title} gist={gist} tint={PRINCIPLE_TINT[n]} hits={hits} extra={criteria.join(" · ") || undefined} />
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

function PersonaRow({ run }: { run: RunSnapshot }) {
  const id = personaOf(run) as PersonaId;
  const info = PERSONAS[id];
  const live = !ENDED.has(run.status);
  const label = statusLabel(run);
  const good = run.status === "succeeded" || label === "Explored";
  return (
    <li className="card-chart grid items-center gap-4 p-4 md:grid-cols-[minmax(13rem,17rem)_1fr_auto]">
      <div className="flex items-center gap-3">
        <PersonaIcon id={id} />
        <div className="min-w-0">
          <p className="truncate font-display text-base font-bold text-ink">{info?.name ?? id}</p>
          <p className="font-mono text-[0.6875rem] uppercase tracking-wide text-ink-3">
            {info?.code} · {info ? PERSONA_GROUPS[info.group].title.replace(" personas", "") : ""} · {mode(run)}
          </p>
        </div>
      </div>
      <Journey steps={run.steps} live={live} />
      <div className="flex items-center gap-3 md:justify-end">
        <span
          className={cn(
            "rounded-full px-3 py-1 font-mono text-[0.75rem]",
            live
              ? "bg-ink/10 text-ink"
              : good
                ? "bg-minor/15 text-[hsl(var(--minor-ink))]"
                : "bg-critical/10 text-[hsl(var(--critical-ink))]",
          )}
        >
          {live ? "Running" : label}
        </span>
        <span className="font-mono text-sm text-ink-2">
          {run.findings.length} {run.findings.length === 1 ? "finding" : "findings"}
        </span>
        <Link to={`/runs/${run.run_id}`} className="inline-flex items-center gap-1 text-sm text-ink underline-offset-4 hover:underline">
          Steps <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </li>
  );
}

function Journey({ steps, live }: { steps: StepRecord[]; live: boolean }) {
  return (
    <ol className="flex flex-wrap items-center gap-1" aria-label={`${steps.length} steps`}>
      {steps.map((s) => (
        <li key={s.step}>
          <Tip
            wide
            content={
              <>
                <span className="font-mono">
                  Step {s.step}: {describe(s.executed_action)}
                </span>
                {s.perturbation && <span className="block">Limit: {MISTAKE[s.perturbation] ?? s.perturbation}</span>}
                {s.result !== "ok" && <span className="block">Result: {s.result}</span>}
                {s.goal_reached && <span className="block">Goal reached</span>}
                {s.intended_action.thought && (
                  <span className="mt-1 block italic text-cream/70">{s.intended_action.thought}</span>
                )}
              </>
            }
          >
            <span
              tabIndex={0}
              className={cn(
                "block h-5 w-5 rounded-[4px] transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink",
                s.goal_reached ? "bg-minor" : s.result !== "ok" ? "bg-critical" : s.perturbation ? "bg-caution" : "bg-ink/25",
              )}
            />
          </Tip>
        </li>
      ))}
      {live && <li className="h-5 w-5 animate-pulse rounded-[4px] border border-dashed border-ink/40" aria-hidden />}
      {!live && steps.length === 0 && <li className="text-sm text-ink-3">no steps</li>}
    </ol>
  );
}

/** A page on the API's own local server (test app, pasted HTML) by its path. */
function shown(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname === "127.0.0.1" ? u.pathname : url;
  } catch {
    return url;
  }
}

export function ScanSection({
  scan,
  status,
  error,
}: {
  scan: ScanResult | null;
  status: RunStatus;
  error?: string | null;
}) {
  return (
    <section aria-labelledby="scan-heading" className="mt-16">
      <Heading
        id="scan-heading"
        tip="Each page the scan reached, checked with axe-core (WCAG 2.2 A and AA), a keyboard sweep and Nielsen heuristic checks. No AI: the same page gives the same result."
      >
        Rule scan, page by page
      </Heading>
      {!scan && !ENDED.has(status) && (
        <p className="mt-5 flex items-center gap-2 text-ink-2">
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> Crawling and checking…
        </p>
      )}
      {!scan && ENDED.has(status) && <p className="mt-5 font-mono text-sm text-ink-2">The scan did not finish. {error}</p>}
      <ul className="mt-5 space-y-3">
        {scan?.pages.map((p) => {
          const levels = pageProblems(p);
          return (
            <li key={p.url} className="card-chart-lg">
              <details open={levels.length > 0}>
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 p-4">
                  <span className="font-display text-base font-bold text-ink">{p.title || "(no title)"}</span>
                  <span className="break-all font-mono text-[0.75rem] text-ink-3">{shown(p.url)}</span>
                  <span className="ml-auto flex items-center gap-2">
                    <span className="flex gap-0.5" aria-hidden>
                      {levels.map((l, i) => (
                        <span key={i} className={cn("h-2.5 w-2.5 rounded-sm", FILL[l])} />
                      ))}
                    </span>
                    <span className="font-mono text-sm text-ink-2">
                      {p.error
                        ? p.error
                        : levels.length === 0
                          ? "clean"
                          : `${levels.length} ${levels.length === 1 ? "problem" : "problems"}`}
                    </span>
                  </span>
                </summary>
                {levels.length > 0 && (
                  <ul className="grid gap-2 px-4 pb-4 md:grid-cols-2">
                    {scanItems(p).map(({ key, ...item }) => (
                      <ScanItem key={key} {...item} />
                    ))}
                  </ul>
                )}
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const KIND_TINT: Record<string, string> = {
  "axe-core": "bg-lav text-lav-ink",
  Heuristic: "bg-amber text-amber-ink",
  Keyboard: "bg-pink text-pink-ink",
};

function ScanItem(props: {
  level: Level;
  criteria: string[];
  title: string;
  kind: string;
  elements: string[];
  count?: number;
  fix?: string;
  href?: string;
}) {
  return (
    <li className="rounded-xl border border-rule bg-paper p-3">
      <div className="flex flex-wrap items-center gap-2">
        <SeverityTag severity={props.level} />
        {props.criteria.map((c) => (
          <span key={c} className="rounded-full border border-rule px-2 py-0.5 font-mono text-[0.75rem] text-ink">
            {c}
          </span>
        ))}
        <span className={cn("ml-auto rounded-full px-2 py-0.5 font-mono text-[0.6875rem]", KIND_TINT[props.kind])}>
          {props.kind}
          {props.count !== undefined && props.count > 1 ? ` · ×${props.count}` : ""}
        </span>
      </div>
      <Tip
        wide
        className="mt-2 inline-block"
        content={
          <>
            {props.fix && <span className="block">Change: {props.fix}</span>}
            {props.elements.length > 0 && (
              <span className="mt-1 block font-mono text-cream/70">{props.elements.join(" · ")}</span>
            )}
            {!props.fix && props.elements.length === 0 && "No element named."}
          </>
        }
      >
        <p className="font-display text-[0.9375rem] font-bold leading-snug text-ink">
          {props.href ? (
            <a href={props.href} target="_blank" rel="noreferrer" className="underline decoration-rule underline-offset-4 hover:decoration-ink">
              {props.title}
            </a>
          ) : (
            <span tabIndex={0}>{props.title}</span>
          )}
        </p>
      </Tip>
    </li>
  );
}

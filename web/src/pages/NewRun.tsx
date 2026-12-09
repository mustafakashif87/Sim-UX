import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Check,
  ClipboardPaste,
  Compass,
  FlaskConical,
  Globe,
  ListChecks,
  Target,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { SiteNav } from "@/components/SiteNav";
import { Footer } from "@/components/Footer";
import { InfoTip, Tip } from "@/components/Tip";
import { PersonaIcon, TINT, tintOf, type Tint } from "@/components/PersonaIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useOptions } from "@/hooks/useRun";
import {
  API_URL,
  PERSONA_GROUPS,
  PERSONA_ORDER,
  PERSONAS,
  startRun,
  type Condition,
  type Mode,
  type PersonaGroup,
  type PersonaId,
  type RunRequest,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import { containerVariantsSlow, itemVariants, transition } from "@/lib/motion";

/**
 * New check, in three steps: the page, what to check, and which personas.
 * One check starts several runs (a rule scan, and each chosen persona in
 * each chosen mode); the report at /report follows them all together.
 * Cards stay short; what each choice means is in its tooltip.
 */

type Source = "test-app" | "html" | "file" | "url";
// Roles the success check can match (agent.browser.goal_reached: role and name).
const GOAL_ROLES = ["heading", "alert", "status", "button", "link", "dialog"];
const MAX_HTML = 500_000;
// The API queues 1 running + 10 waiting; 4 personas × 2 modes + a scan fits.
const MAX_PERSONAS = 4;

const MODES: { id: Mode; title: string; icon: LucideIcon; tint: Tint; line: string; tip: string; cost: string }[] = [
  {
    id: "scan",
    title: "Rule scan",
    icon: ListChecks,
    tint: "blue",
    line: "WCAG + Nielsen on every page",
    tip: "Crawls the site and checks each page with axe-core (WCAG 2.2 A and AA), a keyboard sweep and Nielsen heuristic checks. No AI, so the same page always gives the same result.",
    cost: "No AI · seconds",
  },
  {
    id: "task",
    title: "Persona task",
    icon: Target,
    tint: "lav",
    line: "Tries one real task",
    tip: "Each persona tries one task in a real browser under its limits. The harness decides success, so you see exactly where someone like them gets stuck.",
    cost: "AI · ~1 min each",
  },
  {
    id: "explore",
    title: "Persona explore",
    icon: Compass,
    tint: "amber",
    line: "Wanders like a first visitor",
    tip: "No task: each persona looks around, follows links and tries forms, then reports what blocked or confused it.",
    cost: "AI · ~1 min each",
  },
];

const SOURCES: { id: Source; label: string; icon: LucideIcon; tint: Tint; tip: string }[] = [
  { id: "test-app", tint: "sage", label: "Test app", icon: FlaskConical, tip: "Our seeded shop: each page has a buggy version A and a clean version B." },
  { id: "html", tint: "lav", label: "Paste HTML", icon: ClipboardPaste, tip: "One self-contained page. It runs offline, so it cannot load other sites." },
  { id: "file", tint: "pink", label: "Upload", icon: Upload, tip: "An .html file from your computer, up to 500 KB. Runs offline." },
  { id: "url", tint: "amber", label: "Web address", icon: Globe, tip: "A public page. The scan can follow its links." },
];

export default function NewRun() {
  const navigate = useNavigate();
  const { options, error: optionsError } = useOptions();
  const [source, setSource] = useState<Source>("test-app");
  const [page, setPage] = useState("order-a");
  const [html, setHtml] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [modes, setModes] = useState<Mode[]>(["scan", "task"]);
  const [maxPages, setMaxPages] = useState(5);
  const [task, setTask] = useState("");
  const [goalRole, setGoalRole] = useState("heading");
  const [goalName, setGoalName] = useState("");
  const [personas, setPersonas] = useState<PersonaId[]>(["older_adult", "screen_reader"]);
  const [condition, setCondition] = useState<Condition>("persona");
  const [seed, setSeed] = useState("1");
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  // Pages grouped by task: each task has a version A and B of one page.
  const tasks = useMemo(() => {
    const byTask = new Map<string, { text: string; pages: string[] }>();
    for (const p of options?.pages ?? []) {
      const entry = byTask.get(p.task) ?? { text: p.text, pages: [] };
      entry.pages.push(p.page);
      byTask.set(p.task, entry);
    }
    return [...byTask.entries()];
  }, [options]);

  const pageTask = tasks.find(([, t]) => t.pages.includes(page));
  const own = source !== "test-app";
  const personaModes = modes.filter((m) => m !== "scan");
  const needsTask = own && modes.includes("task");
  const seedNumber = seed.trim() === "" ? null : Number(seed);
  const seedValid = seedNumber === null || (Number.isInteger(seedNumber) && seedNumber >= 0);
  const pageReady = !own
    ? Boolean(page)
    : source === "url"
      ? /^https?:\/\//.test(url.trim())
      : html.trim().length > 0 && html.length <= MAX_HTML;
  const taskReady = !needsTask || Boolean(task.trim() && goalName.trim());
  const personasReady = personaModes.length === 0 || personas.length > 0;
  const runCount = (modes.includes("scan") ? 1 : 0) + personaModes.length * personas.length;
  const canStart = Boolean(
    options && pageReady && taskReady && personasReady && seedValid && runCount > 0 && !starting,
  );
  const target = !own ? page : source === "url" ? url.trim() || "your page" : (fileName ?? "your page");
  const crawls = source === "test-app" || source === "url";
  const missing = !pageReady
    ? "Add your page"
    : modes.length === 0
      ? "Choose what to check"
      : !personasReady
        ? "Pick at least one persona"
        : !taskReady
          ? "Describe the task"
          : null;

  async function readFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setHtml(await file.text());
  }

  async function start() {
    setStarting(true);
    setStartError(null);
    const where = !own ? { page } : source === "url" ? { url: url.trim() } : { html };
    const requests: RunRequest[] = [
      ...(modes.includes("scan")
        ? [{ persona: "error_prone" as PersonaId, mode: "scan" as Mode, max_pages: maxPages, condition, seed: null, ...where }]
        : []),
      ...personaModes.flatMap((mode) =>
        personas.map((persona) => ({
          persona,
          mode,
          condition,
          seed: seedNumber,
          ...where,
          ...(mode === "task" && own
            ? { task: task.trim(), goal_role: goalRole, goal_name: goalName.trim() }
            : {}),
        })),
      ),
    ];
    const ids: string[] = [];
    try {
      for (const req of requests) ids.push((await startRun(req)).run_id);
    } catch (e) {
      if (ids.length === 0) {
        setStartError((e as Error).message);
        setStarting(false);
        return;
      }
      // Some runs started: show those, and say what did not.
      navigate(`/report?runs=${ids.join(",")}`, {
        state: { note: `${requests.length - ids.length} of ${requests.length} checks could not start: ${(e as Error).message}` },
      });
      return;
    }
    navigate(`/report?runs=${ids.join(",")}`);
  }

  return (
    <>
      <SiteNav variant="app" />
      <div className="relative isolate overflow-x-clip">
      <main className="container pb-16 pt-16 md:pt-24">
        <motion.div initial="hidden" animate="visible" variants={containerVariantsSlow}>
          <motion.p variants={itemVariants} className="eyebrow-sans text-green">
            New check
          </motion.p>
          <motion.h1 variants={itemVariants} className="mt-3 font-hero text-d1 text-ink">
            Check a <span className="text-accent">page</span>.
          </motion.h1>
          <motion.p variants={itemVariants} className="mt-3 text-lg text-ink-2">
            Your page, how to check it, who checks it.
          </motion.p>
        </motion.div>

        {optionsError && (
          <p role="alert" className="mt-10 max-w-[58ch] rounded-lg border border-critical/45 p-4 text-ink">
            {optionsError} The API address is <span className="font-mono">{API_URL}</span>.
          </p>
        )}
        {!options && !optionsError && <p className="mt-10 text-ink-3">Loading choices…</p>}

        {options && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={transition(0.6, 0.1)}
            className="mt-12 space-y-6"
          >
            <Step n={1} title="Your page" done={pageReady}>
              <ToggleGroup
                type="single"
                value={source}
                onValueChange={(v) => v && setSource(v as Source)}
                className="grid grid-cols-2 gap-3 sm:grid-cols-4"
                aria-label="Page source"
              >
                {SOURCES.filter((s) => s.id !== "url" || options.own_page?.url).map(({ id, label, icon: Icon, tint, tip }) => (
                  <Tip key={id} content={tip}>
                    <ToggleGroupItem value={id} className="h-full">
                      <span className={cn(TILE, TINT[tint].on, TINT[tint].onInk, "flex items-center gap-3 p-2.5 pr-4")}>
                        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg", TINT[tint].bg, TINT[tint].ink)}>
                          <Icon className="h-[1.125rem] w-[1.125rem]" />
                        </span>
                        <span className="font-display text-sm font-bold">{label}</span>
                      </span>
                    </ToggleGroupItem>
                  </Tip>
                ))}
              </ToggleGroup>

              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={source}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={transition(0.3)}
                  className="mt-5"
                >
                  {source === "test-app" && (
                    <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
                      <select
                        aria-label="Test-app page"
                        value={pageTask?.[0] ?? ""}
                        onChange={(e) => {
                          const next = tasks.find(([id]) => id === e.target.value);
                          if (next) setPage(next[1].pages[0]);
                        }}
                        className="h-11 w-full rounded-xl border border-rule bg-paper-raised px-3 text-sm text-ink"
                      >
                        {tasks.map(([id, { text }]) => (
                          <option key={id} value={id}>
                            {id}: {text}
                          </option>
                        ))}
                      </select>
                      <ToggleGroup
                        type="single"
                        value={page}
                        onValueChange={(v) => v && setPage(v)}
                        className="flex gap-2"
                        aria-label="Version"
                      >
                        {pageTask?.[1].pages.map((name) => (
                          <Tip
                            key={name}
                            content={name.endsWith("-a") ? "Has one seeded bug: SimUX should catch it." : "The same page, bug fixed: SimUX should stay quiet."}
                          >
                            <ToggleGroupItem value={name} className={PILL}>
                              {name.endsWith("-a") ? "A · buggy" : "B · clean"}
                            </ToggleGroupItem>
                          </Tip>
                        ))}
                      </ToggleGroup>
                    </div>
                  )}
                  {source === "html" && (
                    <textarea
                      aria-label="Your page's HTML"
                      value={html}
                      onChange={(e) => setHtml(e.target.value)}
                      rows={7}
                      spellCheck={false}
                      placeholder="<!doctype html> …"
                      className="w-full rounded-xl border border-rule bg-paper-raised p-3 font-mono text-[0.8125rem] text-ink"
                    />
                  )}
                  {source === "file" && (
                    <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-rule bg-paper-raised px-6 py-8 text-center transition-colors hover:border-ink/40">
                      <Upload className="h-6 w-6 text-ink-3" />
                      <span className="font-display text-sm font-bold text-ink">{fileName ?? "Choose an .html file"}</span>
                      <input
                        type="file"
                        accept=".html,.htm,text/html"
                        onChange={(e) => readFile(e.target.files?.[0])}
                        className="sr-only"
                      />
                    </label>
                  )}
                  {source === "url" && (
                    <Input
                      aria-label="Public web address"
                      type="url"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://example.com"
                      className="h-11"
                    />
                  )}
                  {html.length > MAX_HTML && (
                    <p className="mt-2 text-xs text-[hsl(var(--critical-ink))]">This page is over the 500 KB limit.</p>
                  )}
                </motion.div>
              </AnimatePresence>
            </Step>

            <Step n={2} title="What to check" done={modes.length > 0} aside="pick one or more">
              <ToggleGroup
                type="multiple"
                value={modes}
                onValueChange={(v) => setModes(v as Mode[])}
                className="grid gap-4 md:grid-cols-3"
                aria-label="What to check"
              >
                {MODES.map(({ id, title, icon: Icon, tint, line, tip, cost }) => (
                  <Tip key={id} content={tip} wide>
                    <ToggleGroupItem value={id} className="h-full">
                      <span className={cn(TILE, TINT[tint].on, "flex h-full flex-col p-5")}>
                        <Mark />
                        <span className={cn("grid h-11 w-11 place-items-center rounded-xl transition-colors group-data-[state=on]:bg-paper-raised", TINT[tint].bg, TINT[tint].ink)}>
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className={cn("mt-4 font-display text-lg font-bold tracking-tight text-ink", TINT[tint].onInk)}>{title}</span>
                        <span className={cn("mt-1 text-[0.9375rem] text-ink-2", TINT[tint].onInk)}>{line}</span>
                        <span className={cn("mt-4 font-mono text-[0.6875rem] uppercase tracking-wide text-ink-3", TINT[tint].onInk)}>{cost}</span>
                      </span>
                    </ToggleGroupItem>
                  </Tip>
                ))}
              </ToggleGroup>

              {modes.includes("scan") && crawls && (
                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <Label htmlFor="pages" className="text-sm">
                    Pages to crawl
                  </Label>
                  <input
                    id="pages"
                    type="range"
                    min={1}
                    max={10}
                    value={maxPages}
                    onChange={(e) => setMaxPages(Number(e.target.value))}
                    className="w-48 accent-[hsl(var(--ink))]"
                  />
                  <span className="font-mono text-sm text-ink">{maxPages}</span>
                  <InfoTip content="The scan follows links on the same site, nearest pages first." />
                </div>
              )}

              {needsTask && (
                <div className="mt-5 grid gap-4 rounded-2xl border border-rule bg-paper-raised p-5 md:grid-cols-[2fr_1fr_1fr]">
                  <div>
                    <Label htmlFor="task">Task</Label>
                    <Input
                      id="task"
                      value={task}
                      onChange={(e) => setTask(e.target.value)}
                      placeholder="Sign up as Sam Lee, sam@example.com"
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label htmlFor="goal-role">Done when page shows a</Label>
                    <select
                      id="goal-role"
                      value={goalRole}
                      onChange={(e) => setGoalRole(e.target.value)}
                      className="mt-2 h-10 w-full rounded-lg border border-rule bg-paper px-3 font-mono text-sm text-ink"
                    >
                      {GOAL_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="goal-name" className="flex items-center gap-1">
                      saying <InfoTip content="The harness, not the AI, decides success: the task is done only when this text is on screen." />
                    </Label>
                    <Input
                      id="goal-name"
                      value={goalName}
                      onChange={(e) => setGoalName(e.target.value)}
                      placeholder="Account created"
                      className="mt-1"
                    />
                  </div>
                </div>
              )}
            </Step>

            <AnimatePresence initial={false}>
              {personaModes.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={transition(0.35)}
                >
                  <Step
                    n={3}
                    title="Who checks it"
                    done={personas.length > 0}
                    aside={
                      <>
                        <span className="text-accent">{personas.length}</span> / {MAX_PERSONAS}
                      </>
                    }
                  >
                    <ToggleGroup
                      type="multiple"
                      value={personas}
                      onValueChange={(v) => setPersonas(v as PersonaId[])}
                      className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4"
                      aria-label="Personas"
                    >
                      {(Object.keys(PERSONA_GROUPS) as PersonaGroup[]).map((group) => [
                        <h3 key={group} className="col-span-full mt-3 flex items-center gap-1 font-display text-base font-bold text-ink first:mt-0">
                          {PERSONA_GROUPS[group].title}
                          <InfoTip content={PERSONA_GROUPS[group].blurb} />
                        </h3>,
                        ...options.personas
                          // An ID the web does not know yet is listed with the conditions.
                          .filter((p) => (PERSONAS[p.id]?.group ?? "condition") === group)
                          .sort((a, b) => PERSONA_ORDER.indexOf(a.id) - PERSONA_ORDER.indexOf(b.id))
                          .map((p) => {
                            const full = personas.length >= MAX_PERSONAS && !personas.includes(p.id);
                            const info = PERSONAS[p.id];
                            return (
                              <Tip
                                key={p.id}
                                wide
                                content={
                                  <>
                                    <span className="block font-display font-bold">{info?.name}</span>
                                    {info?.restriction}
                                    <span className="mt-1 block text-cream/60">Limits: {info?.axis.toLowerCase()}</span>
                                    {p.reason && <span className="mt-1 block">Not runnable yet: {p.reason}</span>}
                                    {full && <span className="mt-1 block">Up to {MAX_PERSONAS} per check.</span>}
                                  </>
                                }
                              >
                                <ToggleGroupItem value={p.id} disabled={!p.built || full} className="h-full">
                                  <span className={cn(TILE, TINT[tintOf(p.id)].on, "flex h-full items-center gap-3 p-3")}>
                                    <Mark />
                                    <PersonaIcon id={p.id} className="group-data-[state=on]:bg-paper-raised" />
                                    <span className="min-w-0 pr-5">
                                      <span className={cn("block font-mono text-[0.6875rem] text-ink-3", TINT[tintOf(p.id)].onInk)}>{info?.code}</span>
                                      <span className={cn("block font-display text-sm font-bold leading-tight text-ink", TINT[tintOf(p.id)].onInk)}>
                                        {shortName(info?.name ?? p.id)}
                                      </span>
                                    </span>
                                  </span>
                                </ToggleGroupItem>
                              </Tip>
                            );
                          }),
                      ])}
                    </ToggleGroup>

                    <details className="group/adv mt-5">
                      <summary className="inline-flex cursor-pointer items-center gap-2 font-display text-sm font-medium text-ink-2 hover:text-ink">
                        Advanced
                        <span className="font-mono text-[0.75rem] text-ink-3">
                          {condition === "baseline" ? "baseline" : "limits on"} · seed {seed || "default"}
                        </span>
                      </summary>
                      <div className="mt-4 flex flex-wrap items-end gap-6 rounded-2xl border border-rule bg-paper-raised p-4">
                        <div>
                          <p className="mb-2 flex items-center gap-1 text-sm text-ink">
                            Condition
                            <InfoTip content="Baseline turns every limit off: full view, full memory, no mistakes, twice the steps. If the persona fails but its baseline succeeds, the limit caused it." />
                          </p>
                          <ToggleGroup
                            type="single"
                            value={condition}
                            onValueChange={(v) => v && setCondition(v as Condition)}
                            className="flex gap-2"
                            aria-label="Condition"
                          >
                            {options.conditions.map((c) => (
                              <ToggleGroupItem key={c} value={c} className={PILL}>
                                {c === "persona" ? "Limits on" : "Baseline"}
                              </ToggleGroupItem>
                            ))}
                          </ToggleGroup>
                        </div>
                        <div className="w-32">
                          <Label htmlFor="seed" className="mb-2 flex items-center gap-1 text-sm">
                            Seed <InfoTip content="Fixes which mistakes a persona makes, so a run can be repeated exactly. Empty uses the persona's own." />
                          </Label>
                          <Input
                            id="seed"
                            inputMode="numeric"
                            value={seed}
                            onChange={(e) => setSeed(e.target.value)}
                            aria-invalid={!seedValid}
                          />
                        </div>
                      </div>
                    </details>
                  </Step>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      {options && (
        <div className="sticky bottom-4 z-40 mt-10">
          <div>
            <div className="flex flex-wrap items-center gap-3 rounded-[2rem] bg-forest p-2.5 pl-6 text-cream shadow-[0_24px_48px_-20px_hsl(var(--forest)/0.8)]">
              <span className="font-display text-sm font-bold">{target}</span>
              <span className="hidden h-4 w-px bg-cream/20 sm:block" aria-hidden />
              <ul className="flex flex-1 flex-wrap items-center gap-1.5" aria-label="What this check will run">
                <AnimatePresence initial={false}>
                  {modes.includes("scan") && <Chip key="scan" id="scan" label="Rule scan" />}
                  {personaModes.flatMap((m) =>
                    personas.map((p) => (
                      <Chip key={`${m}-${p}`} id={p} label={`${PERSONAS[p]?.code ?? p} ${m === "task" ? "task" : "explore"}`} />
                    )),
                  )}
                </AnimatePresence>
              </ul>
              {startError && (
                <span role="alert" className="text-sm text-[hsl(var(--critical))]">
                  {startError}
                </span>
              )}
              <Button
                size="lg"
                variant="accent"
                className="group rounded-full px-6"
                disabled={!canStart}
                onClick={start}
              >
                {starting ? "Starting…" : (missing ?? `Run ${runCount} ${runCount === 1 ? "check" : "checks"}`)}
                {!missing && !starting && (
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
      </main>
      </div>
      <Footer />
    </>
  );
}

const PILL =
  "w-auto rounded-full border border-rule bg-paper-raised px-4 py-2 font-mono text-sm data-[state=on]:border-navy data-[state=on]:bg-navy data-[state=on]:text-cream";

// A selectable tile: lifts on hover, rings when on, fades when disabled.
const TILE = cn(
  "relative rounded-2xl border border-rule bg-paper-raised/70 text-left text-ink shadow-chart backdrop-blur-lg transition-[transform,box-shadow,border-color] duration-200",
  "[@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:shadow-[0_14px_30px_-18px_hsl(var(--shadow)/0.6)]",
  "group-data-[state=on]:border-ink group-data-[state=on]:shadow-[0_0_0_1px_hsl(var(--ink))]",
  "group-disabled:opacity-45 [@media(hover:hover)_and_(pointer:fine)]:group-disabled:group-hover:translate-y-0",
);

/** "Older adult (composite)" -> "Older adult": the code and tooltip carry the rest. */
const shortName = (name: string) => name.replace(/ \(.*\)$/, "");

function Mark() {
  return (
    <span
      aria-hidden="true"
      className="absolute right-3 top-3 hidden h-5 w-5 place-items-center rounded-full bg-green text-cream group-data-[state=on]:grid"
    >
      <Check className="h-3 w-3" strokeWidth={3} />
    </span>
  );
}

function Chip({ id, label }: { id: string; label: string }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={transition(0.25)}
      className="flex items-center gap-1.5 rounded-full bg-cream/10 py-1 pl-1 pr-2.5 font-mono text-[0.75rem]"
    >
      <PersonaIcon id={id} size="sm" inverse className="h-5 w-5 rounded-full [&>svg]:h-3 [&>svg]:w-3" />
      {label}
    </motion.li>
  );
}

function Step({
  n,
  title,
  done,
  aside,
  children,
}: {
  n: number;
  title: string;
  done: boolean;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`step-${n}`} className="rounded-3xl border border-paper-raised/50 bg-paper/70 p-5 shadow-[0_24px_48px_-36px_hsl(var(--shadow)/0.6)] backdrop-blur-xl md:p-7">
      <div className="mb-5 flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "grid h-8 w-8 place-items-center rounded-full font-mono text-sm transition-colors",
            done ? "bg-green text-cream" : "border border-rule text-ink-3",
          )}
        >
          {done ? <Check className="h-4 w-4" strokeWidth={3} /> : n}
        </span>
        <h2 id={`step-${n}`} className="font-display text-xl font-bold text-ink">
          {title}
        </h2>
        {aside && <span className="font-mono text-[0.75rem] text-ink-3">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

import { Link, useParams } from "react-router-dom";
import { SiteNav } from "@/components/SiteNav";
import { Footer } from "@/components/Footer";
import { Findings } from "@/components/FindingList";
import { ScanSection } from "@/pages/Report";
import { useRun } from "@/hooks/useRun";
import {
  ENDED,
  PERSONAS,
  type Action,
  type PersonaId,
  type RunStatus,
  type StepRecord,
} from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * One real run, live: every step as the loop writes it, with the intended
 * and executed action side by side so each injected mistake is visible,
 * then the findings with their verified citations. Ungrounded findings are
 * labelled, never hidden (spec: Live interface, Running and Results).
 */

const STATUS_TEXT: Record<RunStatus, string> = {
  queued: "Waiting for a free browser",
  running: "Running",
  succeeded: "Task completed",
  gave_up: "The persona gave up",
  step_cap: "Ran out of steps",
  aborted_provider: "Stopped: the model could not answer",
  crashed: "Stopped: the harness crashed",
  failed: "Could not start",
};

export default function LiveRun() {
  const { runId = "" } = useParams();
  const { run, steps, error } = useRun(runId);
  const status = run?.status;
  const ended = status ? ENDED.has(status) : false;
  const persona = (run?.request?.persona ?? run?.meta?.persona) as PersonaId | undefined;
  const page =
    run?.request?.page ??
    run?.request?.url ??
    (run?.request?.task ? "your page" : run?.meta?.page?.replace(/\.html$/, ""));
  const condition = run?.request?.condition ?? run?.meta?.condition ?? "persona";
  const seed = run?.meta?.seed ?? run?.request?.seed;
  const scan = run?.request?.mode === "scan" || run?.meta?.mode === "scan";
  const exploring = run?.request?.mode === "explore" || run?.meta?.task === "explore";
  const statusText =
    status && exploring && (status === "gave_up" || status === "step_cap")
      ? "Finished exploring"
      : status && STATUS_TEXT[status];

  return (
    <>
      <SiteNav variant="app" />
      <main className="container py-20 md:py-28">
        <p className="eyebrow-sans">{ended ? "Run finished" : "Running"}</p>
        <h1 className="mt-3 font-hero text-d2 text-ink">
          {scan ? "Rule scan" : persona ? (PERSONAS[persona]?.name ?? persona) : "Run"}
          {exploring ? " exploring " : " on "}
          {page ?? "…"}
        </h1>
        <p className="mt-4 font-mono text-[0.8125rem] text-ink-3">
          {condition === "baseline" ? "Baseline (limits off)" : "Persona limits on"} · seed{" "}
          {seed ?? "default"}
          {run?.meta?.model_id && <> · model {run.meta.model_id}</>} · run {runId}
        </p>

        {error && (
          <p role="alert" className="mt-8 rounded-lg border border-critical/45 p-4 text-ink">
            {error}
          </p>
        )}

        {status && (
          <p className="mt-8 flex items-center gap-3 text-ink" aria-live="polite">
            {!ended && <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-accent" aria-hidden />}
            <span className={cn("font-display text-xl font-bold", !ended && "text-accent")}>{statusText}</span>
            <span className="text-ink-3">
              after {steps.length} {steps.length === 1 ? "step" : "steps"}
            </span>
          </p>
        )}
        {run?.error && <p className="mt-2 font-mono text-sm text-ink-2">{run.error}</p>}
        {run?.meta?.error && <p className="mt-2 font-mono text-sm text-ink-2">{run.meta.error}</p>}

        <StepTable steps={steps} />

        {scan && run && <ScanSection scan={run.scan} status={run.status} error={run.error} />}
        {ended && !scan && <Findings findings={run?.findings ?? []} />}

        <Link
          to="/new-run"
          className="mt-12 inline-block font-mono text-[0.6875rem] uppercase tracking-wide text-ink-3 underline decoration-rule underline-offset-4 hover:text-ink hover:decoration-ink"
        >
          Start another run →
        </Link>
      </main>
      <Footer />
    </>
  );
}

function describe(action: Action | null): string {
  if (!action) return "(nothing)";
  const target = action.ref ?? action.key ?? "";
  const text = action.text !== null ? ` "${action.text}"` : "";
  return `${action.action} ${target}${text}`.trim();
}

function StepTable({ steps }: { steps: StepRecord[] }) {
  if (steps.length === 0) return null;
  return (
    <div className="mt-10 overflow-x-auto rounded-xl border border-rule">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Steps: what the model intended and what reached the browser</caption>
        <thead className="font-mono text-[0.6875rem] uppercase tracking-wide text-ink-3">
          <tr className="border-b border-rule">
            <th scope="col" className="px-4 py-3">Step</th>
            <th scope="col" className="px-4 py-3">Intended</th>
            <th scope="col" className="px-4 py-3">Executed</th>
            <th scope="col" className="px-4 py-3">Mistake</th>
            <th scope="col" className="px-4 py-3">Result</th>
            <th scope="col" className="px-4 py-3">Goal</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((s) => (
            <tr
              key={s.step}
              className={cn("border-b border-rule/60 align-top last:border-0", s.perturbation && "bg-caution/10")}
            >
              <td className="px-4 py-3 font-mono tabular-nums">{s.step}</td>
              <td className="px-4 py-3">
                <span className="font-mono">{describe(s.intended_action)}</span>
                {s.intended_action.thought && (
                  <span className="mt-1 block text-[0.8125rem] text-ink-3">{s.intended_action.thought}</span>
                )}
              </td>
              <td className="px-4 py-3 font-mono">{describe(s.executed_action)}</td>
              <td className="px-4 py-3 font-mono">{s.perturbation ?? "–"}</td>
              <td className="px-4 py-3 font-mono">{s.result}</td>
              <td className="px-4 py-3">{s.goal_reached ? "reached" : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

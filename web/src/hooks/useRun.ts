import { useEffect, useState } from "react";
import {
  ENDED,
  getOptions,
  getRun,
  streamRun,
  type Options,
  type RunSnapshot,
  type StepRecord,
} from "@/lib/api";

export interface LiveRun {
  /** null until the first answer from the API. */
  run: RunSnapshot | null;
  /** Steps in order, kept by step number (a reconnecting stream resends them). */
  steps: StepRecord[];
  error: string | null;
}

/**
 * One run, live: reads its snapshot, follows its stream while it runs,
 * then reads the snapshot again for the final run.json and findings.
 * Every screen about a real run reads it through this hook, as the POC's
 * screens read the fixture through useDemoRun.
 */
export function useRun(runId: string): LiveRun {
  const [run, setRun] = useState<RunSnapshot | null>(null);
  const [byStep, setByStep] = useState<Map<number, StepRecord>>(new Map());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;

    const keep = (steps: StepRecord[]) =>
      setByStep((prev) => {
        const next = new Map(prev);
        steps.forEach((s) => next.set(s.step, s));
        return next;
      });

    const refresh = () =>
      getRun(runId)
        .then((snap) => {
          if (cancelled) return;
          setRun(snap);
          keep(snap.steps);
        })
        .catch((e: Error) => !cancelled && setError(e.message));

    getRun(runId)
      .then((snap) => {
        if (cancelled) return;
        setRun(snap);
        keep(snap.steps);
        if (ENDED.has(snap.status)) return;
        stop = streamRun(runId, {
          onStep: (step) => keep([step]),
          onEnd: () => void refresh(),
        });
      })
      .catch((e: Error) => !cancelled && setError(e.message));

    return () => {
      cancelled = true;
      stop?.();
    };
  }, [runId]);

  const steps = [...byStep.values()].sort((a, b) => a.step - b.step);
  return { run, steps, error };
}

/** Personas, pages and conditions the API offers. */
export function useOptions(): { options: Options | null; error: string | null } {
  const [options, setOptions] = useState<Options | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    getOptions()
      .then(setOptions)
      .catch((e: Error) => setError(e.message));
  }, []);
  return { options, error };
}

const POLL_MS = 2000;

/**
 * Several runs at once, for the report: polls each snapshot until it ends.
 * Polling, not one stream per run: a report follows up to nine runs, and
 * a browser allows only six open connections to one host.
 */
export function useRuns(runIds: string[]): {
  runs: Record<string, RunSnapshot | undefined>;
  errors: Record<string, string>;
} {
  const [runs, setRuns] = useState<Record<string, RunSnapshot | undefined>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const key = runIds.join(",");

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ended = new Set<string>();

    const poll = async () => {
      await Promise.all(
        key
          .split(",")
          .filter((id) => id && !ended.has(id))
          .map((id) =>
            getRun(id)
              .then((snap) => {
                if (cancelled) return;
                if (ENDED.has(snap.status)) ended.add(id);
                setRuns((prev) => ({ ...prev, [id]: snap }));
              })
              .catch((e: Error) => {
                if (cancelled) return;
                ended.add(id); // an unknown run will not appear later
                setErrors((prev) => ({ ...prev, [id]: e.message }));
              }),
          ),
      );
      if (!cancelled && ended.size < key.split(",").filter(Boolean).length) {
        timer = setTimeout(poll, POLL_MS);
      }
    };
    void poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key]);

  return { runs, errors };
}

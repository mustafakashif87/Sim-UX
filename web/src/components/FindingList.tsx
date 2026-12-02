import { Wrench } from "lucide-react";
import { SeverityTag } from "@/components/SeverityTag";
import { PersonaIcon } from "@/components/PersonaIcon";
import { InfoTip, Tip } from "@/components/Tip";
import { PERSONAS, severityTag, type Finding, type PersonaId } from "@/lib/api";

/** Findings as change requests, most severe first: the problem, the fix,
 *  and the rules it breaks. Each rule chip's tooltip holds the verified
 *  quote; ungrounded findings are labelled, never hidden. `showPersona`
 *  names who found each one (the report mixes personas). */
export function Findings({
  findings,
  showPersona = false,
  heading = "Findings",
}: {
  findings: Finding[];
  showPersona?: boolean;
  heading?: string;
}) {
  return (
    <section aria-labelledby="findings-heading" className="mt-12">
      <h2 id="findings-heading" className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
        <span className="mr-1 h-7 w-1 rounded-full bg-green" aria-hidden />
        {heading}
        <span className="font-mono text-base font-normal text-ink-3">{findings.length}</span>
        <InfoTip content="Each finding comes from a detector reading the run's log, not from the AI's opinion. Hover a rule to read the guideline text it was checked against." />
      </h2>
      {findings.length === 0 && <p className="mt-3 text-ink-2">Nothing found on this run.</p>}
      <ul className="mt-5 grid gap-4 lg:grid-cols-2">
        {findings.map((f) => {
          const quotes = new Map(f.citations.map((c) => [c.criterion_id, c.quote]));
          return (
            <li key={f.finding_id} className="card-chart flex flex-col p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Tip content={`Severity ${f.severity} of 4 on Nielsen's scale: 4 blocks the task, 3 loses data or doubles the path, 2 is friction, 1 cosmetic.`}>
                  <span tabIndex={0} className="inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink">
                    <SeverityTag severity={severityTag(f.severity)} />
                  </span>
                </Tip>
                {showPersona && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rule py-0.5 pl-0.5 pr-2.5 text-[0.8125rem] text-ink-2">
                    <PersonaIcon id={f.persona} size="sm" className="h-6 w-6 rounded-full [&>svg]:h-3.5 [&>svg]:w-3.5" />
                    {PERSONAS[f.persona as PersonaId]?.name ?? f.persona}
                  </span>
                )}
                {f.citations.length === 0 && (
                  <Tip content="No guideline quote passed verification, so confidence is halved. Still reported.">
                    <span tabIndex={0} className="rounded-full bg-caution/15 px-2 py-0.5 font-mono text-[0.6875rem] text-[hsl(var(--caution-ink))]">
                      ungrounded
                    </span>
                  </Tip>
                )}
              </div>
              <p className="mt-3 font-display text-lg font-bold leading-snug text-ink">{f.problem ?? f.signal}</p>
              {f.fix && (
                <p className="mt-3 flex gap-2 rounded-xl bg-sage p-3 text-[0.9375rem] text-ink">
                  <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-sage-ink" aria-hidden />
                  {f.fix}
                </p>
              )}
              <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
                {f.candidate_criteria.map((c) => (
                  <Tip
                    key={c}
                    wide
                    content={
                      quotes.has(c) ? (
                        <>
                          “{quotes.get(c)}”<span className="mt-1 block text-paper-raised/60">{c} · verified word for word</span>
                        </>
                      ) : (
                        `${c}: mapped to this kind of problem; no quote verified for it.`
                      )
                    }
                  >
                    <span
                      tabIndex={0}
                      className={
                        quotes.has(c)
                          ? "rounded-full border border-ink/30 px-2 py-0.5 font-mono text-[0.75rem] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                          : "rounded-full border border-dashed border-rule px-2 py-0.5 font-mono text-[0.75rem] text-ink-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                      }
                    >
                      {c}
                    </span>
                  </Tip>
                ))}
                <Tip
                  wide
                  align="end"
                  className="ml-auto"
                  content={
                    <>
                      Detector <span className="font-mono">{f.signal}</span>, from step
                      {f.evidence_steps.length === 1 ? "" : "s"} {f.evidence_steps.join(", ")}. Confidence{" "}
                      {f.confidence.toFixed(2)}.
                      {f.where?.path && (
                        <span className="mt-1 block">
                          At {f.where.element ?? "the whole page"} on {f.where.path}
                          {f.where.thought ? `, while trying to: ${f.where.thought}` : ""}
                        </span>
                      )}
                    </>
                  }
                >
                  <span tabIndex={0} className="font-mono text-[0.75rem] text-ink-3 underline decoration-dotted underline-offset-4">
                    where &amp; why
                  </span>
                </Tip>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

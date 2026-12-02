import { SectionHeading } from "@/components/SectionHeading";
import { PERSONA_GROUPS, PERSONAS, personasIn, type PersonaGroup } from "@/lib/api";
import { PersonaIcon } from "@/components/PersonaIcon";

/**
 * All fourteen personas, each named by the limit the harness enforces.
 * P1 to P3 are the fully evaluated core; P4 to P14 are the extension
 * (docs/persona-catalogue.md). Shown in two groups, human and condition.
 * Static: the same table New Run uses.
 */
export function PersonaRoster() {
  return (
    <section id="roster" className="scroll-mt-24 border-t border-rule py-20 md:py-28">
      <div className="container">
        <SectionHeading
          eyebrow="Fourteen personas"
          title="One limit each, enforced in code."
          lede="Eight human personas act like real people: hurried, forgetful, interrupted, expert or older. Six condition personas each add one access condition: reading, screen readers, keyboards, phones, zoom or a slow network. The three core personas are evaluated in full."
        />
        {(Object.keys(PERSONA_GROUPS) as PersonaGroup[]).map((group) => (
          <div key={group} className="mt-14">
            <h3 className="font-display text-xl font-bold tracking-tight text-ink">
              {PERSONA_GROUPS[group].title}
            </h3>
            <p className="mt-1 text-[0.9375rem] text-ink-2">{PERSONA_GROUPS[group].blurb}</p>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {personasIn(group).map((id) => {
                const p = PERSONAS[id];
                return (
                  <li
                    key={id}
                    className="card-chart-lg flex h-full flex-col p-5 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="flex items-start gap-3">
                      <PersonaIcon id={id} />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-x-2 font-mono text-[0.75rem] uppercase tracking-wide text-ink-3">
                          {p.code} · {p.axis}
                          {p.core && (
                            <span className="rounded-full bg-green px-2 py-0.5 text-[0.625rem] text-paper-raised">
                              core · fully evaluated
                            </span>
                          )}
                        </p>
                        <h4 className="mt-1 font-display text-lg font-bold tracking-tight text-ink">
                          {p.name}
                        </h4>
                      </div>
                    </div>
                    <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-2">{p.restriction}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

import { PERSONAS, type Finding, type PersonaId, type StepRecord } from "@/lib/api";

/**
 * The report as a file: Markdown built here, the same text as HTML for a
 * Word file (Word opens HTML saved as .doc), and PDF through the browser's
 * print dialog (Report.tsx's print styles). Nothing leaves the browser.
 */

export interface ReportData {
  page: string;
  generated: Date;
  totals: { problems: number; tasks: string; wcag: number; nielsen: number };
  checks: { name: string; kind: string; outcome: string; status: string }[];
  scanPages: {
    url: string;
    title?: string;
    error?: string | null;
    items: { level: string; criteria: string[]; kind: string; title: string; elements: string[]; fix?: string }[];
  }[];
  findings: Finding[];
  journeys: { name: string; mode: string; steps: StepRecord[] }[];
}

const personaName = (id: string) => PERSONAS[id as PersonaId]?.name ?? id;

function action(s: StepRecord): string {
  const a = s.executed_action;
  if (!a) return "nothing reached the page";
  if (a.action === "type") return `type "${a.text ?? ""}"`;
  if (a.action === "press") return `press ${a.key ?? ""}`;
  return `${a.action}${a.ref ? ` ${a.ref}` : ""}`;
}

export function toMarkdown(r: ReportData): string {
  const out: string[] = [
    `# SimUX report: ${r.page}`,
    "",
    `Generated ${r.generated.toLocaleString()} by SimUX (persona agents and a rule scan; findings grounded in WCAG 2.2 and Nielsen's heuristics).`,
    "",
    "## Summary",
    "",
    `- **Problems found:** ${r.totals.problems} (counted once per rule broken)`,
    `- **Persona tasks completed:** ${r.totals.tasks}`,
    `- **WCAG criteria broken:** ${r.totals.wcag}`,
    `- **Nielsen heuristics broken:** ${r.totals.nielsen} of 10`,
    "",
    "## Checks",
    "",
    ...r.checks.map((c) => `- **${c.name}** (${c.kind}): ${c.outcome}. Status: ${c.status}.`),
  ];
  if (r.findings.length) {
    out.push("", "## What the personas found", "");
    r.findings.forEach((f, i) => {
      out.push(`### ${i + 1}. ${f.problem ?? f.signal}`, "");
      out.push(`- **Severity:** ${f.severity} of 4 · **Found by:** ${personaName(f.persona)} · **Signal:** \`${f.signal}\``);
      if (f.fix) out.push(`- **Change:** ${f.fix}`);
      if (f.where.element || f.where.path) out.push(`- **Where:** ${[f.where.path, f.where.element].filter(Boolean).join(", ")}`);
      out.push(`- **Breaks:** ${f.candidate_criteria.join(", ") || "none mapped"}`);
      if (f.citations.length === 0) out.push("- **Ungrounded:** no guideline quote passed verification.");
      for (const c of f.citations) out.push(`- **${c.criterion_id}:** "${c.quote}"`);
      out.push("");
    });
  }
  for (const p of r.scanPages) {
    if (r.scanPages.indexOf(p) === 0) out.push("", "## Rule scan, page by page", "");
    out.push(`### ${p.title || "(no title)"} (${p.url})`, "");
    if (p.error) out.push(`Could not check this page: ${p.error}`, "");
    else if (p.items.length === 0) out.push("No problems found.", "");
    for (const it of p.items) {
      out.push(`- **${it.level}** · ${it.kind} · ${it.criteria.join(", ")}: ${it.title}`);
      if (it.fix) out.push(`  - Change: ${it.fix}`);
      if (it.elements.length) out.push(`  - Elements: ${it.elements.map((e) => `\`${e}\``).join(", ")}`);
    }
    out.push("");
  }
  if (r.journeys.length) {
    out.push("## Journeys", "");
    for (const j of r.journeys) {
      out.push(`### ${j.name} (${j.mode})`, "");
      if (j.steps.length === 0) out.push("No steps.");
      for (const s of j.steps) {
        const notes = [s.perturbation && `limit: ${s.perturbation}`, s.result !== "ok" && `result: ${s.result}`, s.goal_reached && "goal reached"];
        const extra = notes.filter(Boolean).join("; ");
        out.push(`${s.step}. ${action(s)}${extra ? ` (${extra})` : ""}${s.intended_action.thought ? `: ${s.intended_action.thought}` : ""}`);
      }
      out.push("");
    }
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s: string) =>
  escape(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`(.+?)`/g, "<code>$1</code>");

/** The subset toMarkdown writes (headings, bullets, nested bullets, numbered
 *  lines, paragraphs, bold, code) as HTML. */
export function markdownToHtml(md: string, title: string): string {
  const body: string[] = [];
  let list: "ul" | "ol" | null = null;
  const close = () => {
    if (list) body.push(`</${list}>`);
    list = null;
  };
  for (const line of md.split("\n")) {
    const h = line.match(/^(#{1,3}) (.*)$/);
    const ul = line.match(/^(\s*)- (.*)$/);
    const ol = line.match(/^\d+\. (.*)$/);
    if (h) {
      close();
      body.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
    } else if (ul || ol) {
      const want = ul ? "ul" : "ol";
      if (list !== want) {
        close();
        body.push(`<${want}>`);
        list = want;
      }
      const text = ul ? ul[2] : ol![1];
      body.push(ul && ul[1] ? `<li style="margin-left:1.5em">${inline(text)}</li>` : `<li>${inline(text)}</li>`);
    } else if (line.trim()) {
      close();
      body.push(`<p>${inline(line)}</p>`);
    } else close();
  }
  close();
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escape(title)}</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.4}h1{font-size:20pt}h2{font-size:15pt;margin-top:18pt}h3{font-size:12pt}code{font-family:Consolas,monospace;font-size:10pt}</style>
</head><body>${body.join("\n")}</body></html>`;
}

export function download(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function fileStem(page: string, generated: Date): string {
  const slug = page.replace(/^https?:\/\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 40) || "page";
  return `simux-report-${slug}-${generated.toISOString().slice(0, 10)}`;
}

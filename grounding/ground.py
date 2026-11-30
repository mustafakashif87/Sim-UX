"""Grounding (spec: Grounding pipeline, all six steps).

1. A detector emits a signal and its evidence steps (see agent/detectors).
2. `SignalMap` lists the candidate criteria for that signal.
3. `retrieve`/`retrieved_quotes` rank each candidate criterion's corpus text by
   word overlap against the evidence text, picking the best-matching sentence
   in place of the criterion's fixed `key_quote`. `open_retrieve` runs the same
   ranking over the whole corpus, with no candidate filter, for the "Missed
   criteria" review queue; its matches never reach a finding directly.
4. The LLM (step 4) is not called here; `ground_all`'s caller supplies
   `evidence_texts`, or omits it to keep the old fixed-`key_quote` behaviour.
5. `verify_quote` and `ground_finding` keep a citation only when its criterion is
   a candidate and its quote is an exact substring of the corpus entry. Anything
   else is dropped and the finding is marked ungrounded with lower confidence; it
   is still reported, never hidden.
6. `severity` is rule-based on Nielsen's 0 to 4 scale.

Retrieval is plain word-overlap (Jaccard) over sentences split from each
corpus entry's `text` — no embeddings, no network call, so grounding stays
pure and offline. With no evidence text (or no sentence scoring above zero) a
candidate's `key_quote` is used, exactly as the old stub did.
"""

import re
from dataclasses import dataclass, field
from pathlib import Path

import yaml

from agent.contracts import Citation, Finding

HERE = Path(__file__).parent
SIGNAL_MAP_PATH = HERE / "signal_map.yaml"
CORPUS_PATHS = (HERE / "corpus" / "wcag22.yaml", HERE / "corpus" / "nielsen.yaml")

# Spec: confidence starts at 0.9 for deterministic signals and 0.6 for
# model-judged ones, then is multiplied by the reproduction rate across runs.
START_CONFIDENCE = {"deterministic": 0.9, "model_judged": 0.6}

# The spec says an ungrounded finding gets "lower confidence" without a number.
# Halving is our choice; change it here and in the report together.
UNGROUNDED_FACTOR = 0.5


def normalise(text: str) -> str:
    """Collapse runs of whitespace. The only change allowed before comparing."""
    return " ".join(text.split())


@dataclass(frozen=True)
class CorpusEntry:
    id: str
    source: str  # "WCAG" or "Nielsen", the Citation.source values
    title: str
    url: str
    text: str
    key_quote: str


class Corpus:
    def __init__(self, entries: list[CorpusEntry]):
        self._by_id = {e.id: e for e in entries}
        if len(self._by_id) != len(entries):
            raise ValueError("duplicate corpus entry id")

    def __contains__(self, criterion_id: str) -> bool:
        return criterion_id in self._by_id

    def __len__(self) -> int:
        return len(self._by_id)

    def get(self, criterion_id: str) -> CorpusEntry:
        return self._by_id[criterion_id]

    def ids(self) -> list[str]:
        return list(self._by_id)

    @classmethod
    def load(cls, paths=CORPUS_PATHS) -> "Corpus":
        entries = []
        for path in paths:
            for raw in yaml.safe_load(Path(path).read_text(encoding="utf-8")):
                entries.append(
                    CorpusEntry(
                        id=raw["id"],
                        source=raw["source"],
                        title=raw["title"],
                        url=raw["url"],
                        text=normalise(raw["text"]),
                        key_quote=normalise(raw["key_quote"]),
                    )
                )
        return cls(entries)


@dataclass(frozen=True)
class SignalEntry:
    source: str
    type: str
    criteria: list[str]
    # Other personas whose runs also use this detector (P10 reuses P1's
    # duplicate_submission; P6 reuses P7's reflow_failure).
    also: tuple[str, ...] = ()


class SignalMap:
    def __init__(self, signals: dict[str, SignalEntry]):
        self._signals = signals

    def __contains__(self, signal: str) -> bool:
        return signal in self._signals

    def signals(self) -> list[str]:
        return list(self._signals)

    def entry(self, signal: str) -> SignalEntry:
        return self._signals[signal]

    def candidates(self, signal: str) -> list[str]:
        """Candidate criterion IDs for a signal, in the map's order."""
        return list(self._signals[signal].criteria)

    @classmethod
    def load(cls, path=SIGNAL_MAP_PATH) -> "SignalMap":
        raw = yaml.safe_load(Path(path).read_text(encoding="utf-8"))["signals"]
        return cls(
            {
                k: SignalEntry(
                    v["source"], v["type"], list(v["criteria"]), tuple(v.get("also", ()))
                )
                for k, v in raw.items()
            }
        )

    def check_against(self, corpus: Corpus) -> list[str]:
        """Criteria the map lists that the corpus lacks (empty when consistent)."""
        return sorted({c for s in self._signals.values() for c in s.criteria if c not in corpus})


def default_corpus() -> Corpus:
    return Corpus.load()


def default_signal_map() -> SignalMap:
    return SignalMap.load()


def verify_quote(quote: str, entry: CorpusEntry) -> bool:
    """True only when the quote is an exact substring of the entry's text.

    Case, punctuation and wording must match; only whitespace runs are collapsed.
    A paraphrase fails (spec: Unit tests).
    """
    q = normalise(quote)
    return bool(q) and q in entry.text


_WORD_RE = re.compile(r"[a-z0-9]+")


def _tokens(text: str) -> set[str]:
    return set(_WORD_RE.findall(text.lower()))


def _jaccard(a: set[str], b: set[str]) -> float:
    """|intersection| / |union|; 0 when either side is empty."""
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def split_sentences(text: str) -> list[str]:
    """Split on '. ', '! ' or '? ' followed by a capital letter or digit, so a
    decimal like "2.4.3" or an abbreviation mid-sentence rarely splits."""
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", normalise(text))
    return [p.strip() for p in parts if p.strip()]


def retrieve(evidence_text: str, entry: CorpusEntry) -> str:
    """The sentence of `entry.text` closest to `evidence_text` by word overlap
    (spec: Grounding pipeline, step 3). Falls back to `entry.key_quote` when
    there is no evidence text or no sentence scores above zero, so a candidate
    with nothing to rank against behaves exactly like the old fixed lookup.
    """
    if not evidence_text.strip():
        return entry.key_quote
    candidates = split_sentences(entry.text)
    if entry.key_quote not in candidates:
        candidates.append(entry.key_quote)
    evidence_tokens = _tokens(evidence_text)
    best, best_score = entry.key_quote, 0.0
    for sentence in candidates:
        score = _jaccard(evidence_tokens, _tokens(sentence))
        if score > best_score:
            best, best_score = sentence, score
    return best


def open_retrieve(
    evidence_text: str, corpus: Corpus, *, exclude: frozenset[str] = frozenset(), top_n: int = 3
) -> list[tuple[str, str, float]]:
    """The `top_n` corpus criteria whose text best matches `evidence_text`, with
    no candidate-ID filter (spec: "Missed criteria", an open retrieval pass).

    Returns `(criterion_id, sentence, score)` sorted by score descending, score
    in (0, 1]; zero-scoring entries are left out. These are suggestions for a
    person's review queue, never a finding's citation.
    """
    if not evidence_text.strip():
        return []
    evidence_tokens = _tokens(evidence_text)
    scored = []
    for criterion_id in corpus.ids():
        if criterion_id in exclude:
            continue
        entry = corpus.get(criterion_id)
        candidates = split_sentences(entry.text) or [entry.key_quote]
        best, best_score = entry.key_quote, 0.0
        for sentence in candidates:
            score = _jaccard(evidence_tokens, _tokens(sentence))
            if score > best_score:
                best, best_score = sentence, score
        if best_score > 0:
            scored.append((criterion_id, best, best_score))
    scored.sort(key=lambda row: row[2], reverse=True)
    return scored[:top_n]


def start_confidence(signal_type: str, reproduction_rate: float = 1.0) -> float:
    """0.9 or 0.6 by signal type, times the k/5 reproduction rate."""
    return START_CONFIDENCE[signal_type] * reproduction_rate


def severity(
    *,
    task_completed: bool,
    data_loss: bool = False,
    steps: int = 0,
    shortest_steps: int = 0,
    cosmetic: bool = False,
) -> int:
    """Nielsen's scale as the spec states it: 4 task blocked; 3 task completed
    with data loss or more than twice the shortest path; 2 recoverable friction;
    1 cosmetic."""
    if not task_completed:
        return 4
    if data_loss or (shortest_steps > 0 and steps > 2 * shortest_steps):
        return 3
    return 1 if cosmetic else 2


@dataclass(frozen=True)
class GroundingReport:
    finding: Finding
    grounded: bool
    dropped: list[tuple[str, str]] = field(default_factory=list)  # (criterion_id, reason)


def ground_finding(
    finding: Finding,
    corpus: Corpus,
    quotes: dict[str, str],
    *,
    ungrounded_factor: float = UNGROUNDED_FACTOR,
) -> GroundingReport:
    """Attach the citations that pass verification; mark the rest ungrounded.

    `quotes` maps a criterion ID to the quote written for it. A citation is kept
    when the ID is in the finding's candidate set, the corpus has the entry, and
    the quote is an exact substring of that entry. If none survive, the finding
    keeps no citations and its confidence is multiplied by `ungrounded_factor`.
    """
    kept: list[Citation] = []
    dropped: list[tuple[str, str]] = []
    for criterion_id, quote in quotes.items():
        if criterion_id not in finding.candidate_criteria:
            dropped.append((criterion_id, "not a candidate for this signal"))
        elif criterion_id not in corpus:
            dropped.append((criterion_id, "not in the corpus"))
        else:
            entry = corpus.get(criterion_id)
            if verify_quote(quote, entry):
                kept.append(Citation(source=entry.source, criterion_id=criterion_id, quote=quote))
            else:
                dropped.append((criterion_id, "quote is not in the corpus text"))
    grounded = bool(kept)
    update = {"citations": kept}
    if not grounded:
        update["confidence"] = finding.confidence * ungrounded_factor
    return GroundingReport(Finding(**{**finding.model_dump(), **update}), grounded, dropped)


def key_quotes(signal_map: SignalMap, corpus: Corpus, signal: str) -> dict[str, str]:
    """Each candidate's verbatim `key_quote`, with no evidence text to rank by."""
    return retrieved_quotes(signal_map, corpus, signal, "")


def retrieved_quotes(
    signal_map: SignalMap, corpus: Corpus, signal: str, evidence_text: str = ""
) -> dict[str, str]:
    """Each candidate's best-matching passage for `evidence_text` (`retrieve`),
    or its `key_quote` when `evidence_text` is empty. `key_quotes` is this with
    no evidence text, kept as the explicit old name."""
    return {
        c: retrieve(evidence_text, corpus.get(c))
        for c in signal_map.candidates(signal)
        if c in corpus
    }


def ground_all(
    findings: list[Finding],
    corpus: Corpus | None = None,
    signal_map: SignalMap | None = None,
    evidence_texts: dict[str, str] | None = None,
) -> list[GroundingReport]:
    """Ground each detector finding with a quote per candidate criterion.

    `evidence_texts` maps a finding's `finding_id` to the run text its
    evidence steps logged, used to pick the best-matching passage per
    candidate (`retrieved_quotes`); a finding missing from it, or the
    argument left as None, falls back to the fixed `key_quote` (`key_quotes`),
    exactly as before retrieval existed.

    A signal the map does not list gets no quotes, so its finding is reported
    ungrounded with lower confidence rather than dropped.
    """
    corpus = corpus or default_corpus()
    signal_map = signal_map or default_signal_map()
    evidence_texts = evidence_texts or {}
    reports = []
    for f in findings:
        if f.signal not in signal_map:
            quotes = {}
        else:
            text = evidence_texts.get(f.finding_id, "")
            quotes = retrieved_quotes(signal_map, corpus, f.signal, text)
        reports.append(ground_finding(f, corpus, quotes))
    return reports

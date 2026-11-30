"""Grounding stub: map, corpus, quote verification, severity. No LLM, no browser."""

import pytest

from agent.contracts import Finding
from grounding import (
    default_corpus,
    default_signal_map,
    ground_all,
    ground_finding,
    key_quotes,
    open_retrieve,
    retrieve,
    retrieved_quotes,
    severity,
    start_confidence,
    verify_quote,
)

CORPUS = default_corpus()
SIGNALS = default_signal_map()

# Spec, persona tables: the signals each persona is expected to produce.
P1 = [
    "data_loss_on_error",
    "error_not_identified",
    "error_not_actionable",
    "duplicate_submission",
    "destructive_without_confirm",
    "no_way_back",
]
P2 = ["recall_required", "lost_location", "no_progress_indicator"]
P3 = ["label_unintelligible", "instruction_unintelligible", "system_language"]
# test-app/SEEDED_BUGS.md, "Expected signal" for SB-01 to SB-05.
FIXTURE_SIGNALS = ["image-alt", "button-name", "label", "keyboard_trap", "unreachable_control"]


def finding(signal="data_loss_on_error", confidence=0.9) -> Finding:
    return Finding(
        finding_id="r1-" + signal,
        persona="error_prone",
        page="signup-a.html",
        signal=signal,
        evidence_steps=[2],
        candidate_criteria=SIGNALS.candidates(signal),
        severity=3,
        confidence=confidence,
        baseline_reproduced=False,
    )


class TestSignalMap:
    @pytest.mark.parametrize("signal", P1 + P2 + P3 + FIXTURE_SIGNALS)
    def test_every_spec_signal_is_mapped(self, signal):
        assert signal in SIGNALS and SIGNALS.candidates(signal)

    def test_every_candidate_is_in_the_corpus(self):
        assert SIGNALS.check_against(CORPUS) == []

    def test_types_are_known(self):
        assert {SIGNALS.entry(s).type for s in SIGNALS.signals()} <= {
            "deterministic",
            "model_judged",
        }

    def test_model_judged_signals_match_the_spec(self):
        # error_not_actionable and system_language became rule-based on
        # 22 Nov 2026 (spec, P1 and P3 tables), so P1 to P3 need no judge model.
        judged = {s for s in SIGNALS.signals() if SIGNALS.entry(s).type == "model_judged"}
        assert judged == set()

    def test_nielsen_only_signals_have_no_wcag(self):
        # Spec: no_way_back and system_language have no WCAG criterion.
        for signal in ("no_way_back", "system_language"):
            assert all(c.startswith("Nielsen") for c in SIGNALS.candidates(signal))


class TestCorpus:
    def test_key_quote_is_verbatim_in_text(self):
        for criterion_id in CORPUS.ids():
            entry = CORPUS.get(criterion_id)
            assert verify_quote(entry.key_quote, entry), criterion_id

    def test_entries_carry_a_source_and_a_url(self):
        for criterion_id in CORPUS.ids():
            entry = CORPUS.get(criterion_id)
            assert entry.source in ("WCAG", "Nielsen") and entry.url.startswith("https://")
            assert criterion_id.startswith(entry.source)

    def test_nielsen_excerpts_stay_short(self):
        # NN/g owns the article: keep short attributed excerpts, not the text.
        for criterion_id in CORPUS.ids():
            if criterion_id.startswith("Nielsen"):
                assert len(CORPUS.get(criterion_id).text.split()) <= 60

    def test_wcag_text_has_no_html_leftovers(self):
        for criterion_id in CORPUS.ids():
            assert "<" not in CORPUS.get(criterion_id).text


class TestVerifyQuote:
    entry = CORPUS.get("WCAG 3.3.1")

    def test_exact_substring_passes(self):
        assert verify_quote("the item that is in error is identified", self.entry)

    def test_whitespace_runs_are_collapsed(self):
        assert verify_quote("the item that  is in\nerror is identified", self.entry)

    def test_paraphrase_is_rejected(self):
        assert not verify_quote(
            "the field in error must be named and described in text", self.entry
        )

    def test_case_change_is_rejected(self):
        assert not verify_quote("The Item That Is In Error Is Identified", self.entry)

    def test_empty_quote_is_rejected(self):
        assert not verify_quote("   ", self.entry)


class TestGroundFinding:
    def test_verified_quote_becomes_a_citation(self):
        f = finding()
        report = ground_finding(f, CORPUS, key_quotes(SIGNALS, CORPUS, f.signal))
        assert report.grounded and report.dropped == []
        assert {c.criterion_id for c in report.finding.citations} == {"Nielsen 9", "WCAG 3.3.7"}
        assert {c.source for c in report.finding.citations} == {"Nielsen", "WCAG"}
        assert report.finding.confidence == 0.9

    @pytest.mark.parametrize("signal", P1 + P2 + P3 + FIXTURE_SIGNALS)
    def test_key_quotes_ground_every_mapped_signal(self, signal):
        f = finding(signal)
        report = ground_finding(f, CORPUS, key_quotes(SIGNALS, CORPUS, signal))
        assert report.grounded and report.dropped == []

    def test_paraphrased_quote_is_dropped_and_finding_is_ungrounded(self):
        f = finding()
        report = ground_finding(f, CORPUS, {"WCAG 3.3.7": "users should not retype their data"})
        assert not report.grounded and report.finding.citations == []
        assert report.dropped == [("WCAG 3.3.7", "quote is not in the corpus text")]
        assert report.finding.confidence == pytest.approx(0.45)

    def test_ungrounded_finding_is_still_returned(self):
        f = finding()
        report = ground_finding(f, CORPUS, {})
        assert report.finding.signal == f.signal and report.finding.evidence_steps == [2]

    def test_criterion_outside_the_candidates_is_dropped(self):
        f = finding()
        quote = CORPUS.get("WCAG 3.3.1").key_quote
        report = ground_finding(f, CORPUS, {"WCAG 3.3.1": quote})
        assert not report.grounded
        assert report.dropped == [("WCAG 3.3.1", "not a candidate for this signal")]

    def test_one_good_quote_keeps_the_finding_grounded(self):
        f = finding()
        quotes = {
            "Nielsen 9": CORPUS.get("Nielsen 9").key_quote,
            "WCAG 3.3.7": "made up wording",
        }
        report = ground_finding(f, CORPUS, quotes)
        assert report.grounded and len(report.finding.citations) == 1
        assert report.finding.confidence == 0.9
        assert [d[0] for d in report.dropped] == ["WCAG 3.3.7"]

    def test_quote_from_another_entry_is_rejected(self):
        f = finding()
        report = ground_finding(f, CORPUS, {"WCAG 3.3.7": CORPUS.get("Nielsen 9").key_quote})
        assert not report.grounded


class TestRetrieval:
    # Nielsen 3's text is three sentences; key_quote is the first.
    entry = CORPUS.get("Nielsen 3")

    def test_no_evidence_text_falls_back_to_key_quote(self):
        assert retrieve("", self.entry) == self.entry.key_quote

    def test_no_overlap_falls_back_to_key_quote(self):
        assert retrieve("zzz qqq xyz", self.entry) == self.entry.key_quote

    def test_matching_evidence_picks_a_better_sentence_than_key_quote(self):
        quote = retrieve("the user needed an emergency exit from the unwanted action", self.entry)
        assert quote != self.entry.key_quote
        assert "emergency exit" in quote

    def test_retrieved_sentence_is_still_an_exact_substring(self):
        quote = retrieve("emergency exit unwanted action process", self.entry)
        assert verify_quote(quote, self.entry)

    def test_retrieved_quotes_with_no_evidence_matches_key_quotes(self):
        for signal in P1 + P2 + P3 + FIXTURE_SIGNALS:
            assert retrieved_quotes(SIGNALS, CORPUS, signal, "") == key_quotes(
                SIGNALS, CORPUS, signal
            )

    def test_retrieved_quotes_only_covers_the_signals_candidates(self):
        quotes = retrieved_quotes(SIGNALS, CORPUS, "no_way_back", "emergency exit")
        assert set(quotes) == {"Nielsen 3"}

    def test_open_retrieve_finds_a_plausible_non_candidate_criterion(self):
        # "no_way_back" only maps to Nielsen 3; an evidence text about
        # feedback and system status should surface Nielsen 1 instead.
        hits = open_retrieve("the design kept users informed about what is going on", CORPUS)
        assert hits
        assert hits[0][0] == "Nielsen 1"
        assert 0 < hits[0][2] <= 1

    def test_open_retrieve_respects_exclude(self):
        hits = open_retrieve(
            "the design kept users informed about what is going on",
            CORPUS,
            exclude=frozenset({"Nielsen 1"}),
        )
        assert all(cid != "Nielsen 1" for cid, _, _ in hits)

    def test_open_retrieve_empty_evidence_is_empty(self):
        assert open_retrieve("", CORPUS) == []

    def test_open_retrieve_never_returns_zero_scores(self):
        for _, _, score in open_retrieve("completely unrelated nonsense text", CORPUS):
            assert score > 0


class TestGroundAllWithEvidence:
    def test_evidence_text_changes_the_citation_quote(self):
        f = finding("no_way_back")
        evidence = "the user needed an emergency exit from the unwanted action"
        (report,) = ground_all([f], evidence_texts={f.finding_id: evidence})
        assert report.grounded
        (citation,) = report.finding.citations
        assert citation.criterion_id == "Nielsen 3"
        assert "emergency exit" in citation.quote
        assert citation.quote != CORPUS.get("Nielsen 3").key_quote

    def test_missing_finding_id_falls_back_to_key_quote(self):
        f = finding("no_way_back")
        (with_text,) = ground_all([f], evidence_texts={})
        (without_text,) = ground_all([f])
        assert with_text.finding.citations == without_text.finding.citations

    def test_default_call_is_unchanged_by_the_new_parameter(self):
        # ground_all with no evidence_texts must match the pre-retrieval stub
        # exactly: same citations as key_quotes would have produced.
        f = finding("data_loss_on_error")
        (report,) = ground_all([f])
        expected = ground_finding(f, CORPUS, key_quotes(SIGNALS, CORPUS, f.signal))
        assert report.finding.citations == expected.finding.citations


class TestSeverityAndConfidence:
    def test_blocked_task_is_4(self):
        assert severity(task_completed=False) == 4

    def test_data_loss_is_3(self):
        assert severity(task_completed=True, data_loss=True) == 3

    def test_more_than_twice_the_shortest_path_is_3(self):
        assert severity(task_completed=True, steps=9, shortest_steps=4) == 3
        assert severity(task_completed=True, steps=8, shortest_steps=4) == 2

    def test_recoverable_friction_is_2_and_cosmetic_is_1(self):
        assert severity(task_completed=True) == 2
        assert severity(task_completed=True, cosmetic=True) == 1

    def test_confidence_starts_by_type_and_scales_by_reproduction(self):
        assert start_confidence("deterministic") == 0.9
        assert start_confidence("model_judged") == 0.6
        assert start_confidence("deterministic", 4 / 5) == pytest.approx(0.72)


class TestGroundAll:
    def test_mapped_signals_are_grounded(self):
        reports = ground_all([finding("data_loss_on_error"), finding("duplicate_submission")])
        assert [r.grounded for r in reports] == [True, True]
        for r in reports:
            assert {c.criterion_id for c in r.finding.citations} == set(
                r.finding.candidate_criteria
            )
            assert r.finding.confidence == 0.9

    def test_unmapped_signal_is_kept_but_ungrounded(self):
        f = finding("data_loss_on_error").model_copy(update={"signal": "not_in_the_map"})
        (report,) = ground_all([f])
        assert not report.grounded and report.finding.citations == []
        assert report.finding.confidence == pytest.approx(0.45)

    def test_order_is_kept(self):
        signals = ["duplicate_submission", "data_loss_on_error"]
        assert [r.finding.signal for r in ground_all([finding(s) for s in signals])] == signals

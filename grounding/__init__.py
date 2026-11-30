"""Grounding: map a signal to candidate criteria, retrieve and quote the corpus,
verify the quote.

Spec: Grounding pipeline, all six steps. Retrieval (`retrieve`, `open_retrieve`)
is word-overlap ranking over the corpus, not embeddings.
"""

from grounding.ground import (
    Corpus,
    CorpusEntry,
    GroundingReport,
    SignalMap,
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

__all__ = [
    "Corpus",
    "CorpusEntry",
    "GroundingReport",
    "SignalMap",
    "default_corpus",
    "default_signal_map",
    "ground_all",
    "ground_finding",
    "key_quotes",
    "open_retrieve",
    "retrieve",
    "retrieved_quotes",
    "severity",
    "start_confidence",
    "verify_quote",
]

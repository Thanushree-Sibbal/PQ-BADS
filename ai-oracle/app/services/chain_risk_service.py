"""Read-only wallet reputation lookup for the QuantumShield snapshot.

The source archive includes precomputed Isolation Forest scores built from
GraphSAGE and LSTM wallet embeddings. This service treats those scores as an
advisory reputation signal; it does not claim to score the live Ethereum
mempool or retrain the upstream models.
"""

from __future__ import annotations

import csv
from functools import lru_cache
from pathlib import Path


RISK_SNAPSHOT = Path(__file__).resolve().parents[2] / "datasets" / "chain_wallet_risk_scores.csv"


class ChainRiskService:
    def __init__(self, snapshot: Path = RISK_SNAPSHOT):
        self.snapshot = snapshot
        self._scores: dict[str, dict] = {}
        self._load()

    def _load(self) -> None:
        if not self.snapshot.exists():
            return
        with self.snapshot.open("r", newline="", encoding="utf-8") as stream:
            for row in csv.DictReader(stream):
                wallet = row.get("wallet", "").strip().lower()
                if not wallet:
                    continue
                try:
                    anomaly_score = float(row["anomaly_score"])
                    prediction = int(row["prediction"])
                except (KeyError, TypeError, ValueError):
                    continue
                risk_score = max(0, min(1000, round((0.5 - anomaly_score) * 1000)))
                self._scores[wallet] = {
                    "prediction": prediction,
                    "anomalyScore": round(anomaly_score, 6),
                    "riskScore": risk_score,
                    "riskLevel": self._risk_level(risk_score),
                    "source": "GraphSAGE + LSTM embeddings / Isolation Forest snapshot",
                }

    @staticmethod
    def _risk_level(score: int) -> str:
        if score >= 850:
            return "CRITICAL"
        if score >= 600:
            return "HIGH"
        if score >= 300:
            return "MEDIUM"
        return "LOW"

    def lookup(self, wallet: str | None) -> dict | None:
        if not wallet:
            return None
        return self._scores.get(wallet.strip().lower())


@lru_cache(maxsize=1)
def get_chain_risk_service() -> ChainRiskService:
    return ChainRiskService()

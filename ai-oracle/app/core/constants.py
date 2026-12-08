from __future__ import annotations

"""
Shared constants used across the AI Oracle.
"""

MODEL_NAME = "RandomForestClassifier"

FEATURE_COLUMNS = [
    "amount",
    "hour_of_day",
    "transaction_frequency",
    "wallet_risk_score",
    "sender_blocked",
    "receiver_blocked",
    "historical_transaction_count",
]

MIN_RISK_SCORE = 0
MAX_RISK_SCORE = 1000

DEFAULT_APPROVED_THRESHOLD = 300
DEFAULT_QUARANTINED_THRESHOLD = 700

HEALTH_STATUS = "healthy"
SERVICE_NAME = "AI Oracle"
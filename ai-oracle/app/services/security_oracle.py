from __future__ import annotations

from app.core.config import get_settings
from app.security.flashloan_detector import detect_flash_loan
from app.security.replay_detector import detect_replay
from app.security.spoofing_detector import detect_spoofing
from app.services.graph_temporal_service import get_graph_temporal_service


class SecurityOracle:
    def __init__(self) -> None:
        self.settings = get_settings()
        self.predictor = get_graph_temporal_service()

    def evaluate(self, transaction: dict) -> dict:
        model = self.predictor.predict(transaction)
        signals = {
            "replay": detect_replay(transaction),
            "spoofing": detect_spoofing(transaction),
            "flash_loan": detect_flash_loan(transaction),
            "pqIntegrity": bool(transaction.get("pqVerified", False)),
            "senderBlocked": bool(transaction.get("senderBlocked", False)),
            "receiverBlocked": bool(transaction.get("receiverBlocked", False)),
        }

        hard_attack = next(
            (
                name
                for name in ("replay", "spoofing", "flash_loan")
                if signals[name]
            ),
            None,
        )
        if not signals["pqIntegrity"] or signals["senderBlocked"] or signals["receiverBlocked"]:
            probability = 1.0
            attack_type = (
                "invalid_signature"
                if not signals["pqIntegrity"]
                else "blocked_wallet"
            )
            security_status = "MALICIOUS"
        elif hard_attack in ("replay", "spoofing"):
            probability = 1.0
            attack_type = hard_attack
            security_status = "MALICIOUS"
        else:
            probability = max(
                model["probability"],
                0.70 if signals["flash_loan"] else 0.0,
            )
            attack_type = (
                hard_attack
                if hard_attack
                else model["attackType"]
            )
            if probability < self.settings.NORMAL_THRESHOLD:
                security_status = "NORMAL"
            elif probability < self.settings.MALICIOUS_THRESHOLD:
                security_status = "SUSPICIOUS"
            else:
                security_status = "MALICIOUS"

        decision = {
            "NORMAL": "APPROVED",
            "SUSPICIOUS": (
                "REVIEW"
                if self.settings.SUSPICIOUS_ACTION == "HOLD"
                else "APPROVED"
            ),
            "MALICIOUS": "REJECTED",
        }[security_status]
        reasons = [
            f"{name.replace('_', ' ').title()} detected."
            for name in ("replay", "spoofing", "flash_loan")
            if signals[name]
        ]
        if not signals["pqIntegrity"]:
            reasons.append("Post-Quantum signature verification failed.")
        if signals["senderBlocked"] or signals["receiverBlocked"]:
            reasons.append("A transaction wallet is blocked on-chain.")
        if not reasons:
            reasons.append(
                f"Fused graph-temporal anomaly probability is {probability:.3f}."
            )
        return {
            "prediction": int(security_status != "NORMAL"),
            "label": (
                "Normal"
                if security_status == "NORMAL"
                else "Suspicious"
            ),
            "probability": round(probability, 6),
            "confidence": round(
                max(probability, 1.0 - probability) * 100,
                2,
            ),
            "riskScore": round(probability * 1000),
            "decision": decision,
            "securityStatus": security_status,
            "attackType": attack_type,
            "securitySignals": signals,
            "reasons": reasons,
            "classProbabilities": model["classProbabilities"],
            "inferenceLatencyMs": model["inferenceLatencyMs"],
        }


_security_oracle = SecurityOracle()


def get_security_oracle() -> SecurityOracle:
    return _security_oracle

"""
explanation_service.py

Enterprise Explainable AI Service

Converts model predictions and transaction features
into human-readable explanations.
"""

from __future__ import annotations

from app.services.decision_service import get_decision_service
from app.services.chain_risk_service import get_chain_risk_service


class ExplanationService:

    def __init__(self):

        self.decision_service = get_decision_service()
        self.chain_risk_service = get_chain_risk_service()

    # -----------------------------------------------------

    @staticmethod
    def generate_reasons(transaction, decision):

        reasons = []

        # =================================================
        # 1. HARD SECURITY SIGNALS
        # =================================================

        if not transaction.get("pqVerified", True):

            reasons.append(
                "Post-Quantum signature verification failed."
            )

        if transaction.get("senderBlocked", False):

            reasons.append(
                "Sender wallet is present in the blocked wallet registry."
            )

        if transaction.get("receiverBlocked", False):

            reasons.append(
                "Receiver wallet is present in the blocked wallet registry."
            )

        for label, key in (("Sender", "senderChainRisk"), ("Receiver", "receiverChainRisk")):
            signal = transaction.get(key)
            if signal and signal.get("prediction") == -1:
                reasons.append(
                    f"{label} wallet is flagged by the imported graph/sequence anomaly snapshot "
                    f"(risk {signal['riskScore']}/1000)."
                )

        # =================================================
        # 2. PLATFORM TRUST
        # =================================================

        if not transaction.get(
            "senderKnownToSystem",
            True
        ):

            reasons.append(
                "Sender wallet is not registered with the platform."
            )

        if not transaction.get(
            "receiverKnownToSystem",
            True
        ):

            reasons.append(
                "Receiver wallet is not registered with the platform."
            )

        if not transaction.get(
            "senderVerified",
            True
        ):

            reasons.append(
                "Sender wallet has not completed all verification requirements."
            )

        if not transaction.get(
            "receiverVerified",
            True
        ):

            reasons.append(
                "Receiver wallet has not completed all verification requirements."
            )

        # =================================================
        # 3. HISTORICAL WALLET REPUTATION
        # =================================================

        sender_rejected = transaction.get(
            "senderRejectedTxCount",
            0
        )

        sender_quarantined = transaction.get(
            "senderQuarantinedTxCount",
            0
        )

        receiver_rejected = transaction.get(
            "receiverRejectedTxCount",
            0
        )

        receiver_quarantined = transaction.get(
            "receiverQuarantinedTxCount",
            0
        )

        sender_historical_risk = transaction.get(
            "senderHistoricalRisk",
            0
        )

        receiver_historical_risk = transaction.get(
            "receiverHistoricalRisk",
            0
        )

        if sender_rejected > 0:

            reasons.append(
                f"Sender wallet has "
                f"{sender_rejected} previously rejected "
                f"transaction(s)."
            )

        if sender_quarantined > 0:

            reasons.append(
                f"Sender wallet has "
                f"{sender_quarantined} previously quarantined "
                f"transaction(s)."
            )

        if receiver_rejected > 0:

            reasons.append(
                f"Receiver wallet has "
                f"{receiver_rejected} previously rejected "
                f"transaction(s)."
            )

        if receiver_quarantined > 0:

            reasons.append(
                f"Receiver wallet has "
                f"{receiver_quarantined} previously quarantined "
                f"transaction(s)."
            )

        # Historical risk is 0-1000

        if sender_historical_risk >= 850:

            reasons.append(
                "Sender wallet has critical historical behavioural risk."
            )

        elif sender_historical_risk >= 600:

            reasons.append(
                "Sender wallet has high historical behavioural risk."
            )

        elif sender_historical_risk >= 300:

            reasons.append(
                "Sender wallet has elevated historical behavioural risk."
            )

        if receiver_historical_risk >= 850:

            reasons.append(
                "Receiver wallet has critical historical behavioural risk."
            )

        elif receiver_historical_risk >= 600:

            reasons.append(
                "Receiver wallet has high historical behavioural risk."
            )

        elif receiver_historical_risk >= 300:

            reasons.append(
                "Receiver wallet has elevated historical behavioural risk."
            )

        # =================================================
        # 4. COMBINED WALLET RISK
        # =================================================

        wallet_risk = transaction.get(
            "walletRiskScore",
            0
        )

        if wallet_risk >= 850:

            reasons.append(
                "Combined wallet reputation indicates critical risk."
            )

        elif wallet_risk >= 600:

            reasons.append(
                "Combined wallet reputation indicates high risk."
            )

        elif wallet_risk >= 300:

            reasons.append(
                "Combined wallet reputation indicates elevated risk."
            )

        # =================================================
        # 5. TRANSACTION VELOCITY
        # =================================================

        rapid_count = transaction.get(
            "rapidTransactionCount",
            0
        )

        if rapid_count >= 5:

            reasons.append(
                "Rapid transaction behaviour detected."
            )

        # =================================================
        # 6. AMOUNT BEHAVIOUR
        # =================================================

        deviation = transaction.get(
            "deviationFromAverage",
            0
        )

        if deviation > 2:

            reasons.append(
                "Transaction amount deviates significantly "
                "from the sender's historical behaviour."
            )

        # =================================================
        # 7. ENVIRONMENTAL RISK
        # =================================================

        if transaction.get(
            "geoRiskScore",
            0
        ) >= 70:

            reasons.append(
                "High geographic risk detected."
            )

        if transaction.get(
            "deviceRiskScore",
            0
        ) >= 70:

            reasons.append(
                "High device risk detected."
            )

        # =================================================
        # 8. RECEIVER / RELATIONSHIP SIGNALS
        # =================================================

        if transaction.get(
            "newReceiver",
            False
        ):

            reasons.append(
                "Transaction involves a receiver unknown "
                "to the platform."
            )

        # IMPORTANT:
        # First interaction alone is informational.
        # It must NOT automatically be treated as suspicious.

        first_interaction = transaction.get(
            "firstTransactionBetweenWallets",
            False
        )

        if (
            first_interaction
            and decision != "APPROVED"
        ):

            reasons.append(
                "This is the first successful transaction "
                "relationship observed between these wallets."
            )

        # =================================================
        # 9. TIME / SMART CONTRACT SIGNALS
        # =================================================

        if transaction.get(
            "unusualTime",
            False
        ):

            reasons.append(
                "Transaction occurred during an unusual time period."
            )

        if transaction.get(
            "smartContractInteraction",
            False
        ):

            reasons.append(
                "Smart contract interaction detected."
            )

        # =================================================
        # 10. FALLBACK EXPLANATION
        # =================================================

        if not reasons:

            if decision == "APPROVED":

                reasons.append(
                    "Transaction behaviour matches "
                    "historical legitimate activity."
                )

            elif decision == "REVIEW":

                reasons.append(
                    "Machine learning analysis identified "
                    "mild anomalous behaviour requiring review."
                )

            elif decision == "QUARANTINED":

                reasons.append(
                    "Machine learning analysis identified "
                    "multiple suspicious behavioural patterns."
                )

            elif decision == "REJECTED":

                reasons.append(
                    "Machine learning analysis classified "
                    "the transaction as highly anomalous."
                )

        return reasons

    # -----------------------------------------------------

    def explain(self, transaction):

        sender_chain_risk = self.chain_risk_service.lookup(
            transaction.get("senderAddress")
        )
        receiver_chain_risk = self.chain_risk_service.lookup(
            transaction.get("receiverAddress")
        )
        chain_scores = [
            signal["riskScore"]
            for signal in (sender_chain_risk, receiver_chain_risk)
            if signal is not None
        ]
        if chain_scores:
            transaction = dict(transaction)
            transaction["walletRiskScore"] = max(
                int(transaction.get("walletRiskScore", 0)), *chain_scores
            )
            score = transaction["walletRiskScore"]
            transaction["walletRiskCategory"] = (
                3 if score >= 850 else 2 if score >= 600 else 1 if score >= 300 else 0
            )
            transaction["senderChainRisk"] = sender_chain_risk
            transaction["receiverChainRisk"] = receiver_chain_risk

        decision = self.decision_service.evaluate(
            transaction
        )

        reasons = self.generate_reasons(
            transaction,
            decision["decision"]
        )

        reasons.extend(
            reason
            for reason in decision["reasons"]
            if reason not in reasons
        )
        decision["reasons"] = reasons
        decision["chainWalletSignals"] = {
            "sender": sender_chain_risk,
            "receiver": receiver_chain_risk,
            "snapshotAvailable": bool(sender_chain_risk or receiver_chain_risk),
        }

        decision["summary"] = (
            f"{decision['securityStatus']} / {decision['decision']} "
            f"(P(anomaly): {decision['probability']:.3f}, "
            f"risk score: {decision['riskScore']}/1000)"
        )

        return decision


_explanation_service = ExplanationService()


def get_explanation_service():

    return _explanation_service

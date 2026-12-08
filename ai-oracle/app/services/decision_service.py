"""
decision_service.py

AI Oracle Decision Service

Responsibilities
----------------
1. Obtain anomaly probability from the ML model
2. Convert probability to canonical 0-1000 risk score
3. Apply hard security rules
4. Apply contextual transaction-risk policy
5. Produce the final Oracle decision
"""

from __future__ import annotations

from app.services.prediction_service import get_prediction_service


class DecisionService:

    def __init__(self):

        self.predictor = get_prediction_service()

    # -----------------------------------------------------
    # Risk Conversion
    # -----------------------------------------------------

    @staticmethod
    def probability_to_risk(probability: float) -> int:

        risk = int(round(probability * 1000))

        return max(0, min(1000, risk))

    # -----------------------------------------------------
    # Confidence
    # -----------------------------------------------------

    @staticmethod
    def confidence(probability: float):

        return round(probability * 100, 2)

    # -----------------------------------------------------
    # Hard Security Rules
    # -----------------------------------------------------

    @staticmethod
    def hard_security_decision(transaction):

        # Invalid PQ signature means the transaction
        # cannot be authenticated.

        if not transaction.get("pqVerified", False):

            return "REJECTED"

        # Blockchain-blocked wallets must never transact.

        if transaction.get("senderBlocked", False):

            return "REJECTED"

        if transaction.get("receiverBlocked", False):

            return "REJECTED"

        return None

    # -----------------------------------------------------
    # Contextual Decision Policy
    # -----------------------------------------------------

    @staticmethod
    def classify(
        risk_score: int,
        prediction: int,
        transaction: dict
    ):

        # -------------------------------------------------
        # Critical ML Risk
        # -------------------------------------------------

        if risk_score >= 850:

            return "REJECTED"

        # -------------------------------------------------
        # High ML Risk
        # -------------------------------------------------

        if risk_score >= 600:

            return "QUARANTINED"

        # -------------------------------------------------
        # Medium ML Risk
        # -------------------------------------------------

        if risk_score >= 300:

            # Strong negative historical evidence

            sender_bad_history = (
                transaction.get(
                    "senderRejectedTxCount",
                    0
                ) > 0
                or
                transaction.get(
                    "senderQuarantinedTxCount",
                    0
                ) > 0
            )

            receiver_bad_history = (
                transaction.get(
                    "receiverRejectedTxCount",
                    0
                ) > 0
                or
                transaction.get(
                    "receiverQuarantinedTxCount",
                    0
                ) > 0
            )

            high_historical_risk = (
                transaction.get(
                    "senderHistoricalRisk",
                    0
                ) >= 600
                or
                transaction.get(
                    "receiverHistoricalRisk",
                    0
                ) >= 600
            )

            # Strong runtime behavioural signals

            high_device_risk = (
                transaction.get(
                    "deviceRiskScore",
                    0
                ) >= 70
            )

            high_geo_risk = (
                transaction.get(
                    "geoRiskScore",
                    0
                ) >= 70
            )

            rapid_activity = (
                transaction.get(
                    "rapidTransactionCount",
                    0
                ) >= 5
            )

            large_deviation = (
                transaction.get(
                    "deviationFromAverage",
                    0
                ) > 2
            )

            # If medium ML risk is supported by
            # meaningful negative evidence,
            # require review.

            if (
                sender_bad_history
                or receiver_bad_history
                or high_historical_risk
                or high_device_risk
                or high_geo_risk
                or rapid_activity
                or large_deviation
            ):

                return "REVIEW"

            # The classifier itself considers the
            # transaction anomalous.

            if prediction == 1:

                return "REVIEW"

            # Model says Normal and no strong negative
            # contextual evidence exists.

            return "APPROVED"

        # -------------------------------------------------
        # Low Risk
        # -------------------------------------------------

        return "APPROVED"

    # -----------------------------------------------------
    # Evaluate Transaction
    # -----------------------------------------------------

    def evaluate(self, transaction):

        prediction_result = self.predictor.predict(
            transaction
        )

        probability = prediction_result[
            "probability"
        ]

        prediction = prediction_result[
            "prediction"
        ]

        risk_score = self.probability_to_risk(
            probability
        )

        # -------------------------------------------------
        # Hard security gate
        # -------------------------------------------------

        hard_decision = (
            self.hard_security_decision(
                transaction
            )
        )

        if hard_decision is not None:

            decision = hard_decision

        else:

            decision = self.classify(
                risk_score,
                prediction,
                transaction
            )

        return {

            "prediction":
                prediction,

            "label":
                prediction_result["label"],

            "probability":
                round(
                    probability,
                    6
                ),

            "confidence":
                self.confidence(
                    probability
                ),

            "riskScore":
                risk_score,

            "decision":
                decision

        }


_decision_service = DecisionService()


def get_decision_service():

    return _decision_service
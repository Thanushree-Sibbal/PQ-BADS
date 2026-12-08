"""
Explainable AI Reason Generator

Generates human-readable reasons
for every Oracle decision.
"""


class ReasonGenerator:

    def generate(self, row):

        reasons = []

        # -------------------------

        if not row["pqVerified"]:

            reasons.append(

                "Invalid PQ Signature"

            )

        # -------------------------

        if row["senderBlocked"]:

            reasons.append(

                "Sender Wallet Blocked"

            )

        # -------------------------

        if row["amountRisk"] >= 150:

            reasons.append(

                "Large Transaction Amount"

            )

        # -------------------------

        if row["frequencyRisk"] >= 150:

            reasons.append(

                "Rapid Transaction Activity"

            )

        # -------------------------

        if row["walletAgeRisk"] >= 100:

            reasons.append(

                "New Wallet"

            )

        # -------------------------

        if row["deviceRisk"] >= 80:

            reasons.append(

                "Device Compromised"

            )

        # -------------------------

        if row["geoRisk"] >= 70:

            reasons.append(

                "High Risk Region"

            )

        # -------------------------

        if row["nightRisk"] > 0:

            reasons.append(

                "Night-Time Activity"

            )

        # -------------------------

        if row["deviationRisk"] >= 100:

            reasons.append(

                "Behaviour Deviation"

            )

        if len(reasons) == 0:

            reasons.append(

                "Normal Behaviour"

            )

        return "; ".join(reasons)
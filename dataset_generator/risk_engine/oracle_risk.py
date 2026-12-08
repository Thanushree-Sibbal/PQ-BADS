"""
Oracle Risk Engine

Calculates explainable transaction risk.
"""


class OracleRiskEngine:

    def calculate(self, row):

        amountRisk = 0
        frequencyRisk = 0
        walletAgeRisk = 0
        pqRisk = 0
        blockedRisk = 0
        deviceRisk = 0
        geoRisk = 0
        nightRisk = 0
        deviationRisk = 0

        # -----------------------------------
        # Amount
        # -----------------------------------

        if row["amount"] > 50000:

            amountRisk = 180

        elif row["amount"] > 10000:

            amountRisk = 90

        # -----------------------------------
        # Rapid Transactions
        # -----------------------------------

        if row["rapidTransactionCount"] > 300:

            frequencyRisk = 180

        elif row["rapidTransactionCount"] > 100:

            frequencyRisk = 80

        # -----------------------------------
        # Wallet Age
        # -----------------------------------

        if row["senderWalletAge"] < 7:

            walletAgeRisk = 120

        elif row["senderWalletAge"] < 30:

            walletAgeRisk = 60

        # -----------------------------------
        # PQ Verification
        # -----------------------------------

        if not row["pqVerified"]:

            pqRisk = 250

        # -----------------------------------
        # Blocked Wallet
        # -----------------------------------

        if row["senderBlocked"]:

            blockedRisk = 300

        # -----------------------------------
        # Device Risk
        # -----------------------------------

        if row["deviceRiskScore"] > 80:

            deviceRisk = 100

        elif row["deviceRiskScore"] > 60:

            deviceRisk = 50

        # -----------------------------------
        # Geo Risk
        # -----------------------------------

        if row["geoRiskScore"] > 75:

            geoRisk = 80

        # -----------------------------------
        # Night Activity
        # -----------------------------------

        if row["unusualTime"]:

            nightRisk = 50

        # -----------------------------------
        # Behaviour Deviation
        # -----------------------------------

        if abs(row["deviationFromAverage"]) > 25000:

            deviationRisk = 120

        elif abs(row["deviationFromAverage"]) > 10000:

            deviationRisk = 60

        totalRisk = (

            amountRisk +

            frequencyRisk +

            walletAgeRisk +

            pqRisk +

            blockedRisk +

            deviceRisk +

            geoRisk +

            nightRisk +

            deviationRisk

        )

        totalRisk = min(totalRisk, 1000)

        # -----------------------------------
        # Oracle Decision
        # -----------------------------------

        if totalRisk >= 850:

            decision = "REJECTED"

        elif totalRisk >= 600:

            decision = "QUARANTINED"

        elif totalRisk >= 300:

            decision = "REVIEW"

        else:

            decision = "APPROVED"

        confidence = min(

            99,

            round(

                65 +

                (totalRisk / 1000) * 34,

                2

            )

        )

        return {

            "amountRisk": amountRisk,

            "frequencyRisk": frequencyRisk,

            "walletAgeRisk": walletAgeRisk,

            "pqRisk": pqRisk,

            "blockedRisk": blockedRisk,

            "deviceRisk": deviceRisk,

            "geoRisk": geoRisk,

            "nightRisk": nightRisk,

            "deviationRisk": deviationRisk,

            "oracleRiskScore": totalRisk,

            "oracleDecision": decision,

            "oracleConfidence": confidence

        }
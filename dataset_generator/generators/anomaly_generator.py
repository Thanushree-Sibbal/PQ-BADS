"""
Inject realistic blockchain anomalies.
"""

import random


class AnomalyGenerator:

    def inject(self, dataframe):

        dataframe = dataframe.copy()

        total = len(dataframe)

        anomaly_count = int(total * 0.15)

        indices = random.sample(

            range(total),

            anomaly_count

        )

        attacks = [

            self.large_transfer,

            self.rapid_transactions,

            self.invalid_signature,

            self.blocked_wallet,

            self.high_risk_wallet,

            self.night_attack,

            self.money_laundering,

            self.bot_attack,

            self.new_wallet,

            self.device_compromise

        ]

        for index in indices:

            attack = random.choice(attacks)

            dataframe.loc[index] = attack(

                dataframe.loc[index]

            )

        return dataframe

    # ----------------------------------------

    def mark(self, row, reason):

        row["label"] = "Suspicious"

        row["anomalyReason"] = reason

        return row

    # ----------------------------------------

    def large_transfer(self, row):

        row["amount"] *= random.randint(10, 30)

        row["walletRiskScore"] += 250

        return self.mark(

            row,

            "Large Transfer"

        )

    # ----------------------------------------

    def rapid_transactions(self, row):

        row["rapidTransactionCount"] *= 10

        row["walletRiskScore"] += 180

        return self.mark(

            row,

            "Rapid Transactions"

        )

    # ----------------------------------------

    def invalid_signature(self, row):

        row["pqVerified"] = False

        row["walletRiskScore"] += 220

        return self.mark(

            row,

            "Invalid PQ Signature"

        )

    # ----------------------------------------

    def blocked_wallet(self, row):

        row["senderBlocked"] = True

        row["walletRiskScore"] += 350

        return self.mark(

            row,

            "Blocked Wallet"

        )

    # ----------------------------------------

    def high_risk_wallet(self, row):

        row["walletRiskScore"] = random.randint(

            900,

            1000

        )

        return self.mark(

            row,

            "High Risk Wallet"

        )

    # ----------------------------------------

    def night_attack(self, row):

        timestamp = row["timestamp"]

        row["timestamp"] = timestamp.replace(

            hour=random.randint(1,4),

            minute=random.randint(0,59)

        )

        row["unusualTime"] = True

        row["walletRiskScore"] += 120

        return self.mark(

            row,

            "Night Transaction"

        )

    # ----------------------------------------

    def money_laundering(self, row):

        row["deviationFromAverage"] *= 12

        row["walletRiskScore"] += 240

        row["rapidTransactionCount"] += 40

        return self.mark(

            row,

            "Money Laundering"

        )

    # ----------------------------------------

    def bot_attack(self, row):

        row["rapidTransactionCount"] = random.randint(

            500,

            3000

        )

        row["walletRiskScore"] += 180

        return self.mark(

            row,

            "Bot Activity"

        )

    # ----------------------------------------

    def new_wallet(self, row):

        row["senderWalletAge"] = random.randint(

            1,

            3

        )

        row["walletRiskScore"] += 180

        return self.mark(

            row,

            "New Wallet"

        )

    # ----------------------------------------

    def device_compromise(self, row):

        row["deviceRiskScore"] = random.randint(

            90,

            100

        )

        row["walletRiskScore"] += 150

        return self.mark(

            row,

            "Device Compromised"

        )
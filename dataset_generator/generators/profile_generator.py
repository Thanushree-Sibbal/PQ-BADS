"""
Assign realistic behavioural profiles
to blockchain wallets.
"""

import random


class WalletProfileGenerator:

    def assign_profile(self, wallet):

        wallet_type = wallet["walletType"]

        profile = {}

        # --------------------------------------------------
        # INDIVIDUAL
        # --------------------------------------------------

        if wallet_type == "Individual":

            profile = {

                "avgTxPerDay": random.randint(1, 12),

                "avgTransaction": random.uniform(50, 3000),

                "baseRisk": random.randint(20, 120),

                "blockedProbability": 0.002,

                "pqFailureProbability": 0.01

            }

        # --------------------------------------------------

        elif wallet_type == "Merchant":

            profile = {

                "avgTxPerDay": random.randint(20, 250),

                "avgTransaction": random.uniform(20, 500),

                "baseRisk": random.randint(15, 70),

                "blockedProbability": 0.001,

                "pqFailureProbability": 0.002

            }

        # --------------------------------------------------

        elif wallet_type == "Exchange":

            profile = {

                "avgTxPerDay": random.randint(300, 2000),

                "avgTransaction": random.uniform(500, 25000),

                "baseRisk": random.randint(10, 40),

                "blockedProbability": 0.0005,

                "pqFailureProbability": 0.001

            }

        # --------------------------------------------------

        elif wallet_type == "Whale":

            profile = {

                "avgTxPerDay": random.randint(1, 5),

                "avgTransaction": random.uniform(100000, 2000000),

                "baseRisk": random.randint(30, 150),

                "blockedProbability": 0.002,

                "pqFailureProbability": 0.003

            }

        # --------------------------------------------------

        elif wallet_type == "Miner":

            profile = {

                "avgTxPerDay": random.randint(5, 30),

                "avgTransaction": random.uniform(200, 8000),

                "baseRisk": random.randint(20, 80),

                "blockedProbability": 0.001,

                "pqFailureProbability": 0.002

            }

        # --------------------------------------------------

        elif wallet_type == "Smart Contract":

            profile = {

                "avgTxPerDay": random.randint(50, 400),

                "avgTransaction": random.uniform(50, 5000),

                "baseRisk": random.randint(20, 70),

                "blockedProbability": 0.0005,

                "pqFailureProbability": 0.001

            }

        # --------------------------------------------------

        elif wallet_type == "Bot":

            profile = {

                "avgTxPerDay": random.randint(800, 5000),

                "avgTransaction": random.uniform(1, 80),

                "baseRisk": random.randint(250, 600),

                "blockedProbability": 0.08,

                "pqFailureProbability": 0.10

            }

        # --------------------------------------------------

        elif wallet_type == "Dormant":

            profile = {

                "avgTxPerDay": random.randint(0, 1),

                "avgTransaction": random.uniform(10, 500),

                "baseRisk": random.randint(5, 30),

                "blockedProbability": 0.0002,

                "pqFailureProbability": 0.001

            }

        # --------------------------------------------------

        elif wallet_type == "Scammer":

            profile = {

                "avgTxPerDay": random.randint(100, 1200),

                "avgTransaction": random.uniform(1000, 50000),

                "baseRisk": random.randint(850, 1000),

                "blockedProbability": 0.45,

                "pqFailureProbability": 0.25

            }

        # --------------------------------------------------

        else:

            # Mixer

            profile = {

                "avgTxPerDay": random.randint(200, 800),

                "avgTransaction": random.uniform(500, 5000),

                "baseRisk": random.randint(650, 900),

                "blockedProbability": 0.18,

                "pqFailureProbability": 0.12

            }

        return profile
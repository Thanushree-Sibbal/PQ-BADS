import random
import uuid

import pandas as pd

from generators.timestamp_generator import TimestampGenerator

from config.config import TOTAL_TRANSACTIONS


class TransactionGenerator:

    def __init__(self):

        self.timestamp_generator = TimestampGenerator()

    def generate(self, wallets):

        transactions = []

        wallet_records = wallets.to_dict("records")

        for block in range(TOTAL_TRANSACTIONS):

            sender = random.choice(wallet_records)

            receiver = random.choice(wallet_records)

            while receiver["walletAddress"] == sender["walletAddress"]:

                receiver = random.choice(wallet_records)

            timestamp = self.timestamp_generator.random_timestamp()

            average = sender["averageTransactionAmount"]

            amount = round(

                random.uniform(

                    average * 0.50,

                    average * 1.50

                ),

                2

            )

            transaction = {

                "transactionId":

                str(uuid.uuid4()),

                "senderWallet":

                sender["walletAddress"],

                "receiverWallet":

                receiver["walletAddress"],

                "amount":

                amount,

                "timestamp":

                timestamp,

                "blockNumber":

                1000000 + block,

                "gasUsed":

                random.randint(

                    21000,

                    120000

                ),

                "gasPrice":

                random.randint(

                    15,

                    80

                ),

                "senderWalletAge":

                sender["walletAgeDays"],

                "receiverWalletAge":

                receiver["walletAgeDays"],

                "senderTransactionCount":

                sender["historicalTransactions"],

                "receiverTransactionCount":

                receiver["historicalTransactions"],

                "walletRiskScore":

                sender["walletRiskScore"],

                "senderBlocked":

                sender["blocked"],

                "receiverBlocked":

                receiver["blocked"],

                "pqVerified":

                random.random()

                >

                sender["pqFailureProbability"],

                "rapidTransactionCount":

                random.randint(

                    0,

                    sender["averageTransactionsPerDay"]

                ),

                "averageTransactionAmount24h":

                sender["averageTransactionAmount"],

                "deviationFromAverage":

                round(

                    amount

                    -

                    sender["averageTransactionAmount"],

                    2

                ),

                "unusualTime":

                timestamp.hour < 5,

                "smartContractInteraction":

                sender["walletType"]

                ==

                "Smart Contract",

                "newReceiver":

                receiver["walletAgeDays"] < 15,

                "geoRiskScore":

                random.randint(

                    0,

                    100

                ),

                "deviceRiskScore":

                100

                -

                sender["deviceTrustScore"],

                "anomalyReason":

                "Normal",

                "label":

                "Normal"

            }

            transactions.append(transaction)

        return pd.DataFrame(transactions)
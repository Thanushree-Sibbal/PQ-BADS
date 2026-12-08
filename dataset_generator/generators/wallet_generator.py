import random

import pandas as pd

from utils.wallet_utils import (
    generate_wallet_address,
    generate_wallet_type,
    generate_country,
    fake_pq_public_key,
    fake_pq_private_key,
)

from config.config import TOTAL_WALLETS
from generators.profile_generator import WalletProfileGenerator

class WalletGenerator:

    def generate(self):

        wallets = []
        profile_generator = WalletProfileGenerator()

        for i in range(TOTAL_WALLETS):

            wallet_type = generate_wallet_type()

            profile = profile_generator.assign_profile(

               {
                  "walletType": wallet_type
                }
            )
            
            wallet = {

                "walletId": f"WLT{i+1:05}",

                "walletAddress": generate_wallet_address(),

                "walletType": wallet_type,

                "walletAgeDays": random.randint(

                    1,

                    3650

                ),

                "country": generate_country(),

                "deviceTrustScore": random.randint(

                    40,

                    100

                ),

                "historicalTransactions": random.randint(

                    0,

                    5000

                ),

                "averageTransactionAmount": round(

                    profile["avgTransaction"],

                    2
                ),

                "walletRiskScore": profile["baseRisk"],

                "blocked": random.random()

                 <

                profile["blockedProbability"],

                "averageTransactionsPerDay":
                profile["avgTxPerDay"],
                "pqFailureProbability":
                profile["pqFailureProbability"],

                "pqPublicKey": fake_pq_public_key(),

                "pqPrivateKey": fake_pq_private_key()

            }

            wallets.append(wallet)

        return pd.DataFrame(wallets)
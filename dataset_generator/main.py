from generators.wallet_generator import WalletGenerator
from generators.transaction_generator import TransactionGenerator
from generators.anomaly_generator import AnomalyGenerator
from config.config import OUTPUT_DIR
from generators.risk_generator import RiskGenerator
from generators.xai_generator import XAIGenerator
def main():

    print("=" * 60)

    print("Generating Wallets")

    print("=" * 60)

    wallets = WalletGenerator().generate()

    wallets.to_csv(

        OUTPUT_DIR / "wallets.csv",

        index=False

    )

    print()

    print("Generating Transactions")

    print()

    transactions = TransactionGenerator().generate(

        wallets

    )
    transactions = AnomalyGenerator().inject(

        transactions

    )
    transactions = RiskGenerator().process(

        transactions

    )
    transactions = XAIGenerator().process(

        transactions

    )

    transactions.to_csv(

        OUTPUT_DIR / "transactions.csv",

        index=False

    )

    print()

    print("Wallets :", len(wallets))

    print("Transactions :", len(transactions))

    print()

    print("=" * 60)


if __name__ == "__main__":

    main()
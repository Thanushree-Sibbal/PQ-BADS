from __future__ import annotations

import pandas as pd

from app.core.config import get_settings


FEATURES = [

    "amount",
    "blockNumber",
    "gasUsed",
    "gasPrice",

    "senderWalletAge",
    "receiverWalletAge",

    "senderTransactionCount",
    "receiverTransactionCount",

    "walletRiskScore",

    "rapidTransactionCount",

    "averageTransactionAmount24h",
    "deviationFromAverage",

    "geoRiskScore",
    "deviceRiskScore",

    "logAmount",
    "amountDeviationRatio",

    "transactionVelocity",
    "walletAgeDifference",

    "senderSuccessfulTxCount",
    "receiverSuccessfulTxCount",

    "senderRejectedTxCount",
    "receiverRejectedTxCount",

    "senderQuarantinedTxCount",
    "receiverQuarantinedTxCount",

    "senderHistoricalRisk",
    "receiverHistoricalRisk",

    "senderReceiverInteractionCount"

]


def main():

    settings = get_settings()

    path = (
        settings.DATASET_PATH.parent
        / "transactions_features.csv"
    )

    dataframe = pd.read_csv(path)

    print()
    print("=" * 90)
    print("AI ORACLE FEATURE DISTRIBUTION")
    print("=" * 90)

    available_features = [
        feature
        for feature in FEATURES
        if feature in dataframe.columns
    ]

    stats = dataframe[
        available_features
    ].describe(
        percentiles=[
            0.01,
            0.05,
            0.25,
            0.50,
            0.75,
            0.95,
            0.99
        ]
    ).T

    columns = [
        "min",
        "1%",
        "5%",
        "25%",
        "50%",
        "75%",
        "95%",
        "99%",
        "max",
        "mean"
    ]

    print(
        stats[columns].to_string()
    )

    print()
    print("=" * 90)
    print("LABEL DISTRIBUTION")
    print("=" * 90)

    print(
        dataframe["label"].value_counts(
            dropna=False
        )
    )

    print()


if __name__ == "__main__":
    main()
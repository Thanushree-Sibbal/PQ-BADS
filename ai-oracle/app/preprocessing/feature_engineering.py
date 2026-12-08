"""
feature_engineering.py

Enterprise Feature Engineering Pipeline

Input
-----
datasets/transactions_augmented.csv

Output
------
datasets/transactions_features.csv

Responsibilities
----------------
1. Generate temporal features
2. Generate normalized amount features
3. Generate velocity features
4. Generate wallet behaviour features
5. Preserve trust/reputation features
6. Remove non-training / label-leakage columns
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from app.core.config import get_settings
from app.utils.logger import get_logger


logger = get_logger(__name__)


class FeatureEngineer:

    def __init__(self):

        self.settings = get_settings()

    # --------------------------------------------------
    # Load
    # --------------------------------------------------

    def load(self):

        path = (

            self.settings.DATASET_PATH.parent

            / "transactions_augmented.csv"

        )

        logger.info(
            "Loading augmented dataset..."
        )

        dataframe = pd.read_csv(path)

        logger.info(
            "Dataset loaded successfully."
        )

        return dataframe

    # --------------------------------------------------
    # Timestamp Features
    # --------------------------------------------------

    def timestamp_features(
        self,
        dataframe
    ):

        logger.info(
            "Creating timestamp features."
        )

        dataframe["timestamp"] = pd.to_datetime(

            dataframe["timestamp"],

            errors="coerce"

        )

        if dataframe["timestamp"].isna().any():

            raise ValueError(
                "Invalid timestamps detected during feature engineering."
            )

        dataframe["hour"] = (
            dataframe["timestamp"].dt.hour
        )

        dataframe["dayOfWeek"] = (
            dataframe["timestamp"].dt.dayofweek
        )

        dataframe["month"] = (
            dataframe["timestamp"].dt.month
        )

        dataframe["isWeekend"] = (

            dataframe["dayOfWeek"] >= 5

        ).astype(int)

        return dataframe

    # --------------------------------------------------
    # Amount Features
    # --------------------------------------------------

    def amount_features(
        self,
        dataframe
    ):

        logger.info(
            "Creating amount features."
        )

        amount = (

            dataframe["amount"]
            .clip(lower=0)

        )

        dataframe["logAmount"] = (
            np.log1p(amount)
        )

        # Existing dataset deviationFromAverage is an
        # absolute monetary difference.
        #
        # Convert it to a relative ratio so that:
        #
        # ₹100 difference on ₹200 average
        #
        # and
        #
        # ₹10,000 difference on ₹20,000 average
        #
        # represent equivalent relative deviations.

        average = (

            dataframe[
                "averageTransactionAmount24h"
            ]
            .abs()

        )

        denominator = average.replace(

            0,

            np.nan

        )

        dataframe[
            "amountDeviationRatio"
        ] = (

            dataframe[
                "deviationFromAverage"
            ].abs()

            /

            denominator

        ).replace(

            [np.inf, -np.inf],

            np.nan

        ).fillna(0)

        return dataframe

    # --------------------------------------------------
    # Velocity Features
    # --------------------------------------------------

    def velocity_features(
        self,
        dataframe
    ):

        logger.info(
            "Creating transaction velocity features."
        )

        dataframe[
            "transactionVelocity"
        ] = (

            dataframe[
                "rapidTransactionCount"
            ]

            /

            (

                dataframe[
                    "senderTransactionCount"
                ]

                + 1

            )

        )

        return dataframe

    # --------------------------------------------------
    # Wallet Features
    # --------------------------------------------------

    def wallet_features(
        self,
        dataframe
    ):

        logger.info(
            "Creating wallet behaviour features."
        )

        dataframe[
            "walletAgeDifference"
        ] = (

            dataframe[
                "senderWalletAge"
            ]

            -

            dataframe[
                "receiverWalletAge"
            ]

        ).abs()

        dataframe[
            "blockedWallet"
        ] = (

            dataframe[
                "senderBlocked"
            ].astype(bool)

            |

            dataframe[
                "receiverBlocked"
            ].astype(bool)

        ).astype(int)

        dataframe[
            "walletRiskCategory"
        ] = pd.cut(

            dataframe[
                "walletRiskScore"
            ],

            bins=[
                -1,
                299,
                599,
                849,
                1000
            ],

            labels=[
                0,
                1,
                2,
                3
            ],

            include_lowest=True

        ).astype(int)

        return dataframe

    # --------------------------------------------------
    # Validate Context Features
    # --------------------------------------------------

    def validate_context_features(
        self,
        dataframe
    ):

        required = [

            "senderKnownToSystem",
            "receiverKnownToSystem",

            "senderVerified",
            "receiverVerified",

            "senderSuccessfulTxCount",
            "receiverSuccessfulTxCount",

            "senderRejectedTxCount",
            "receiverRejectedTxCount",

            "senderQuarantinedTxCount",
            "receiverQuarantinedTxCount",

            "senderHistoricalRisk",
            "receiverHistoricalRisk",

            "senderReceiverInteractionCount",

            "firstTransactionBetweenWallets"

        ]

        missing = [

            column

            for column in required

            if column not in dataframe.columns

        ]

        if missing:

            raise ValueError(

                "Missing trust/context features: "
                f"{missing}"

            )

        return dataframe

    # --------------------------------------------------
    # Remove Leakage / Non-Training Columns
    # --------------------------------------------------

    def remove_unused_columns(
        self,
        dataframe
    ):

        logger.info(
            "Dropping non-training and label-leakage columns."
        )

        columns = [

            # Identifiers

            "transactionId",

            "senderWallet",

            "receiverWallet",

            "timestamp",

            # Human-generated explanation

            "anomalyReason",

            # Rule-engine risk components

            "amountRisk",

            "frequencyRisk",

            "walletAgeRisk",

            "pqRisk",

            "blockedRisk",

            "deviceRisk",

            "geoRisk",

            "nightRisk",

            "deviationRisk",

            # Existing oracle outputs
            # NEVER train using these.

            "oracleRiskScore",

            "oracleDecision",

            "oracleConfidence",

            "oracleReasons"

        ]

        dataframe = dataframe.drop(

            columns=columns,

            errors="ignore"

        )

        return dataframe

    # --------------------------------------------------
    # Validate Numerical Output
    # --------------------------------------------------

    def validate_output(
        self,
        dataframe
    ):

        numeric = dataframe.select_dtypes(

            include=[np.number]

        )

        if np.isinf(
            numeric.to_numpy()
        ).any():

            raise ValueError(
                "Infinite feature values detected."
            )

        if numeric.isna().any().any():

            missing = (

                numeric.columns[
                    numeric.isna().any()
                ]
                .tolist()

            )

            raise ValueError(

                "Missing numerical feature values: "
                f"{missing}"

            )

        return dataframe

    # --------------------------------------------------
    # Save
    # --------------------------------------------------

    def save(
        self,
        dataframe
    ):

        output = (

            self.settings.DATASET_PATH.parent

            / "transactions_features.csv"

        )

        dataframe.to_csv(

            output,

            index=False

        )

        logger.info(
            "Feature engineered dataset saved."
        )

        return output

    # --------------------------------------------------
    # Pipeline
    # --------------------------------------------------

    def engineer(self):

        dataframe = self.load()

        dataframe = self.validate_context_features(
            dataframe
        )

        dataframe = self.timestamp_features(
            dataframe
        )

        dataframe = self.amount_features(
            dataframe
        )

        dataframe = self.velocity_features(
            dataframe
        )

        dataframe = self.wallet_features(
            dataframe
        )

        dataframe = self.remove_unused_columns(
            dataframe
        )

        dataframe = self.validate_output(
            dataframe
        )

        output = self.save(
            dataframe
        )

        logger.info(
            "Feature engineering completed."
        )

        return dataframe, output


def main():

    engineer = FeatureEngineer()

    dataframe, output = engineer.engineer()

    print()
    print("=" * 60)
    print("FEATURE ENGINEERING COMPLETED")
    print("=" * 60)
    print()

    print(
        f"Rows      : {len(dataframe)}"
    )

    print(
        f"Columns   : {len(dataframe.columns)}"
    )

    print(
        f"Saved To  : {output}"
    )

    print()


if __name__ == "__main__":

    main()
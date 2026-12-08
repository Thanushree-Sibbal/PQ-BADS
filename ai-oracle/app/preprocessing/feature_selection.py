"""
feature_selection.py

AI Oracle Feature Selection Pipeline

Input
-----
datasets/transactions_features.csv

Output
------
artifacts/metadata/selected_features.json

Responsibilities
----------------
1. Define the canonical AI Oracle feature contract
2. Validate engineered features
3. Encode target labels
4. Persist the feature contract
5. Produce X and y for model development
"""

from __future__ import annotations

import json

import pandas as pd

from app.core.config import get_settings
from app.utils.logger import get_logger


logger = get_logger(__name__)


class FeatureSelector:

    """
    Canonical feature contract used by the AI Oracle.

    IMPORTANT:
    The ordering of these features must remain identical
    during training and runtime prediction.
    """

    FEATURE_COLUMNS = [

        # --------------------------------------------------
        # Transaction
        # --------------------------------------------------

        "amount",
        "blockNumber",
        "gasUsed",
        "gasPrice",

        # --------------------------------------------------
        # Wallet Age
        # --------------------------------------------------

        "senderWalletAge",
        "receiverWalletAge",

        # --------------------------------------------------
        # Transaction History
        # --------------------------------------------------

        "senderTransactionCount",
        "receiverTransactionCount",

        # --------------------------------------------------
        # Existing Wallet Risk
        # --------------------------------------------------

        "walletRiskScore",

        "senderBlocked",
        "receiverBlocked",

        # --------------------------------------------------
        # Post-Quantum Verification
        # --------------------------------------------------

        "pqVerified",

        # --------------------------------------------------
        # Transaction Behaviour
        # --------------------------------------------------

        "rapidTransactionCount",

        "averageTransactionAmount24h",

        "deviationFromAverage",

        "unusualTime",

        "smartContractInteraction",

        "newReceiver",

        # --------------------------------------------------
        # Environmental Risk
        # --------------------------------------------------

        "geoRiskScore",

        "deviceRiskScore",

        # --------------------------------------------------
        # Temporal Features
        # --------------------------------------------------

        "hour",

        "dayOfWeek",

        "month",

        "isWeekend",

        # --------------------------------------------------
        # Engineered Transaction Features
        # --------------------------------------------------

        "logAmount",

        "amountDeviationRatio",

        "transactionVelocity",

        "walletAgeDifference",

        "blockedWallet",

        "walletRiskCategory",

        # ==================================================
        # AI ORACLE 2.0 TRUST CONTEXT
        # ==================================================

        # --------------------------------------------------
        # Platform Registration
        # --------------------------------------------------

        "senderKnownToSystem",

        "receiverKnownToSystem",

        # --------------------------------------------------
        # Identity / Wallet Verification
        # --------------------------------------------------

        "senderVerified",

        "receiverVerified",

        # --------------------------------------------------
        # Successful Transaction Reputation
        # --------------------------------------------------

        "senderSuccessfulTxCount",

        "receiverSuccessfulTxCount",

        # --------------------------------------------------
        # Negative Transaction Reputation
        # --------------------------------------------------

        "senderRejectedTxCount",

        "receiverRejectedTxCount",

        "senderQuarantinedTxCount",

        "receiverQuarantinedTxCount",

        # --------------------------------------------------
        # Historical Risk
        # --------------------------------------------------

        "senderHistoricalRisk",

        "receiverHistoricalRisk",

        # --------------------------------------------------
        # Sender-Receiver Relationship
        # --------------------------------------------------

        "senderReceiverInteractionCount",

        "firstTransactionBetweenWallets"
    ]

    TARGET_COLUMN = "label"

    def __init__(self):

        self.settings = get_settings()

    # --------------------------------------------------
    # Load
    # --------------------------------------------------

    def load(self):

        path = (

            self.settings.DATASET_PATH.parent

            / "transactions_features.csv"

        )

        logger.info(
            "Loading feature dataset..."
        )

        dataframe = pd.read_csv(path)

        logger.info(
            "Feature dataset loaded."
        )

        return dataframe

    # --------------------------------------------------
    # Validate Features
    # --------------------------------------------------

    def validate_columns(
        self,
        dataframe
    ):

        missing = [

            feature

            for feature in self.FEATURE_COLUMNS

            if feature not in dataframe.columns

        ]

        if missing:

            raise ValueError(

                "Missing engineered features:\n"
                f"{missing}"

            )

        if self.TARGET_COLUMN not in dataframe.columns:

            raise ValueError(

                "Target column 'label' not found."

            )

        logger.info(
            "Feature validation successful."
        )

    # --------------------------------------------------
    # Encode Target
    # --------------------------------------------------

    def encode_target(
        self,
        dataframe
    ):

        logger.info(
            "Encoding target labels."
        )

        mapping = {

            "Normal": 0,

            "Suspicious": 1

        }

        dataframe = dataframe.copy()

        dataframe[
            self.TARGET_COLUMN
        ] = (

            dataframe[
                self.TARGET_COLUMN
            ]
            .map(mapping)

        )

        if dataframe[
            self.TARGET_COLUMN
        ].isnull().any():

            invalid_labels = (

                dataframe.loc[

                    dataframe[
                        self.TARGET_COLUMN
                    ].isnull(),

                    self.TARGET_COLUMN

                ]

            )

            raise ValueError(

                "Invalid target label values detected: "
                f"{invalid_labels.tolist()}"

            )

        dataframe[
            self.TARGET_COLUMN
        ] = (

            dataframe[
                self.TARGET_COLUMN
            ]
            .astype(int)

        )

        return dataframe

    # --------------------------------------------------
    # Save Canonical Feature Contract
    # --------------------------------------------------

    def save_feature_list(self):

        path = self.settings.FEATURE_LIST_PATH

        path.parent.mkdir(

            parents=True,

            exist_ok=True

        )

        with open(

            path,

            "w",

            encoding="utf-8"

        ) as fp:

            json.dump(

                self.FEATURE_COLUMNS,

                fp,

                indent=4

            )

        logger.info(

            "Canonical feature list saved to %s",

            path

        )

    # --------------------------------------------------
    # Create Dataset
    # --------------------------------------------------

    def create_dataset(
        self,
        dataframe
    ):

        X = dataframe[
            self.FEATURE_COLUMNS
        ].copy()

        y = dataframe[
            self.TARGET_COLUMN
        ].copy()

        logger.info(

            "Feature matrix shape: %s",

            X.shape

        )

        logger.info(

            "Target vector shape: %s",

            y.shape

        )

        return X, y

    # --------------------------------------------------
    # Run
    # --------------------------------------------------

    def run(self):

        dataframe = self.load()

        self.validate_columns(
            dataframe
        )

        dataframe = self.encode_target(
            dataframe
        )

        self.save_feature_list()

        X, y = self.create_dataset(
            dataframe
        )

        logger.info(

            "Feature selection completed with %d features.",

            len(self.FEATURE_COLUMNS)

        )

        return X, y


def main():

    selector = FeatureSelector()

    X, y = selector.run()

    print()
    print("=" * 60)
    print("FEATURE SELECTION COMPLETED")
    print("=" * 60)
    print()

    print(
        f"Samples  : {len(X)}"
    )

    print(
        f"Features : {X.shape[1]}"
    )

    print(
        f"Target   : {y.name}"
    )

    print()

    print(
        "Target Distribution:"
    )

    print(
        y.value_counts()
    )

    print()


if __name__ == "__main__":

    main()
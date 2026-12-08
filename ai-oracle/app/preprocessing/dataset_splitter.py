"""
dataset_splitter.py

Enterprise Dataset Splitter

Input:
    datasets/transactions_features.csv

Output:
    artifacts/metadata/dataset_split_summary.json
"""

from __future__ import annotations

import json

import pandas as pd
from sklearn.model_selection import train_test_split

from app.core.config import get_settings
from app.utils.logger import get_logger


logger = get_logger(__name__)


class DatasetSplitter:

    FEATURE_COLUMNS = [

        "amount",
        "blockNumber",
        "gasUsed",
        "gasPrice",

        "senderWalletAge",
        "receiverWalletAge",

        "senderTransactionCount",
        "receiverTransactionCount",

        "walletRiskScore",

        "senderBlocked",
        "receiverBlocked",

        "pqVerified",

        "rapidTransactionCount",

        "averageTransactionAmount24h",

        "deviationFromAverage",

        "unusualTime",

        "smartContractInteraction",

        "newReceiver",

        "geoRiskScore",

        "deviceRiskScore",

        "hour",
        "dayOfWeek",
        "month",
        "isWeekend",

        "logAmount",

        "amountDeviationRatio",

        "transactionVelocity",

        "walletAgeDifference",

        "blockedWallet",

        "walletRiskCategory"

    ]

    TARGET_COLUMN = "label"

    def __init__(self):

        self.settings = get_settings()

    # -----------------------------------------------------

    def load_dataset(self):

        path = (

            self.settings.DATASET_PATH.parent

            / "transactions_features.csv"

        )

        logger.info("Loading feature dataset...")

        dataframe = pd.read_csv(path)

        dataframe["label"] = dataframe["label"].map({

            "Normal": 0,

            "Suspicious": 1

        })

        return dataframe

    # -----------------------------------------------------

    def split(self):

        dataframe = self.load_dataset()

        X = dataframe[self.FEATURE_COLUMNS]

        y = dataframe[self.TARGET_COLUMN]

        logger.info("Creating train/test split...")

        X_train, X_temp, y_train, y_temp = train_test_split(

            X,

            y,

            test_size=0.30,

            stratify=y,

            random_state=self.settings.RANDOM_STATE

        )

        logger.info("Creating validation/test split...")

        X_validation, X_test, y_validation, y_test = train_test_split(

            X_temp,

            y_temp,

            test_size=0.50,

            stratify=y_temp,

            random_state=self.settings.RANDOM_STATE

        )

        logger.info("Dataset splitting completed.")

        return (

            X_train,

            X_validation,

            X_test,

            y_train,

            y_validation,

            y_test

        )

    # -----------------------------------------------------

    def save_summary(

        self,

        X_train,

        X_validation,

        X_test

    ):

        summary = {

            "trainingSamples": int(len(X_train)),

            "validationSamples": int(len(X_validation)),

            "testingSamples": int(len(X_test)),

            "trainingPercentage": 70,

            "validationPercentage": 15,

            "testingPercentage": 15

        }

        output = (

            self.settings.METADATA_DIR

            / "dataset_split_summary.json"

        )

        with open(

            output,

            "w",

            encoding="utf-8"

        ) as file:

            json.dump(

                summary,

                file,

                indent=4

            )

        logger.info("Split summary saved.")

    # -----------------------------------------------------

    def run(self):

        (

            X_train,

            X_validation,

            X_test,

            y_train,

            y_validation,

            y_test

        ) = self.split()

        self.save_summary(

            X_train,

            X_validation,

            X_test

        )

        return (

            X_train,

            X_validation,

            X_test,

            y_train,

            y_validation,

            y_test

        )


def main():

    splitter = DatasetSplitter()

    (

        X_train,

        X_validation,

        X_test,

        y_train,

        y_validation,

        y_test

    ) = splitter.run()

    print()

    print("=" * 60)

    print("DATASET SPLITTING COMPLETED")

    print("=" * 60)

    print()

    print(f"Training Samples   : {len(X_train)}")

    print(f"Validation Samples : {len(X_validation)}")

    print(f"Testing Samples    : {len(X_test)}")

    print()

    print(f"Training Shape     : {X_train.shape}")

    print(f"Validation Shape   : {X_validation.shape}")

    print(f"Testing Shape      : {X_test.shape}")

    print()


if __name__ == "__main__":

    main()
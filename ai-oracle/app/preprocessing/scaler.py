"""
scaler.py

Enterprise Feature Scaling Pipeline

Input:
    datasets/transactions_features.csv

Output:
    artifacts/models/scaler.pkl
"""

from __future__ import annotations

import joblib
import pandas as pd
from sklearn.preprocessing import StandardScaler

from app.core.config import get_settings
from app.utils.logger import get_logger


logger = get_logger(__name__)


class DatasetScaler:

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

    def __init__(self):

        self.settings = get_settings()

        self.scaler = StandardScaler()

    # -----------------------------------------------------

    def load_dataset(self):

        logger.info("Loading feature dataset...")

        path = (

            self.settings.DATASET_PATH.parent

            / "transactions_features.csv"

        )

        dataframe = pd.read_csv(path)

        dataframe["label"] = dataframe["label"].map({

            "Normal": 0,

            "Suspicious": 1

        })

        logger.info("Dataset loaded.")

        return dataframe

    # -----------------------------------------------------

    def fit(self, dataframe):

        logger.info("Fitting StandardScaler...")

        X = dataframe[self.FEATURE_COLUMNS]

        self.scaler.fit(X)

        logger.info("Scaler fitted successfully.")

    # -----------------------------------------------------

    def transform(self, dataframe):

        logger.info("Scaling features...")

        X = dataframe[self.FEATURE_COLUMNS]

        X_scaled = self.scaler.transform(X)

        scaled_dataframe = pd.DataFrame(

            X_scaled,

            columns=self.FEATURE_COLUMNS,

            index=dataframe.index

        )

        scaled_dataframe["label"] = dataframe["label"]

        logger.info("Scaling completed.")

        return scaled_dataframe

    # -----------------------------------------------------

    def save_scaler(self):

        path = self.settings.SCALER_PATH

        path.parent.mkdir(

            parents=True,

            exist_ok=True

        )

        joblib.dump(

            self.scaler,

            path

        )

        logger.info(

            "Scaler saved to %s",

            path

        )

    # -----------------------------------------------------

    def save_dataset(self, dataframe):

        output = (

            self.settings.DATASET_PATH.parent

            / "transactions_scaled.csv"

        )

        dataframe.to_csv(

            output,

            index=False

        )

        logger.info(

            "Scaled dataset saved."

        )

        return output

    # -----------------------------------------------------

    def run(self):

        dataframe = self.load_dataset()

        self.fit(dataframe)

        scaled = self.transform(dataframe)

        self.save_scaler()

        output = self.save_dataset(scaled)

        return scaled, output


def main():

    scaler = DatasetScaler()

    dataframe, output = scaler.run()

    print()

    print("=" * 60)

    print("FEATURE SCALING COMPLETED")

    print("=" * 60)

    print()

    print(f"Rows      : {len(dataframe)}")

    print(f"Features  : {dataframe.shape[1]-1}")

    print(f"Saved To  : {output}")

    print()


if __name__ == "__main__":

    main()
"""
threshold_optimizer.py

Enterprise Decision Threshold Optimization

Finds the probability threshold that maximizes
the F1-score on the validation dataset.

Outputs:
artifacts/reports/threshold_optimization.json
"""

from __future__ import annotations

import json

import joblib
import numpy as np
import pandas as pd

from sklearn.metrics import (
    f1_score,
    precision_score,
    recall_score
)
from sklearn.model_selection import train_test_split

from app.core.config import get_settings
from app.utils.logger import get_logger


logger = get_logger(__name__)


class ThresholdOptimizer:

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

    # --------------------------------------------------

    def load_dataset(self):

        dataframe = pd.read_csv(

            self.settings.DATASET_PATH.parent
            / "transactions_features.csv"

        )

        dataframe["label"] = dataframe["label"].map({

            "Normal": 0,
            "Suspicious": 1

        })

        return dataframe

    # --------------------------------------------------

    def load_artifacts(self):

        model = joblib.load(

            self.settings.MODEL_PATH

        )

        scaler = joblib.load(

            self.settings.SCALER_PATH

        )

        return model, scaler

    # --------------------------------------------------

    def run(self):

        dataframe = self.load_dataset()

        X = dataframe[self.FEATURE_COLUMNS]

        y = dataframe[self.TARGET_COLUMN]

        _, X_test, _, y_test = train_test_split(

            X,

            y,

            test_size=self.settings.TEST_SIZE,

            stratify=y,

            random_state=self.settings.RANDOM_STATE

        )

        model, scaler = self.load_artifacts()

        X_test = scaler.transform(X_test)

        probabilities = model.predict_proba(

            X_test

        )[:, 1]

        best_threshold = 0.50
        best_f1 = 0.0
        best_precision = 0.0
        best_recall = 0.0

        logger.info("Searching optimal threshold...")

        for threshold in np.arange(0.10, 0.91, 0.01):

            predictions = (

                probabilities >= threshold

            ).astype(int)

            f1 = f1_score(

                y_test,

                predictions

            )

            if f1 > best_f1:

                best_f1 = f1

                best_threshold = float(threshold)

                best_precision = precision_score(

                    y_test,

                    predictions

                )

                best_recall = recall_score(

                    y_test,

                    predictions

                )

        results = {

            "best_threshold": round(best_threshold, 2),

            "best_f1_score": round(best_f1, 6),

            "precision": round(best_precision, 6),

            "recall": round(best_recall, 6)

        }

        output = (

            self.settings.REPORTS_DIR

            / "threshold_optimization.json"

        )

        with open(

            output,

            "w",

            encoding="utf-8"

        ) as fp:

            json.dump(

                results,

                fp,

                indent=4

            )

        logger.info("Threshold optimization completed.")

        return results


def main():

    optimizer = ThresholdOptimizer()

    results = optimizer.run()

    print()

    print("=" * 60)

    print("THRESHOLD OPTIMIZATION COMPLETED")

    print("=" * 60)

    print()

    for key, value in results.items():

        print(f"{key:20s}: {value}")

    print()


if __name__ == "__main__":

    main()
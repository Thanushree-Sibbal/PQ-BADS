"""
cross_validation.py

Enterprise Cross Validation Pipeline
"""

from __future__ import annotations

import json

import numpy as np
import pandas as pd
from sklearn.model_selection import StratifiedKFold, cross_validate
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline

from app.core.config import get_settings
from app.models.random_forest_model import RandomForestModel
from app.utils.logger import get_logger


logger = get_logger(__name__)


class CrossValidator:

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

    # ----------------------------------------------------

    def load_dataset(self):

        logger.info("Loading feature dataset...")

        dataframe = pd.read_csv(

            self.settings.DATASET_PATH.parent
            / "transactions_features.csv"

        )

        dataframe["label"] = dataframe["label"].map({

            "Normal": 0,

            "Suspicious": 1

        })

        return dataframe

    # ----------------------------------------------------

    def run(self):

        dataframe = self.load_dataset()

        X = dataframe[self.FEATURE_COLUMNS]

        y = dataframe[self.TARGET_COLUMN]

        pipeline = Pipeline([

            ("scaler", StandardScaler()),

            ("model", RandomForestModel().estimator)

        ])

        cv = StratifiedKFold(

            n_splits=self.settings.CROSS_VALIDATION_FOLDS,

            shuffle=True,

            random_state=self.settings.RANDOM_STATE

        )

        logger.info("Running cross validation...")

        scores = cross_validate(

            pipeline,

            X,

            y,

            cv=cv,

            scoring=[

                "accuracy",

                "precision",

                "recall",

                "f1",

                "roc_auc"

            ],

            n_jobs=-1

        )

        results = {

            "accuracy_mean": float(np.mean(scores["test_accuracy"])),

            "accuracy_std": float(np.std(scores["test_accuracy"])),

            "precision_mean": float(np.mean(scores["test_precision"])),

            "recall_mean": float(np.mean(scores["test_recall"])),

            "f1_mean": float(np.mean(scores["test_f1"])),

            "roc_auc_mean": float(np.mean(scores["test_roc_auc"]))

        }

        output = (

            self.settings.REPORTS_DIR

            / "cross_validation.json"

        )

        with open(output, "w") as fp:

            json.dump(results, fp, indent=4)

        logger.info("Cross validation completed.")

        return results


def main():

    validator = CrossValidator()

    results = validator.run()

    print()

    print("=" * 60)

    print("CROSS VALIDATION COMPLETED")

    print("=" * 60)

    print()

    for metric, value in results.items():

        print(f"{metric:20s}: {value:.4f}")

    print()


if __name__ == "__main__":

    main()
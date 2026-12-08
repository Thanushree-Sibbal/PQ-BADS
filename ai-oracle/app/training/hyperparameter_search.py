"""
hyperparameter_search.py

Enterprise Hyperparameter Optimization
"""

from __future__ import annotations

import json

import pandas as pd
from sklearn.model_selection import GridSearchCV, StratifiedKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from app.core.config import get_settings
from app.models.random_forest_model import RandomForestModel
from app.utils.logger import get_logger


logger = get_logger(__name__)


class HyperparameterSearch:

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

    # ---------------------------------------------------------

    def load_dataset(self):

        logger.info("Loading dataset...")

        dataframe = pd.read_csv(

            self.settings.DATASET_PATH.parent
            / "transactions_features.csv"

        )

        dataframe["label"] = dataframe["label"].map({

            "Normal": 0,
            "Suspicious": 1

        })

        return dataframe

    # ---------------------------------------------------------

    def run(self):

        dataframe = self.load_dataset()

        X = dataframe[self.FEATURE_COLUMNS]

        y = dataframe[self.TARGET_COLUMN]

        pipeline = Pipeline([

            ("scaler", StandardScaler()),

            ("model", RandomForestModel().estimator)

        ])

        parameter_grid = {

            "model__n_estimators": [

                200,
                300,
                400

            ],

            "model__max_depth": [

                15,
                20,
                25

            ],

            "model__min_samples_split": [

                2,
                5,
                10

            ],

            "model__min_samples_leaf": [

                1,
                2,
                4

            ]

        }

        cv = StratifiedKFold(

            n_splits=self.settings.CROSS_VALIDATION_FOLDS,

            shuffle=True,

            random_state=self.settings.RANDOM_STATE

        )

        logger.info("Running GridSearchCV...")

        search = GridSearchCV(

            estimator=pipeline,

            param_grid=parameter_grid,

            scoring="f1",

            cv=cv,

            n_jobs=-1,

            verbose=2

        )

        search.fit(X, y)

        results = {

            "best_score": float(search.best_score_),

            "best_parameters": search.best_params_

        }

        output = (

            self.settings.REPORTS_DIR

            / "best_hyperparameters.json"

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

        logger.info("Hyperparameter search completed.")

        return results


def main():

    search = HyperparameterSearch()

    results = search.run()

    print()

    print("=" * 60)

    print("HYPERPARAMETER SEARCH COMPLETED")

    print("=" * 60)

    print()

    print(f"Best F1 Score : {results['best_score']:.4f}")

    print()

    print("Best Parameters")

    print("----------------")

    for key, value in results["best_parameters"].items():

        print(f"{key} : {value}")

    print()


if __name__ == "__main__":

    main()
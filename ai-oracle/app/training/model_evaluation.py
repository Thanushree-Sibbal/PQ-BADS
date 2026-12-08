"""
model_evaluation.py

Enterprise Model Evaluation

Generates:
- Accuracy
- Precision
- Recall
- F1 Score
- ROC-AUC
- Confusion Matrix
- Classification Report

Outputs:
artifacts/reports/
    evaluation_metrics.json
    classification_report.json
    confusion_matrix.csv
"""

from __future__ import annotations

import json

import joblib
import pandas as pd

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
    classification_report
)
from sklearn.model_selection import train_test_split

from app.core.config import get_settings
from app.utils.logger import get_logger


logger = get_logger(__name__)


class ModelEvaluator:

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

        dataframe = pd.read_csv(

            self.settings.DATASET_PATH.parent
            / "transactions_features.csv"

        )

        dataframe["label"] = dataframe["label"].map({

            "Normal": 0,
            "Suspicious": 1

        })

        return dataframe

    # -----------------------------------------------------

    def load_artifacts(self):

        model = joblib.load(

            self.settings.MODEL_PATH

        )

        scaler = joblib.load(

            self.settings.SCALER_PATH

        )

        return model, scaler

    # -----------------------------------------------------

    def evaluate(self):

        dataframe = self.load_dataset()

        X = dataframe[self.FEATURE_COLUMNS]

        y = dataframe[self.TARGET_COLUMN]

        X_train, X_test, y_train, y_test = train_test_split(

            X,
            y,
            test_size=self.settings.TEST_SIZE,
            stratify=y,
            random_state=self.settings.RANDOM_STATE

        )

        model, scaler = self.load_artifacts()

        X_test_scaled = scaler.transform(X_test)

        predictions = model.predict(X_test_scaled)

        probabilities = model.predict_proba(

            X_test_scaled

        )[:, 1]

        metrics = {

            "accuracy": float(

                accuracy_score(y_test, predictions)

            ),

            "precision": float(

                precision_score(y_test, predictions)

            ),

            "recall": float(

                recall_score(y_test, predictions)

            ),

            "f1_score": float(

                f1_score(y_test, predictions)

            ),

            "roc_auc": float(

                roc_auc_score(y_test, probabilities)

            )

        }

        report = classification_report(

            y_test,
            predictions,
            output_dict=True

        )

        matrix = confusion_matrix(

            y_test,
            predictions

        )

        return metrics, report, matrix

    # -----------------------------------------------------

    def save_results(

        self,

        metrics,

        report,

        matrix

    ):

        reports_dir = self.settings.REPORTS_DIR

        reports_dir.mkdir(

            parents=True,

            exist_ok=True

        )

        with open(

            reports_dir / "evaluation_metrics.json",

            "w",

            encoding="utf-8"

        ) as fp:

            json.dump(

                metrics,

                fp,

                indent=4

            )

        with open(

            reports_dir / "classification_report.json",

            "w",

            encoding="utf-8"

        ) as fp:

            json.dump(

                report,

                fp,

                indent=4

            )

        pd.DataFrame(

            matrix,

            columns=["Pred_Normal", "Pred_Suspicious"],
            index=["Actual_Normal", "Actual_Suspicious"]

        ).to_csv(

            reports_dir / "confusion_matrix.csv"

        )

        logger.info(

            "Evaluation reports saved."

        )

    # -----------------------------------------------------

    def run(self):

        metrics, report, matrix = self.evaluate()

        self.save_results(

            metrics,
            report,
            matrix

        )

        return metrics


def main():

    evaluator = ModelEvaluator()

    metrics = evaluator.run()

    print()

    print("=" * 60)

    print("MODEL EVALUATION COMPLETED")

    print("=" * 60)

    print()

    for key, value in metrics.items():

        print(f"{key:12s}: {value:.4f}")

    print()


if __name__ == "__main__":

    main()
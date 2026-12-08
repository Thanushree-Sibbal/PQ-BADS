"""
augment_trust_features.py

AI Oracle Trust Context Augmentation Pipeline

Purpose
-------
The base transaction dataset contains transaction-level security
features but does not contain sufficient wallet reputation and
sender-receiver relationship context.

This module augments the synthetic training dataset with contextual
features required to distinguish:

1. Legitimate first-time transactions
2. Suspicious first-time transactions
3. Legitimate established transactions
4. Suspicious transactions involving established wallets

IMPORTANT
---------
The generated trust/context values are synthetic training features.
They must not be represented as real historical wallet observations.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from app.core.config import get_settings
from app.utils.logger import get_logger


logger = get_logger(__name__)


class TrustFeatureAugmenter:

    RANDOM_SEED = 42

    def __init__(self):

        self.settings = get_settings()

        self.rng = np.random.default_rng(
            self.RANDOM_SEED
        )

    # --------------------------------------------------
    # Load
    # --------------------------------------------------

    def load(self):

        path = (
            self.settings.DATASET_PATH.parent
            / "transactions_cleaned.csv"
        )

        logger.info(
            "Loading cleaned dataset for trust augmentation..."
        )

        dataframe = pd.read_csv(path)

        logger.info(
            "Loaded %d transactions.",
            len(dataframe)
        )

        return dataframe

    # --------------------------------------------------
    # Helper
    # --------------------------------------------------

    def random_bool(
        self,
        probability: float,
        size: int
    ):

        return (
            self.rng.random(size)
            < probability
        ).astype(int)

    # --------------------------------------------------
    # Known-to-System Features
    # --------------------------------------------------

    def add_known_wallet_features(
        self,
        dataframe
    ):

        logger.info(
            "Creating wallet registration context."
        )

        rows = len(dataframe)

        # Most senders in a functioning payment system
        # are assumed to be known to the platform.

        dataframe["senderKnownToSystem"] = (
            self.random_bool(
                probability=0.94,
                size=rows
            )
        )

        # Receiver registration is influenced by
        # whether the receiver is represented as new.

        receiver_probabilities = np.where(

            dataframe["newReceiver"].astype(bool),

            0.35,

            0.92

        )

        dataframe["receiverKnownToSystem"] = (

            self.rng.random(rows)
            <
            receiver_probabilities

        ).astype(int)

        return dataframe

    # --------------------------------------------------
    # Verification Features
    # --------------------------------------------------

    def add_verification_features(
        self,
        dataframe
    ):

        logger.info(
            "Creating wallet verification context."
        )

        rows = len(dataframe)

        sender_verified_probability = np.where(

            dataframe["senderKnownToSystem"] == 1,

            0.97,

            0.20

        )

        receiver_verified_probability = np.where(

            dataframe["receiverKnownToSystem"] == 1,

            0.95,

            0.15

        )

        dataframe["senderVerified"] = (

            self.rng.random(rows)
            <
            sender_verified_probability

        ).astype(int)

        dataframe["receiverVerified"] = (

            self.rng.random(rows)
            <
            receiver_verified_probability

        ).astype(int)

        return dataframe

    # --------------------------------------------------
    # Historical Transaction Features
    # --------------------------------------------------

    def add_history_features(
        self,
        dataframe
    ):

        logger.info(
            "Creating historical reputation features."
        )

        sender_count = (
            dataframe[
                "senderTransactionCount"
            ]
            .clip(lower=0)
            .astype(int)
        )

        receiver_count = (
            dataframe[
                "receiverTransactionCount"
            ]
            .clip(lower=0)
            .astype(int)
        )

        # ------------------------------------------------
        # Successful history
        # ------------------------------------------------

        sender_success_ratio = (
            self.rng.uniform(
                0.70,
                0.99,
                len(dataframe)
            )
        )

        receiver_success_ratio = (
            self.rng.uniform(
                0.70,
                0.99,
                len(dataframe)
            )
        )

        dataframe[
            "senderSuccessfulTxCount"
        ] = (

            sender_count
            * sender_success_ratio

        ).astype(int)

        dataframe[
            "receiverSuccessfulTxCount"
        ] = (

            receiver_count
            * receiver_success_ratio

        ).astype(int)

        # ------------------------------------------------
        # Remaining transactions
        # ------------------------------------------------

        sender_remaining = (

            sender_count
            -
            dataframe[
                "senderSuccessfulTxCount"
            ]

        ).clip(lower=0)

        receiver_remaining = (

            receiver_count
            -
            dataframe[
                "receiverSuccessfulTxCount"
            ]

        ).clip(lower=0)

        # Split remaining history between rejected
        # and quarantined transactions.

        sender_reject_ratio = self.rng.uniform(
            0.25,
            0.75,
            len(dataframe)
        )

        receiver_reject_ratio = self.rng.uniform(
            0.25,
            0.75,
            len(dataframe)
        )

        dataframe[
            "senderRejectedTxCount"
        ] = (

            sender_remaining
            * sender_reject_ratio

        ).astype(int)

        dataframe[
            "receiverRejectedTxCount"
        ] = (

            receiver_remaining
            * receiver_reject_ratio

        ).astype(int)

        dataframe[
            "senderQuarantinedTxCount"
        ] = (

            sender_remaining
            -
            dataframe[
                "senderRejectedTxCount"
            ]

        ).astype(int)

        dataframe[
            "receiverQuarantinedTxCount"
        ] = (

            receiver_remaining
            -
            dataframe[
                "receiverRejectedTxCount"
            ]

        ).astype(int)

        return dataframe

    # --------------------------------------------------
    # Historical Risk
    # --------------------------------------------------

    def add_historical_risk(
        self,
        dataframe
    ):

        logger.info(
            "Creating historical wallet risk features."
        )

    # --------------------------------------------------
    # Sender historical reputation
    # --------------------------------------------------

        sender_total = (

            dataframe["senderSuccessfulTxCount"]

            + dataframe["senderRejectedTxCount"]

            + dataframe["senderQuarantinedTxCount"]

        ).clip(lower=1)

        sender_negative_score = (

            dataframe["senderRejectedTxCount"] * 100

            + dataframe["senderQuarantinedTxCount"] * 70

        )

        sender_risk = (

            sender_negative_score

            / sender_total

        ) * 10

    # --------------------------------------------------
    # Receiver historical reputation
    # --------------------------------------------------

        receiver_total = (

            dataframe["receiverSuccessfulTxCount"]

            + dataframe["receiverRejectedTxCount"]

            + dataframe["receiverQuarantinedTxCount"]

        ).clip(lower=1)

        receiver_negative_score = (

            dataframe["receiverRejectedTxCount"] * 100

            + dataframe["receiverQuarantinedTxCount"] * 70

        )

        receiver_risk = (

            receiver_negative_score

            / receiver_total

        ) * 10

    # --------------------------------------------------
    # Clamp to Oracle 0-1000 scale
    # --------------------------------------------------

        dataframe[
            "senderHistoricalRisk"
        ] = np.clip(

            sender_risk,

            0,

            1000

        ).round().astype(int)

        dataframe[
            "receiverHistoricalRisk"
        ] = np.clip(

            receiver_risk,

            0,

            1000

        ).round().astype(int)

    # --------------------------------------------------
    # Canonical wallet risk
    # --------------------------------------------------

        dataframe[
            "walletRiskScore"
        ] = np.maximum(

        dataframe[
            "senderHistoricalRisk"
        ],

        dataframe[
            "receiverHistoricalRisk"
        ]

    )

        return dataframe

    # --------------------------------------------------
    # Sender-Receiver Relationship
    # --------------------------------------------------

    def add_relationship_features(
        self,
        dataframe
    ):

        logger.info(
            "Creating sender-receiver relationship features."
        )

        rows = len(dataframe)

        # A significant portion of transactions should be
        # first interactions.
        #
        # Critically, first interaction is NOT tied directly
        # to the fraud label.

        first_transaction = self.random_bool(

            probability=0.35,

            size=rows

        )

        dataframe[
            "firstTransactionBetweenWallets"
        ] = first_transaction

        previous_interactions = self.rng.integers(

            low=1,

            high=40,

            size=rows

        )

        dataframe[
            "senderReceiverInteractionCount"
        ] = np.where(

            first_transaction == 1,

            0,

            previous_interactions

        ).astype(int)

        return dataframe

    # --------------------------------------------------
    # Correct Contradictory Context
    # --------------------------------------------------

    def enforce_security_consistency(
        self,
        dataframe
    ):

        logger.info(
            "Applying security-context consistency rules."
        )

        # ------------------------------------------------
        # Blocked wallets
        # ------------------------------------------------
        #
        # A blocked participant is an explicit security
        # condition rather than a behavioural uncertainty.

        blocked = (

            dataframe["senderBlocked"].astype(bool)

            |

            dataframe["receiverBlocked"].astype(bool)

        )

        dataframe.loc[
            blocked,
            "label"
        ] = "Suspicious"

        # ------------------------------------------------
        # Invalid transaction PQ signature
        # ------------------------------------------------

        invalid_pq = (

            ~dataframe[
                "pqVerified"
            ].astype(bool)

        )

        dataframe.loc[
            invalid_pq,
            "label"
        ] = "Suspicious"

        return dataframe

    # --------------------------------------------------
    # Ensure First Transactions Exist in Both Classes
    # --------------------------------------------------

    def validate_first_transaction_distribution(
        self,
        dataframe
    ):

        subset = dataframe.loc[

            dataframe[
                "firstTransactionBetweenWallets"
            ] == 1

        ]

        distribution = (

            subset["label"]
            .value_counts()
            .to_dict()

        )

        logger.info(
            "First-transaction label distribution: %s",
            distribution
        )

        if "Normal" not in distribution:

            raise ValueError(
                "No legitimate first transactions generated."
            )

        if "Suspicious" not in distribution:

            raise ValueError(
                "No suspicious first transactions generated."
            )

    # --------------------------------------------------
    # Save
    # --------------------------------------------------

    def save(
        self,
        dataframe
    ):

        output = (

            self.settings.DATASET_PATH.parent

            / "transactions_augmented.csv"

        )

        dataframe.to_csv(

            output,

            index=False

        )

        logger.info(
            "Augmented dataset saved to %s",
            output
        )

        return output

    # --------------------------------------------------
    # Pipeline
    # --------------------------------------------------

    def augment(self):

        dataframe = self.load()

        dataframe = (
            self.add_known_wallet_features(
                dataframe
            )
        )

        dataframe = (
            self.add_verification_features(
                dataframe
            )
        )

        dataframe = (
            self.add_history_features(
                dataframe
            )
        )

        dataframe = (
            self.add_historical_risk(
                dataframe
            )
        )

        dataframe = (
            self.add_relationship_features(
                dataframe
            )
        )

        dataframe = (
            self.enforce_security_consistency(
                dataframe
            )
        )

        self.validate_first_transaction_distribution(
            dataframe
        )

        output = self.save(
            dataframe
        )

        logger.info(
            "Trust feature augmentation completed."
        )

        return dataframe, output


def main():

    augmenter = TrustFeatureAugmenter()

    dataframe, output = augmenter.augment()

    print()
    print("=" * 60)
    print("TRUST FEATURE AUGMENTATION COMPLETED")
    print("=" * 60)
    print()

    print(
        f"Rows     : {len(dataframe)}"
    )

    print(
        f"Columns  : {len(dataframe.columns)}"
    )

    print(
        f"Saved To : {output}"
    )

    print()

    print(
        "First Transaction Distribution:"
    )

    print(

        dataframe.loc[
            dataframe[
                "firstTransactionBetweenWallets"
            ] == 1,
            "label"
        ].value_counts()

    )

    print()


if __name__ == "__main__":

    main()
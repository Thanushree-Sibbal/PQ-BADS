from datetime import datetime

import pandas as pd

from app.preprocessing.feature_engineering import (
    FEATURE_COLUMNS,
    FeatureEngineer,
)
from app.schemas.prediction import PredictionRequest


def test_transform_request():
    request = PredictionRequest(
        transactionId="TX1001",
        sender="walletA",
        receiver="walletB",
        amount=750.25,
        timestamp=datetime.fromisoformat(
            "2026-01-01T14:35:00"
        ),
        transactionCount=12,
        walletRiskScore=350,
        senderBlocked=False,
        receiverBlocked=True,
    )

    features = FeatureEngineer.transform_request(request)

    assert list(features.columns) == FEATURE_COLUMNS
    assert features.shape == (1, 7)

    assert features.iloc[0]["amount"] == 750.25
    assert features.iloc[0]["hour_of_day"] == 14
    assert features.iloc[0]["receiver_blocked"] == 1


def test_transform_dataframe():
    dataframe = pd.DataFrame(
        {
            "amount": [100, 200],
            "timestamp": [
                "2026-01-01T10:15:00",
                "2026-01-01T23:45:00",
            ],
            "transactionCount": [5, 9],
            "walletRiskScore": [120, 800],
            "senderBlocked": [False, True],
            "receiverBlocked": [False, True],
        }
    )

    transformed = FeatureEngineer.transform_dataframe(
        dataframe
    )

    assert list(transformed.columns) == FEATURE_COLUMNS

    assert transformed.shape == (2, 7)

    assert transformed.loc[0, "hour_of_day"] == 10
    assert transformed.loc[1, "hour_of_day"] == 23

    assert transformed.loc[1, "sender_blocked"] == 1
    assert transformed.loc[0, "receiver_blocked"] == 0


def test_feature_column_count():
    assert len(FEATURE_COLUMNS) == 7
from pathlib import Path

import pandas as pd
import pytest

from app.preprocessing.scaler import ScalerService


def sample_features() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "amount": [100.0, 250.0, 400.0],
            "hour_of_day": [8, 12, 20],
            "transaction_frequency": [2, 5, 8],
            "wallet_risk_score": [100, 300, 700],
            "sender_blocked": [0, 0, 1],
            "receiver_blocked": [0, 1, 1],
            "historical_transaction_count": [2, 5, 8],
        }
    )


def test_fit_transform():
    scaler_service = ScalerService()

    transformed = scaler_service.fit_transform(
        sample_features()
    )

    assert transformed.shape == (3, 7)


def test_transform_after_fit():
    scaler_service = ScalerService()

    scaler_service.fit(sample_features())

    transformed = scaler_service.transform(
        sample_features()
    )

    assert transformed.shape == (3, 7)


def test_save_and_load(tmp_path: Path):
    scaler_service = ScalerService()

    scaler_service.scaler_path = tmp_path / "scaler.pkl"

    scaler_service.fit(sample_features())

    scaler_service.save()

    assert scaler_service.scaler_path.exists()

    loaded_scaler = scaler_service.load()

    assert loaded_scaler is not None


def test_load_missing_scaler(tmp_path: Path):
    scaler_service = ScalerService()

    scaler_service.scaler_path = (
        tmp_path / "missing_scaler.pkl"
    )

    with pytest.raises(FileNotFoundError):
        scaler_service.load()
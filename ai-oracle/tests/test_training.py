from unittest.mock import MagicMock, patch

import pandas as pd

from app.training.train_model import ModelTrainer


def sample_dataset() -> pd.DataFrame:
    """
    Returns a dataset large enough for stratified train/test split.
    """

    return pd.DataFrame(
        {
            "amount": [
                100, 200, 300, 400, 500,
                600, 700, 800, 900, 1000
            ],
            "timestamp": [
                "2026-01-01T10:00:00",
                "2026-01-01T11:00:00",
                "2026-01-01T12:00:00",
                "2026-01-01T13:00:00",
                "2026-01-01T14:00:00",
                "2026-01-01T15:00:00",
                "2026-01-01T16:00:00",
                "2026-01-01T17:00:00",
                "2026-01-01T18:00:00",
                "2026-01-01T19:00:00",
            ],
            "transactionCount": [
                2, 5, 7, 10, 12,
                15, 18, 20, 24, 28
            ],
            "walletRiskScore": [
                50, 100, 150, 250, 350,
                500, 650, 750, 900, 950
            ],
            "senderBlocked": [
                0, 0, 0, 0, 0,
                0, 1, 1, 1, 1
            ],
            "receiverBlocked": [
                0, 0, 0, 1, 0,
                0, 1, 0, 1, 1
            ],
            "label": [
                0, 0, 0, 0, 0,
                1, 1, 1, 1, 1
            ],
        }
    )


@patch("app.training.train_model.pd.read_csv")
def test_load_dataset(mock_read_csv):
    dataset = sample_dataset()

    mock_read_csv.return_value = dataset

    trainer = ModelTrainer()

    trainer.dataset_path = MagicMock()
    trainer.dataset_path.exists.return_value = True

    loaded = trainer.load_dataset()

    assert not loaded.empty
    assert len(loaded) == len(dataset)


def test_prepare_data():
    trainer = ModelTrainer()

    (
        x_train,
        x_test,
        y_train,
        y_test,
    ) = trainer.prepare_data(sample_dataset())

    assert x_train.shape[1] == 7
    assert x_test.shape[1] == 7

    assert len(x_train) > 0
    assert len(x_test) > 0

    assert len(y_train) > 0
    assert len(y_test) > 0


@patch.object(ModelTrainer, "load_dataset")
def test_train(mock_loader):
    mock_loader.return_value = sample_dataset()

    trainer = ModelTrainer()

    model = trainer.train()

    assert model is not None

    assert hasattr(model, "fit")
    assert hasattr(model, "predict")
    assert hasattr(model, "predict_proba")
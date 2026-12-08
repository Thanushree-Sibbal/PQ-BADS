from unittest.mock import patch

import pytest

from app.services.model_loader import ModelLoader


def teardown_function():
    """
    Reset cached artifacts after each test.
    """
    ModelLoader.unload()


@patch("app.services.model_loader.joblib.load")
@patch("pathlib.Path.exists")
def test_load_model_success(
    mock_exists,
    mock_joblib_load,
):
    mock_exists.return_value = True

    mock_joblib_load.side_effect = [
        object(),  # model
        object(),  # scaler
    ]

    ModelLoader.load()

    assert ModelLoader.is_loaded()


@patch("pathlib.Path.exists")
def test_missing_model_artifact(
    mock_exists,
):
    mock_exists.return_value = False

    with pytest.raises(FileNotFoundError):
        ModelLoader.load()


@patch("app.services.model_loader.joblib.load")
@patch("pathlib.Path.exists")
def test_get_model(
    mock_exists,
    mock_joblib_load,
):
    mock_exists.return_value = True

    mock_joblib_load.side_effect = [
        object(),
        object(),
    ]

    model = ModelLoader.get_model()

    assert model is not None


@patch("app.services.model_loader.joblib.load")
@patch("pathlib.Path.exists")
def test_get_scaler(
    mock_exists,
    mock_joblib_load,
):
    mock_exists.return_value = True

    mock_joblib_load.side_effect = [
        object(),
        object(),
    ]

    scaler = ModelLoader.get_scaler()

    assert scaler is not None


def test_unload():
    ModelLoader._model = object()
    ModelLoader._scaler = object()

    assert ModelLoader.is_loaded()

    ModelLoader.unload()

    assert not ModelLoader.is_loaded()
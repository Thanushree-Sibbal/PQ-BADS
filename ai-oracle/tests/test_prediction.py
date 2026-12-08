from unittest.mock import patch

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


VALID_REQUEST = {
    "transactionId": "TXN-10001",
    "sender": "wallet_sender",
    "receiver": "wallet_receiver",
    "amount": 2500.50,
    "timestamp": "2026-01-15T10:20:30",
    "transactionCount": 15,
    "walletRiskScore": 420,
    "senderBlocked": False,
    "receiverBlocked": False,
}


@patch("app.services.prediction_service.PredictionService.predict")
def test_predict_success(mock_predict):
    mock_predict.return_value = {
        "riskScore": 425,
        "anomalyProbability": 0.425,
        "confidence": 0.91,
        "decision": "QUARANTINED",
    }

    response = client.post("/predict", json=VALID_REQUEST)

    assert response.status_code == 200

    data = response.json()

    assert data["riskScore"] == 425
    assert data["decision"] == "QUARANTINED"
    assert data["confidence"] == 0.91
    assert data["anomalyProbability"] == 0.425


def test_predict_validation_error():
    invalid_request = VALID_REQUEST.copy()
    invalid_request.pop("amount")

    response = client.post("/predict", json=invalid_request)

    assert response.status_code == 422


def test_predict_invalid_wallet_risk_score():
    invalid_request = VALID_REQUEST.copy()
    invalid_request["walletRiskScore"] = 1201

    response = client.post("/predict", json=invalid_request)

    assert response.status_code == 422


def test_predict_negative_amount():
    invalid_request = VALID_REQUEST.copy()
    invalid_request["amount"] = -50

    response = client.post("/predict", json=invalid_request)

    assert response.status_code == 422


@patch("app.services.prediction_service.PredictionService.predict")
def test_prediction_service_failure(mock_predict):
    mock_predict.side_effect = Exception("Unexpected failure")

    response = client.post("/predict", json=VALID_REQUEST)

    assert response.status_code == 500

    body = response.json()

    assert body["detail"] == "Prediction failed."
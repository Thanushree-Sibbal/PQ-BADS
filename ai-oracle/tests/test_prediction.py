from unittest.mock import patch

from fastapi.testclient import TestClient

from main import app


client = TestClient(app)


@patch("app.api.prediction.get_explanation_service")
def test_prediction_endpoint_passes_wallet_snapshot_keys(mock_service, prediction_features):
    class StubService:
        def explain(self, transaction):
            assert transaction["senderAddress"] == "0xAbC"
            assert transaction["receiverAddress"] == "0xDef"
            return {"decision": "APPROVED", "riskScore": 120}

    mock_service.return_value = StubService()
    prediction_features.update(senderAddress="0xAbC", receiverAddress="0xDef")
    response = client.post("/prediction/", json=prediction_features)
    assert response.status_code == 200
    assert response.json()["data"]["decision"] == "APPROVED"


def test_prediction_endpoint_rejects_missing_feature(prediction_features):
    prediction_features.pop("amount")
    response = client.post("/prediction/", json=prediction_features)
    assert response.status_code == 422

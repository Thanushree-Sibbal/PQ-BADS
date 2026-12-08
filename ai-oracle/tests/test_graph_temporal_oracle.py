from unittest.mock import Mock

import numpy as np

from app.services.graph_temporal_service import GraphTemporalService
from app.services.security_oracle import SecurityOracle


def test_graph_temporal_inputs_are_fixed_size(prediction_features):
    service = GraphTemporalService()
    nodes, adjacency = service._node_features(prediction_features)
    sequence = service._sequence(prediction_features)

    assert nodes.shape == (8, 8)
    assert adjacency.shape == (8, 8)
    assert adjacency[0, 1] == 1
    assert sequence.shape == (16, 5)
    assert np.isfinite(nodes).all()
    assert np.isfinite(sequence).all()


def test_invalid_pq_signature_is_always_blocked(monkeypatch, prediction_features):
    oracle = SecurityOracle()
    predictor = Mock()
    predictor.predict.return_value = {
        "probability": 0.02,
        "attackType": "normal",
        "classProbabilities": {"normal": 0.98},
        "inferenceLatencyMs": 1.0,
    }
    monkeypatch.setattr(oracle, "predictor", predictor)
    prediction_features["pqVerified"] = False

    result = oracle.evaluate(prediction_features)

    assert result["securityStatus"] == "MALICIOUS"
    assert result["decision"] == "REJECTED"
    assert result["attackType"] == "invalid_signature"


def test_replayed_nonce_is_blocked(monkeypatch, prediction_features):
    oracle = SecurityOracle()
    predictor = Mock()
    predictor.predict.return_value = {
        "probability": 0.01,
        "attackType": "normal",
        "classProbabilities": {"normal": 0.99},
        "inferenceLatencyMs": 1.0,
    }
    monkeypatch.setattr(oracle, "predictor", predictor)
    prediction_features.update(
        transactionNonce=8,
        previouslyUsedNonces=[8],
    )

    result = oracle.evaluate(prediction_features)

    assert result["securitySignals"]["replay"] is True
    assert result["decision"] == "REJECTED"


def test_sender_spoofing_is_blocked(monkeypatch, prediction_features):
    oracle = SecurityOracle()
    predictor = Mock()
    predictor.predict.return_value = {
        "probability": 0.01,
        "attackType": "normal",
        "classProbabilities": {"normal": 0.99},
        "inferenceLatencyMs": 1.0,
    }
    monkeypatch.setattr(oracle, "predictor", predictor)
    prediction_features.update(
        senderAddress="0x1111111111111111111111111111111111111111",
        authenticatedSenderAddress="0x2222222222222222222222222222222222222222",
    )

    result = oracle.evaluate(prediction_features)

    assert result["securitySignals"]["spoofing"] is True
    assert result["decision"] == "REJECTED"


def test_malicious_model_probability_is_rejected(monkeypatch, prediction_features):
    oracle = SecurityOracle()
    predictor = Mock()
    predictor.predict.return_value = {
        "probability": 0.81,
        "attackType": "abnormal_behavior",
        "classProbabilities": {"abnormal_behavior": 0.81},
        "inferenceLatencyMs": 1.0,
    }
    monkeypatch.setattr(oracle, "predictor", predictor)

    result = oracle.evaluate(prediction_features)

    assert result["securityStatus"] == "MALICIOUS"
    assert result["riskScore"] == 810
    assert result["decision"] == "REJECTED"


def test_normal_transaction_is_allowed(monkeypatch, prediction_features):
    oracle = SecurityOracle()
    predictor = Mock()
    predictor.predict.return_value = {
        "probability": 0.08,
        "attackType": "normal",
        "classProbabilities": {"normal": 0.92},
        "inferenceLatencyMs": 1.0,
    }
    monkeypatch.setattr(oracle, "predictor", predictor)

    result = oracle.evaluate(prediction_features)

    assert result["securityStatus"] == "NORMAL"
    assert result["decision"] == "APPROVED"


def test_suspicious_pattern_is_monitored(monkeypatch, prediction_features):
    oracle = SecurityOracle()
    predictor = Mock()
    predictor.predict.return_value = {
        "probability": 0.51,
        "attackType": "abnormal_behavior",
        "classProbabilities": {"abnormal_behavior": 0.51},
        "inferenceLatencyMs": 1.0,
    }
    monkeypatch.setattr(oracle, "predictor", predictor)

    result = oracle.evaluate(prediction_features)

    assert result["securityStatus"] == "SUSPICIOUS"
    assert result["decision"] == "APPROVED"


def test_flash_loan_rule_blocks_contract_burst(
    monkeypatch,
    prediction_features,
):
    oracle = SecurityOracle()
    predictor = Mock()
    predictor.predict.return_value = {
        "probability": 0.12,
        "attackType": "normal",
        "classProbabilities": {"normal": 0.88},
        "inferenceLatencyMs": 1.0,
    }
    monkeypatch.setattr(oracle, "predictor", predictor)
    prediction_features.update(
        smartContractInteraction=True,
        rapidTransactionCount=12,
        amountDeviationRatio=8,
    )

    result = oracle.evaluate(prediction_features)

    assert result["securitySignals"]["flash_loan"] is True
    assert result["securityStatus"] == "MALICIOUS"
    assert result["decision"] == "REJECTED"

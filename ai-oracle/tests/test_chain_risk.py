from app.services.chain_risk_service import ChainRiskService


def test_wallet_snapshot_lookup_and_unknown_address(tmp_path):
    snapshot = tmp_path / "scores.csv"
    snapshot.write_text(
        "wallet,prediction,anomaly_score,risk_level\n"
        "0xAbC,-1,-0.1,High\n",
        encoding="utf-8",
    )
    service = ChainRiskService(snapshot)
    assert service.lookup("0xabc")["prediction"] == -1
    assert service.lookup("0xabc")["riskScore"] == 600
    assert service.lookup("0x0000000000000000000000000000000000000001") is None

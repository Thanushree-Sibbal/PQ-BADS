import pytest


@pytest.fixture
def prediction_features():
    return {
        "amount": 12.5, "blockNumber": 0, "gasUsed": 21000, "gasPrice": 0,
        "senderWalletAge": 100, "receiverWalletAge": 10,
        "senderTransactionCount": 12, "receiverTransactionCount": 2,
        "walletRiskScore": 0, "senderBlocked": False, "receiverBlocked": False,
        "pqVerified": True, "rapidTransactionCount": 1,
        "averageTransactionAmount24h": 10.0, "deviationFromAverage": 0.25,
        "unusualTime": False, "smartContractInteraction": False, "newReceiver": False,
        "geoRiskScore": 0, "deviceRiskScore": 0, "hour": 12, "dayOfWeek": 1,
        "month": 10, "isWeekend": False, "logAmount": 2.6,
        "amountDeviationRatio": 1.14, "transactionVelocity": 0.07,
        "walletAgeDifference": 90, "blockedWallet": False, "walletRiskCategory": 0,
        "senderKnownToSystem": True, "receiverKnownToSystem": True,
        "senderVerified": True, "receiverVerified": True,
        "senderSuccessfulTxCount": 12, "receiverSuccessfulTxCount": 2,
        "senderRejectedTxCount": 0, "receiverRejectedTxCount": 0,
        "senderQuarantinedTxCount": 0, "receiverQuarantinedTxCount": 0,
        "senderHistoricalRisk": 0, "receiverHistoricalRisk": 0,
        "senderReceiverInteractionCount": 1, "firstTransactionBetweenWallets": False,
    }

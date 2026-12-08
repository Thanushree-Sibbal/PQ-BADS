"""
prediction.py

Pydantic schemas for AI Oracle prediction requests.

The PredictionRequest schema represents the canonical
44-feature contract shared between the Backend and
AI Oracle.
"""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class PredictionRequest(BaseModel):

    # --------------------------------------------------
    # Blockchain / Transaction
    # --------------------------------------------------

    amount: float
    blockNumber: int
    gasUsed: float
    gasPrice: float

    # --------------------------------------------------
    # Wallet Behaviour
    # --------------------------------------------------

    senderWalletAge: int
    receiverWalletAge: int

    senderTransactionCount: int
    receiverTransactionCount: int

    walletRiskScore: int

    senderBlocked: bool
    receiverBlocked: bool

    pqVerified: bool

    rapidTransactionCount: int

    averageTransactionAmount24h: float
    deviationFromAverage: float

    unusualTime: bool
    smartContractInteraction: bool
    newReceiver: bool

    geoRiskScore: int
    deviceRiskScore: int

    # --------------------------------------------------
    # Temporal Features
    # --------------------------------------------------

    hour: int
    dayOfWeek: int
    month: int
    isWeekend: bool

    # --------------------------------------------------
    # Engineered Features
    # --------------------------------------------------

    logAmount: float
    amountDeviationRatio: float
    transactionVelocity: float
    walletAgeDifference: int

    blockedWallet: bool
    walletRiskCategory: int

    # --------------------------------------------------
    # Wallet Reputation / Historical Features
    # --------------------------------------------------

    senderKnownToSystem: bool
    receiverKnownToSystem: bool

    senderVerified: bool
    receiverVerified: bool

    senderSuccessfulTxCount: int
    receiverSuccessfulTxCount: int

    senderRejectedTxCount: int
    receiverRejectedTxCount: int

    senderQuarantinedTxCount: int
    receiverQuarantinedTxCount: int

    senderHistoricalRisk: float
    receiverHistoricalRisk: float

    senderReceiverInteractionCount: int

    firstTransactionBetweenWallets: bool
"""
prediction.py

Pydantic schemas for AI Oracle prediction requests.

The PredictionRequest schema represents the canonical
44-feature contract shared between the Backend and
AI Oracle.
"""

from __future__ import annotations

from pydantic import BaseModel, Field


class GraphNode(BaseModel):
    address: str = Field(min_length=1, max_length=128)
    features: list[float] = Field(min_length=8, max_length=8)


class GraphEdge(BaseModel):
    source: str = Field(min_length=1, max_length=128)
    target: str = Field(min_length=1, max_length=128)


class PredictionRequest(BaseModel):

    # Optional lookup keys for the imported GraphSAGE/LSTM wallet snapshot.
    senderAddress: str | None = Field(default=None, min_length=1, max_length=128)
    receiverAddress: str | None = Field(default=None, min_length=1, max_length=128)
    authenticatedSenderAddress: str | None = Field(
        default=None,
        min_length=1,
        max_length=128,
    )
    transactionSequence: list[list[float]] = Field(
        default_factory=list,
        max_length=64,
    )
    graphNodes: list[GraphNode] = Field(default_factory=list, max_length=32)
    graphEdges: list[GraphEdge] = Field(default_factory=list, max_length=64)
    replayDetected: bool = False
    spoofingDetected: bool = False
    flashLoanDetected: bool = False
    transactionNonce: int | None = Field(default=None, ge=0)
    previouslyUsedNonces: list[int] = Field(default_factory=list, max_length=64)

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

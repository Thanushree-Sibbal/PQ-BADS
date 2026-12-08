from __future__ import annotations


def detect_replay(transaction: dict) -> bool:
    nonce = transaction.get("transactionNonce")
    previously_used = transaction.get("previouslyUsedNonces", [])
    return bool(
        transaction.get("replayDetected", False)
        or (
            nonce is not None
            and nonce in previously_used
        )
    )

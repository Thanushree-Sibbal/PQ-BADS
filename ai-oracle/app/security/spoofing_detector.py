from __future__ import annotations


def detect_spoofing(transaction: dict) -> bool:
    authenticated_sender = transaction.get("authenticatedSenderAddress")
    claimed_sender = transaction.get("senderAddress")
    return bool(
        transaction.get("spoofingDetected", False)
        or (
            authenticated_sender
            and claimed_sender
            and authenticated_sender.casefold() != claimed_sender.casefold()
        )
    )

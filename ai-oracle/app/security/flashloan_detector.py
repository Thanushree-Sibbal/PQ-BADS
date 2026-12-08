from __future__ import annotations


def detect_flash_loan(transaction: dict) -> bool:
    if transaction.get("flashLoanDetected", False):
        return True

    sequence = transaction.get("transactionSequence", [])
    contract_steps = sum(
        1 for step in sequence
        if len(step) >= 5 and float(step[4]) >= 0.5
    )
    return bool(
        transaction.get("smartContractInteraction", False)
        and transaction.get("rapidTransactionCount", 0) >= 5
        and (
            transaction.get("amountDeviationRatio", 0) >= 5
            or contract_steps >= 3
        )
    )

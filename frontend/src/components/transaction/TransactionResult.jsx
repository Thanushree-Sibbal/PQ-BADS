import {
    CheckCircle2,
    ShieldAlert,
    ShieldX,
    Copy,
    ExternalLink
} from "lucide-react";

import StatusBadge
    from "../common/StatusBadge";

import RiskMeter
    from "../common/RiskMeter";


function shortenHash(
    value,
    start = 10,
    end = 8
) {

    if (!value) {
        return "—";
    }

    if (
        value.length <=
        start + end + 3
    ) {
        return value;
    }

    return (
        `${value.slice(0, start)}...${
            value.slice(-end)
        }`
    );

}


function TransactionResult({
    result,
    onReset
}) {

    if (!result) {
        return null;
    }


    const decision =
        String(
            result.decision ||
            "UNKNOWN"
        ).toUpperCase();


    const approved =
        decision === "APPROVED";


    const review =
        decision === "REVIEW";


    const Icon =
        approved
            ? CheckCircle2
            : review
                ? ShieldAlert
                : ShieldX;


    async function copyValue(value) {

        if (!value) {
            return;
        }

        try {

            await navigator.clipboard
                .writeText(value);

        } catch {

            // Clipboard availability varies
            // by browser/security context.

        }

    }


    return (

        <section
            className={
                `transaction-result-card result-${decision.toLowerCase()}`
            }
        >

            <div className="transaction-result-header">

                <div
                    className={
                        `transaction-result-icon result-icon-${decision.toLowerCase()}`
                    }
                >

                    <Icon size={30} />

                </div>


                <div>

                    <StatusBadge
                        status={decision}
                    />

                    <h2>

                        {
                            approved
                                ? "Transaction Approved"
                                : review
                                    ? "Transaction Requires Review"
                                    : decision ===
                                        "QUARANTINED"
                                        ? "Transaction Quarantined"
                                        : "Transaction Blocked"
                        }

                    </h2>

                    <p>
                        {
                            result.summary ||
                            result.message ||
                            (
                                approved
                                    ? "The transaction passed all security checks."
                                    : "The transaction was stopped by the security pipeline."
                            )
                        }
                    </p>

                </div>

            </div>


            <RiskMeter
                score={
                    result.riskScore
                }
            />


            <div className="result-metrics">

                <div className="result-metric">

                    <span>
                        AI Classification
                    </span>

                    <strong>
                        {
                            result.label ||
                            (
                                approved
                                    ? "Normal"
                                    : "Suspicious"
                            )
                        }
                    </strong>

                </div>


                <div className="result-metric">

                    <span>
                        Confidence
                    </span>

                    <strong>
                        {
                            Number(
                                result.confidence ||
                                0
                            ).toFixed(2)
                        }%
                    </strong>

                </div>


                <div className="result-metric">

                    <span>
                        PQ Verification
                    </span>

                    <strong>
                        {
                            result.pqVerified === false
                                ? "Failed"
                                : "Verified"
                        }
                    </strong>

                </div>

            </div>


            {
                result.reasons?.length > 0 && (

                    <div className="result-reasons">

                        <h4>
                            Security Analysis
                        </h4>

                        <ul>

                            {
                                result.reasons.map(
                                    (
                                        reason,
                                        index
                                    ) => (

                                        <li
                                            key={
                                                `${reason}-${index}`
                                            }
                                        >
                                            {reason}
                                        </li>

                                    )
                                )
                            }

                        </ul>

                    </div>

                )
            }


            {
                approved &&
                result.transactionId && (

                    <div className="result-blockchain">

                        <h4>
                            Transaction Record
                        </h4>


                        <div className="result-record-row">

                            <span>
                                Transaction ID
                            </span>

                            <div>

                                <code>
                                    {
                                        shortenHash(
                                            result.transactionId
                                        )
                                    }
                                </code>

                                <button
                                    type="button"
                                    onClick={() =>
                                        copyValue(
                                            result.transactionId
                                        )
                                    }
                                    aria-label="Copy transaction ID"
                                >
                                    <Copy size={15} />
                                </button>

                            </div>

                        </div>


                        <div className="result-record-row">

                            <span>
                                Blockchain Hash
                            </span>

                            <div>

                                <code>
                                    {
                                        shortenHash(
                                            result.blockchainTxHash
                                        )
                                    }
                                </code>

                                <button
                                    type="button"
                                    onClick={() =>
                                        copyValue(
                                            result.blockchainTxHash
                                        )
                                    }
                                    aria-label="Copy blockchain hash"
                                >
                                    <Copy size={15} />
                                </button>

                            </div>

                        </div>

                    </div>

                )
            }


            {
                onReset && (

                    <button
                        type="button"
                        className="result-reset-button"
                        onClick={onReset}
                    >
                        {
                            approved
                                ? "Make Another Payment"
                                : "Try Another Transaction"
                        }
                    </button>

                )
            }

        </section>

    );
}


export default TransactionResult;
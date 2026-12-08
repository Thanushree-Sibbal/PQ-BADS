import {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    useNavigate,
    useParams
} from "react-router-dom";

import {
    AlertTriangle,
    ArrowLeft,
    BrainCircuit,
    CheckCircle2,
    Clock3,
    Copy,
    ExternalLink,
    LockKeyhole,
    ShieldAlert,
    ShieldCheck,
    UserCheck,
    XCircle
} from "lucide-react";

import adminService
    from "../services/adminService";


function AdminReviewDetailsPage() {

    const {
        transactionId
    } = useParams();

    const navigate =
        useNavigate();


    const [transaction, setTransaction] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [note, setNote] =
        useState("");

    const [decisionLoading, setDecisionLoading] =
        useState(false);

    const [decisionError, setDecisionError] =
        useState("");

    const [copied, setCopied] =
        useState("");


    useEffect(() => {

        if (!transactionId) {

            setError(
                "Transaction ID is missing."
            );

            setLoading(false);

            return;

        }

        loadTransaction();

    }, [transactionId]);


    async function loadTransaction() {

        try {

            setLoading(true);
            setError("");

            const response =
                await adminService.getReview(
                    transactionId
                );

            /*
             * successResponse normally returns:
             *
             * {
             *     success: true,
             *     data: {...},
             *     message: "..."
             * }
             */

            const review =
                response?.data ||
                response;


            if (!review) {

                throw new Error(
                    "Transaction review was not found."
                );

            }


            setTransaction(
                review
            );

        }
        catch (error) {

            console.error(
                "Review details error:",
                error
            );

            setError(
                error?.response?.data?.message ||
                error?.message ||
                "Unable to load transaction review."
            );

        }
        finally {

            setLoading(false);

        }

    }


    async function handleApprove() {

        if (!transactionId) {
            return;
        }


        const confirmed =
            window.confirm(
                "Approve this transaction and allow blockchain execution?"
            );


        if (!confirmed) {
            return;
        }


        try {

            setDecisionLoading(true);
            setDecisionError("");


            await adminService.approveReview(

                transactionId,

                note.trim()

            );


            /*
             * Once approved, it should disappear
             * from the pending queue.
             */

            navigate(
                "/admin/reviews",
                {
                    replace: true
                }
            );

        }
        catch (error) {

            console.error(
                "Approve review error:",
                error
            );

            setDecisionError(
                error?.response?.data?.message ||
                "Unable to approve transaction."
            );

        }
        finally {

            setDecisionLoading(false);

        }

    }


    async function handleReject() {

        if (!transactionId) {
            return;
        }


        if (!note.trim()) {

            setDecisionError(
                "Please enter an administrator note explaining why the transaction is being rejected."
            );

            return;

        }


        const confirmed =
            window.confirm(
                "Reject this transaction? The payment will not be executed."
            );


        if (!confirmed) {
            return;
        }


        try {

            setDecisionLoading(true);
            setDecisionError("");


            await adminService.rejectReview(

                transactionId,

                note.trim()

            );


            navigate(
                "/admin/reviews",
                {
                    replace: true
                }
            );

        }
        catch (error) {

            console.error(
                "Reject review error:",
                error
            );

            setDecisionError(
                error?.response?.data?.message ||
                "Unable to reject transaction."
            );

        }
        finally {

            setDecisionLoading(false);

        }

    }


    async function copyValue(
        value,
        field
    ) {

        if (!value) {
            return;
        }


        try {

            await navigator.clipboard.writeText(
                value
            );

            setCopied(field);


            window.setTimeout(
                () => {

                    setCopied("");

                },
                1200
            );

        }
        catch (error) {

            console.error(
                "Copy failed:",
                error
            );

        }

    }


    const riskScore =
        Number(
            transaction?.riskScore || 0
        );


    const riskLevel =
        useMemo(() => {

            if (riskScore >= 750) {
                return "critical";
            }

            if (riskScore >= 500) {
                return "high";
            }

            if (riskScore >= 250) {
                return "medium";
            }

            return "low";

        }, [riskScore]);


    if (loading) {

        return (

            <div className="admin-page">

                <div className="admin-review-details-loading">

                    <Clock3
                        size={30}
                    />

                    <strong>
                        Loading investigation...
                    </strong>

                    <span>
                        Retrieving transaction and
                        AI Oracle information.
                    </span>

                </div>

            </div>

        );

    }


    if (error) {

        return (

            <div className="admin-page">

                <button
                    type="button"
                    className="admin-back-button"
                    onClick={() =>
                        navigate(
                            "/admin/reviews"
                        )
                    }
                >

                    <ArrowLeft
                        size={17}
                    />

                    Review Queue

                </button>


                <div className="admin-review-details-error">

                    <ShieldAlert
                        size={34}
                    />

                    <strong>
                        Unable to open investigation
                    </strong>

                    <span>
                        {error}
                    </span>

                </div>

            </div>

        );

    }


    if (!transaction) {
        return null;
    }


    const isPending =
        transaction?.adminReview?.status ===
            "PENDING" ||
        transaction?.processingStatus ===
            "UNDER_REVIEW";


    return (

        <div className="admin-page">

            {/* =============================================
                BACK
            ============================================= */}

            <button
                type="button"
                className="admin-back-button"
                onClick={() =>
                    navigate(
                        "/admin/reviews"
                    )
                }
            >

                <ArrowLeft
                    size={17}
                />

                Review Queue

            </button>


            {/* =============================================
                HEADER
            ============================================= */}

            <section className="admin-investigation-header">

                <div>

                    <span className="admin-section-kicker">
                        HUMAN SECURITY REVIEW
                    </span>

                    <h1>
                        Transaction Investigation
                    </h1>

                    <p>
                        Review the AI Oracle assessment,
                        cryptographic verification and
                        transaction information before
                        making a final decision.
                    </p>

                </div>


                <span className="admin-investigation-pending">

                    <Clock3
                        size={15}
                    />

                    {
                        transaction?.adminReview?.status ||
                        "PENDING"
                    }

                </span>

            </section>


            {/* =============================================
                IMPORTANT WARNING
            ============================================= */}

            <section className="admin-review-warning">

                <ShieldAlert
                    size={21}
                />

                <div>

                    <strong>
                        Transaction execution suspended
                    </strong>

                    <p>
                        The AI Oracle escalated this
                        transaction for human review.
                        Funds should remain unexecuted
                        until an administrator makes the
                        final decision.
                    </p>

                </div>

            </section>


            {/* =============================================
                TRANSACTION SUMMARY
            ============================================= */}

            <section className="admin-investigation-card">

                <div className="admin-investigation-card-heading">

                    <div>

                        <span>
                            TRANSACTION
                        </span>

                        <h2>
                            Payment Information
                        </h2>

                    </div>


                    <ExternalLink
                        size={18}
                    />

                </div>


                <div className="admin-investigation-amount">

                    <span>
                        Transfer amount
                    </span>

                    <strong>
                        {transaction.amount} ETH
                    </strong>

                </div>


                <div className="admin-detail-grid">

                    <DetailItem
                        label="Transaction ID"
                        value={
                            transaction.transactionId
                        }
                        mono
                        copy
                        copied={
                            copied ===
                            "transactionId"
                        }
                        onCopy={() =>
                            copyValue(
                                transaction.transactionId,
                                "transactionId"
                            )
                        }
                    />


                    <DetailItem
                        label="Created"
                        value={
                            transaction.createdAt
                                ? new Date(
                                    transaction.createdAt
                                ).toLocaleString()
                                : "—"
                        }
                    />


                    <DetailItem
                        label="Sender"
                        value={
                            transaction.sender
                        }
                        mono
                        copy
                        copied={
                            copied === "sender"
                        }
                        onCopy={() =>
                            copyValue(
                                transaction.sender,
                                "sender"
                            )
                        }
                    />


                    <DetailItem
                        label="Receiver"
                        value={
                            transaction.receiver
                        }
                        mono
                        copy
                        copied={
                            copied === "receiver"
                        }
                        onCopy={() =>
                            copyValue(
                                transaction.receiver,
                                "receiver"
                            )
                        }
                    />

                </div>

            </section>


            {/* =============================================
                AI ORACLE
            ============================================= */}

            <section className="admin-investigation-card">

                <div className="admin-investigation-card-heading">

                    <div>

                        <span>
                            MACHINE LEARNING
                        </span>

                        <h2>
                            AI Oracle Assessment
                        </h2>

                    </div>


                    <BrainCircuit
                        size={19}
                    />

                </div>


                <div className="admin-oracle-summary">

                    <div
                        className={
                            `admin-risk-score ${riskLevel}`
                        }
                    >

                        <span>
                            Risk Score
                        </span>

                        <strong>
                            {riskScore}
                        </strong>

                        <small>
                            / 1000
                        </small>

                    </div>


                    <div className="admin-oracle-metrics">

                        <Metric
                            label="Decision"
                            value={
                                transaction.oracleDecision ||
                                "REVIEW"
                            }
                        />

                        <Metric
                            label="Prediction"
                            value={
                                transaction.prediction ||
                                "—"
                            }
                        />

                        <Metric
                            label="Severity"
                            value={
                                transaction.severity ||
                                "—"
                            }
                        />

                        <Metric
                            label="Confidence"
                            value={
                                `${
                                    Number(
                                        transaction.confidence ||
                                        0
                                    ).toFixed(2)
                                }%`
                            }
                        />

                    </div>

                </div>


                <div className="admin-risk-factors">

                    <span className="admin-detail-label">
                        AI RISK INDICATORS
                    </span>


                    {
                        transaction
                            .topRiskFactors
                            ?.length > 0
                            ? (

                                <div className="admin-risk-factor-list">

                                    {
                                        transaction
                                            .topRiskFactors
                                            .map(
                                                (
                                                    factor,
                                                    index
                                                ) => (

                                                    <div
                                                        className="admin-risk-factor"
                                                        key={
                                                            `${factor}-${index}`
                                                        }
                                                    >

                                                        <AlertTriangle
                                                            size={15}
                                                        />

                                                        <span>
                                                            {factor}
                                                        </span>

                                                    </div>

                                                )
                                            )
                                    }

                                </div>

                            )
                            : (

                                <p className="admin-no-risk-factors">
                                    No detailed risk
                                    indicators were supplied
                                    by the Oracle.
                                </p>

                            )
                    }

                </div>

            </section>


            {/* =============================================
                SECURITY
            ============================================= */}

            <section className="admin-investigation-card">

                <div className="admin-investigation-card-heading">

                    <div>

                        <span>
                            SECURITY PIPELINE
                        </span>

                        <h2>
                            Verification Status
                        </h2>

                    </div>


                    <ShieldCheck
                        size={19}
                    />

                </div>


                <div className="admin-security-review-grid">

                    <SecurityItem
                        icon={LockKeyhole}
                        label="Post-Quantum Signature"
                        value={
                            transaction.pqStatus ||
                            "PENDING"
                        }
                        success={
                            transaction.pqStatus ===
                            "VALID"
                        }
                    />


                    <SecurityItem
                        icon={BrainCircuit}
                        label="AI Oracle"
                        value={
                            transaction.oracleDecision ||
                            "REVIEW"
                        }
                        warning
                    />


                    <SecurityItem
                        icon={Clock3}
                        label="Processing"
                        value={
                            transaction.processingStatus ||
                            "UNDER_REVIEW"
                        }
                        warning
                    />


                    <SecurityItem
                        icon={UserCheck}
                        label="Human Review"
                        value={
                            transaction
                                ?.adminReview
                                ?.status ||
                            "PENDING"
                        }
                        warning
                    />

                </div>

            </section>


            {/* =============================================
                ADMIN DECISION
            ============================================= */}

            <section className="admin-decision-panel">

                <div className="admin-investigation-card-heading">

                    <div>

                        <span>
                            ADMINISTRATOR ACTION
                        </span>

                        <h2>
                            Final Decision
                        </h2>

                    </div>


                    <UserCheck
                        size={19}
                    />

                </div>


                {
                    isPending ? (

                        <>

                            <div className="admin-note-field">

                                <label htmlFor="admin-note">
                                    Investigation Note
                                </label>

                                <textarea
                                    id="admin-note"
                                    value={note}
                                    onChange={
                                        event => {

                                            setNote(
                                                event.target.value
                                            );

                                            if (
                                                decisionError
                                            ) {

                                                setDecisionError(
                                                    ""
                                                );

                                            }

                                        }
                                    }
                                    placeholder="Record the reason for your decision, observations about the wallets, or other investigation findings..."
                                    maxLength={1000}
                                    rows={5}
                                />

                                <span>
                                    {note.length}/1000
                                </span>

                            </div>


                            {
                                decisionError && (

                                    <div className="admin-decision-error">

                                        <AlertTriangle
                                            size={16}
                                        />

                                        {decisionError}

                                    </div>

                                )
                            }


                            <div className="admin-decision-actions">

                                <button
                                    type="button"
                                    className="admin-reject-button"
                                    onClick={
                                        handleReject
                                    }
                                    disabled={
                                        decisionLoading
                                    }
                                >

                                    <XCircle
                                        size={18}
                                    />

                                    {
                                        decisionLoading
                                            ? "Processing..."
                                            : "Reject Transaction"
                                    }

                                </button>


                                <button
                                    type="button"
                                    className="admin-approve-button"
                                    onClick={
                                        handleApprove
                                    }
                                    disabled={
                                        decisionLoading
                                    }
                                >

                                    <CheckCircle2
                                        size={18}
                                    />

                                    {
                                        decisionLoading
                                            ? "Processing..."
                                            : "Approve Transaction"
                                    }

                                </button>

                            </div>

                        </>

                    ) : (

                        <div className="admin-review-completed">

                            <CheckCircle2
                                size={25}
                            />

                            <div>

                                <strong>
                                    Review completed
                                </strong>

                                <span>
                                    Administrator decision:
                                    {" "}
                                    {
                                        transaction
                                            ?.adminReview
                                            ?.status ||
                                        transaction
                                            .processingStatus
                                    }
                                </span>

                            </div>

                        </div>

                    )
                }

            </section>

        </div>

    );

}


/* =========================================================
   DETAIL ITEM
========================================================= */

function DetailItem({
    label,
    value,
    mono = false,
    copy = false,
    copied = false,
    onCopy
}) {

    return (

        <div className="admin-detail-item">

            <span className="admin-detail-label">
                {label}
            </span>


            <div className="admin-detail-value-row">

                <strong
                    className={
                        mono
                            ? "admin-mono-value"
                            : ""
                    }
                >
                    {value || "—"}
                </strong>


                {
                    copy && value && (

                        <button
                            type="button"
                            className="admin-copy-button"
                            onClick={onCopy}
                        >

                            {
                                copied
                                    ? (
                                        <CheckCircle2
                                            size={14}
                                        />
                                    )
                                    : (
                                        <Copy
                                            size={14}
                                        />
                                    )
                            }

                        </button>

                    )
                }

            </div>

        </div>

    );

}


/* =========================================================
   METRIC
========================================================= */

function Metric({
    label,
    value
}) {

    return (

        <div className="admin-oracle-metric">

            <span>
                {label}
            </span>

            <strong>
                {value}
            </strong>

        </div>

    );

}


/* =========================================================
   SECURITY ITEM
========================================================= */

function SecurityItem({
    icon: Icon,
    label,
    value,
    success = false,
    warning = false
}) {

    return (

        <div className="admin-security-review-item">

            <div
                className={
                    `admin-security-review-icon ${
                        success
                            ? "success"
                            : warning
                                ? "warning"
                                : ""
                    }`
                }
            >

                <Icon
                    size={18}
                />

            </div>


            <div>

                <span>
                    {label}
                </span>

                <strong>
                    {value}
                </strong>

            </div>

        </div>

    );

}


export default AdminReviewDetailsPage;
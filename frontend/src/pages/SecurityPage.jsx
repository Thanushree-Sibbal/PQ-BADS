import {
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";

import {
    Activity,
    AlertTriangle,
    BrainCircuit,
    CheckCircle2,
    Fingerprint,
    LoaderCircle,
    LockKeyhole,
    RefreshCw,
    ShieldCheck,
    ShieldX,
    TriangleAlert
} from "lucide-react";

import transactionService
    from "../services/transactionService";


function unwrap(response) {
    return response?.data ?? response;
}


function getRiskLevel(score = 0) {

    if (score >= 850) {
        return "CRITICAL";
    }

    if (score >= 600) {
        return "HIGH";
    }

    if (score >= 300) {
        return "MEDIUM";
    }

    return "LOW";
}


function getRiskClass(score = 0) {

    if (score >= 850) {
        return "critical";
    }

    if (score >= 600) {
        return "high";
    }

    if (score >= 300) {
        return "medium";
    }

    return "low";
}


function getDecisionClass(decision) {

    switch (decision) {

        case "APPROVED":
            return "approved";

        case "REJECTED":
            return "rejected";

        case "QUARANTINED":
        case "REVIEW":
            return "review";

        default:
            return "neutral";
    }
}


function shortenAddress(address) {

    if (!address) {
        return "—";
    }

    return `${address.slice(0, 8)}...${address.slice(-6)}`;
}


function formatDate(value) {

    if (!value) {
        return "—";
    }

    return new Date(value).toLocaleString();
}


function SecurityPage() {

    const [stats, setStats] =
        useState(null);

    const [transactions, setTransactions] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");


    const loadSecurityData =
        useCallback(async () => {

            try {

                setLoading(true);
                setError("");

                const [
                    statsResponse,
                    transactionResponse
                ] = await Promise.all([

                    transactionService
                        .getDashboardStats(),

                    transactionService
                        .getTransactions()

                ]);

                const statsData =
                    unwrap(statsResponse);

                const transactionData =
                    unwrap(transactionResponse);

                setStats(
                    statsData || {}
                );

                setTransactions(
                    Array.isArray(transactionData)
                        ? transactionData
                        : []
                );

            } catch (requestError) {

                setError(
                    requestError?.response?.data?.message ||
                    requestError?.message ||
                    "Unable to load security information."
                );

            } finally {

                setLoading(false);

            }

        }, []);


    useEffect(() => {

        loadSecurityData();

    }, [loadSecurityData]);


    const securityMetrics =
        useMemo(() => {

            const approved =
                transactions.filter(
                    tx =>
                        tx.oracleDecision ===
                        "APPROVED"
                ).length;

            const review =
                transactions.filter(
                    tx =>
                        tx.oracleDecision === "REVIEW"
                ).length;

            const quarantined =
                transactions.filter(
                    tx =>
                        tx.oracleDecision ===
                        "QUARANTINED"
                ).length;

            const rejected =
                transactions.filter(
                    tx =>
                        tx.oracleDecision ===
                        "REJECTED"
                ).length;

            const pqValid =
                transactions.filter(
                    tx =>
                        tx.pqStatus === "VALID"
                ).length;

            const pqInvalid =
                transactions.filter(
                    tx =>
                        tx.pqStatus === "INVALID"
                ).length;

            const flagged =
                transactions.filter(
                    tx =>
                        tx.oracleDecision !==
                        "APPROVED"
                );

            return {
                approved,
                review,
                quarantined,
                rejected,
                pqValid,
                pqInvalid,
                flagged
            };

        }, [transactions]);


    const walletRiskScore =
        Number(
            stats?.walletRiskScore || 0
        );


    const averageRiskScore =
        Number(
            stats?.averageRiskScore || 0
        );


    const riskLevel =
        getRiskLevel(walletRiskScore);


    const riskClass =
        getRiskClass(walletRiskScore);


    if (loading) {

        return (

            <div className="security-loading">

                <LoaderCircle
                    size={30}
                    className="spin"
                />

                <h3>
                    Analysing security status
                </h3>

                <p>
                    Loading AI Oracle and transaction
                    security information...
                </p>

            </div>

        );

    }


    return (

        <div className="security-page">

            {/* =========================================
                HEADER
            ========================================== */}

            <div className="security-page-header">

                <div>

                    <span>
                        SECURITY CENTER
                    </span>

                    <h1>
                        Security
                    </h1>

                    <p>
                        AI Oracle, post-quantum verification
                        and blockchain protection.
                    </p>

                </div>


                <button
                    type="button"
                    className="security-refresh"
                    onClick={loadSecurityData}
                >

                    <RefreshCw size={14} />

                    Refresh

                </button>

            </div>


            {
                error && (

                    <div className="security-error">

                        <TriangleAlert size={16} />

                        <span>
                            {error}
                        </span>

                    </div>

                )
            }


            {/* =========================================
                SECURITY HERO
            ========================================== */}

            <section className="security-hero">

                <div className="security-hero-main">

                    <div className="security-shield">

                        <ShieldCheck size={28} />

                    </div>


                    <div>

                        <span className="security-hero-label">
                            WALLET PROTECTION
                        </span>

                        <h2>
                            Security monitoring active
                        </h2>

                        <p>
                            Transactions are evaluated through
                            post-quantum verification and the
                            AI anomaly detection pipeline before
                            blockchain execution.
                        </p>

                    </div>

                </div>


                <div className="security-risk-summary">

                    <span>
                        ON-CHAIN WALLET RISK
                    </span>

                    <strong>
                        {walletRiskScore}
                    </strong>

                    <div
                        className={
                            `security-risk-level ${riskClass}`
                        }
                    >
                        {riskLevel}
                    </div>

                </div>

            </section>


            {/* =========================================
                METRICS
            ========================================== */}

            <div className="security-metric-grid">

                <div className="security-metric-card">

                    <div className="security-metric-icon">

                        <Activity size={18} />

                    </div>

                    <div>

                        <span>
                            Transactions Analysed
                        </span>

                        <strong>
                            {
                                stats?.totalTransactions ??
                                transactions.length
                            }
                        </strong>

                    </div>

                </div>


                <div className="security-metric-card">

                    <div className="security-metric-icon">

                        <BrainCircuit size={18} />

                    </div>

                    <div>

                        <span>
                            Average AI Risk
                        </span>

                        <strong>
                            {averageRiskScore}
                            <small>/1000</small>
                        </strong>

                    </div>

                </div>


                <div className="security-metric-card">

                    <div className="security-metric-icon">

                        <Fingerprint size={18} />

                    </div>

                    <div>

                        <span>
                            PQ Verified
                        </span>

                        <strong>
                            {securityMetrics.pqValid}
                        </strong>

                    </div>

                </div>


                <div className="security-metric-card">

                    <div className="security-metric-icon">

                        <AlertTriangle size={18} />

                    </div>

                    <div>

                        <span>
                            Flagged Activity
                        </span>

                        <strong>
                            {
                                securityMetrics.flagged.length
                            }
                        </strong>

                    </div>

                </div>

            </div>


            {/* =========================================
                PROTECTION PIPELINE
            ========================================== */}

            <section className="security-section">

                <div className="security-section-heading">

                    <div>

                        <h2>
                            Transaction protection
                        </h2>

                        <p>
                            Security stages applied before
                            an approved payment reaches the blockchain.
                        </p>

                    </div>

                </div>


                <div className="security-pipeline">

                    <div className="security-pipeline-step">

                        <div className="security-pipeline-number">
                            01
                        </div>

                        <div className="security-pipeline-icon">

                            <LockKeyhole size={20} />

                        </div>

                        <div>

                            <span>
                                Transaction Signing
                            </span>

                            <p>
                                Transaction payload is securely
                                prepared and signed.
                            </p>

                        </div>

                    </div>


                    <div className="security-pipeline-line" />


                    <div className="security-pipeline-step">

                        <div className="security-pipeline-number">
                            02
                        </div>

                        <div className="security-pipeline-icon">

                            <Fingerprint size={20} />

                        </div>

                        <div>

                            <span>
                                PQ Verification
                            </span>

                            <p>
                                Post-quantum signature is verified
                                before risk analysis.
                            </p>

                        </div>

                    </div>


                    <div className="security-pipeline-line" />


                    <div className="security-pipeline-step">

                        <div className="security-pipeline-number">
                            03
                        </div>

                        <div className="security-pipeline-icon">

                            <BrainCircuit size={20} />

                        </div>

                        <div>

                            <span>
                                AI Oracle
                            </span>

                            <p>
                                Behavioural features are evaluated
                                for anomalous activity.
                            </p>

                        </div>

                    </div>


                    <div className="security-pipeline-line" />


                    <div className="security-pipeline-step">

                        <div className="security-pipeline-number">
                            04
                        </div>

                        <div className="security-pipeline-icon">

                            <ShieldCheck size={20} />

                        </div>

                        <div>

                            <span>
                                Blockchain Decision
                            </span>

                            <p>
                                Approved transactions proceed to
                                blockchain execution.
                            </p>

                        </div>

                    </div>

                </div>

            </section>


            {/* =========================================
                ORACLE DECISION DISTRIBUTION
            ========================================== */}

            <section className="security-section">

                <div className="security-section-heading">

                    <div>

                        <h2>
                            AI Oracle decisions
                        </h2>

                        <p>
                            Decision distribution from your
                            recorded transaction history.
                        </p>

                    </div>

                </div>


                <div className="oracle-decision-grid">

                    <div className="oracle-decision-item approved">

                        <div>

                            <CheckCircle2 size={17} />

                            <span>
                                Approved
                            </span>

                        </div>

                        <strong>
                            {securityMetrics.approved}
                        </strong>

                    </div>


                    <div className="oracle-decision-item review">

                        <div>

                            <AlertTriangle size={17} />

                            <span>
                                Review
                            </span>

                        </div>

                        <strong>
                            {securityMetrics.review}
                        </strong>

                    </div>


                    <div className="oracle-decision-item review">

                        <div>

                            <ShieldCheck size={17} />

                            <span>
                                Quarantined
                            </span>

                        </div>

                        <strong>
                            {securityMetrics.quarantined}
                        </strong>

                    </div>


                    <div className="oracle-decision-item rejected">

                        <div>

                            <ShieldX size={17} />

                            <span>
                                Rejected
                            </span>

                        </div>

                        <strong>
                            {securityMetrics.rejected}
                        </strong>

                    </div>

                </div>

            </section>


            {/* =========================================
                FLAGGED ACTIVITY
            ========================================== */}

            <section className="security-section">

                <div className="security-section-heading">

                    <div>

                        <h2>
                            Flagged activity
                        </h2>

                        <p>
                            Transactions requiring additional
                            security attention.
                        </p>

                    </div>


                    <span className="security-count-badge">

                        {
                            securityMetrics.flagged.length
                        }

                    </span>

                </div>


                {
                    securityMetrics.flagged.length === 0
                        ? (

                            <div className="security-empty-state">

                                <CheckCircle2 size={25} />

                                <h3>
                                    No flagged activity
                                </h3>

                                <p>
                                    No suspicious transactions
                                    are present in your recorded history.
                                </p>

                            </div>

                        )
                        : (

                            <div className="security-activity-list">

                                {
                                    securityMetrics.flagged
                                        .slice(0, 6)
                                        .map(
                                            transaction => (

                                                <div
                                                    className="security-activity-row"
                                                    key={
                                                        transaction.transactionId
                                                    }
                                                >

                                                    <div
                                                        className={
                                                            `security-activity-status ${
                                                                getDecisionClass(
                                                                    transaction.oracleDecision
                                                                )
                                                            }`
                                                        }
                                                    >

                                                        {
                                                            transaction.oracleDecision ===
                                                                "REJECTED"
                                                                ? (
                                                                    <ShieldX
                                                                        size={16}
                                                                    />
                                                                )
                                                                : (
                                                                    <AlertTriangle
                                                                        size={16}
                                                                    />
                                                                )
                                                        }

                                                    </div>


                                                    <div className="security-activity-main">

                                                        <div>

                                                            <strong>
                                                                {
                                                                    transaction.oracleDecision
                                                                }
                                                            </strong>

                                                            <span>
                                                                {
                                                                    formatDate(
                                                                        transaction.createdAt
                                                                    )
                                                                }
                                                            </span>

                                                        </div>


                                                        <p>

                                                            {
                                                                shortenAddress(
                                                                    transaction.sender
                                                                )
                                                            }

                                                            <span>
                                                                →
                                                            </span>

                                                            {
                                                                shortenAddress(
                                                                    transaction.receiver
                                                                )
                                                            }

                                                        </p>

                                                    </div>


                                                    <div className="security-activity-risk">

                                                        <span>
                                                            RISK
                                                        </span>

                                                        <strong>
                                                            {
                                                                transaction.riskScore ??
                                                                0
                                                            }
                                                        </strong>

                                                    </div>


                                                    <div className="security-activity-amount">

                                                        <strong>
                                                            {
                                                                transaction.amount
                                                            } ETH
                                                        </strong>

                                                        <span>
                                                            {
                                                                transaction.severity ||
                                                                getRiskLevel(
                                                                    transaction.riskScore
                                                                )
                                                            }
                                                        </span>

                                                    </div>

                                                </div>

                                            )
                                        )
                                }

                            </div>

                        )
                }

            </section>


            {/* =========================================
                PQ SECURITY
            ========================================== */}

            <section className="security-section">

                <div className="security-section-heading">

                    <div>

                        <h2>
                            Post-quantum verification
                        </h2>

                        <p>
                            Signature verification status for
                            recorded transactions.
                        </p>

                    </div>

                </div>


                <div className="pq-security-card">

                    <div className="pq-security-icon">

                        <Fingerprint size={25} />

                    </div>


                    <div className="pq-security-main">

                        <span>
                            Post-Quantum Cryptography
                        </span>

                        <h3>
                            Signature protection enabled
                        </h3>

                        <p>
                            Transactions must pass PQ signature
                            verification before AI Oracle
                            evaluation and blockchain execution.
                        </p>

                    </div>


                    <div className="pq-security-stats">

                        <div>

                            <span>
                                VALID
                            </span>

                            <strong>
                                {securityMetrics.pqValid}
                            </strong>

                        </div>


                        <div>

                            <span>
                                INVALID
                            </span>

                            <strong>
                                {securityMetrics.pqInvalid}
                            </strong>

                        </div>

                    </div>

                </div>

            </section>

        </div>

    );

}


export default SecurityPage;
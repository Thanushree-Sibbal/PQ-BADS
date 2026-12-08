import {
    useCallback,
    useEffect,
    useState
} from "react";

import {
    useNavigate
} from "react-router-dom";

import {
    ArrowUpRight,
    ArrowDownLeft,
    Send,
    WalletCards,
    ShieldCheck,
    Activity,
    ReceiptText,
    RefreshCw,
    AlertCircle
} from "lucide-react";

import {
    useAuth
} from "../context/AuthContext";

import transactionService
    from "../services/transactionService";

import walletService
    from "../services/walletService";

import StatusBadge
    from "../components/common/StatusBadge";

import RiskMeter
    from "../components/common/RiskMeter";

import TransactionActivity
    from "../components/dashboard/TransactionActivity";

import {
    getTransactionClassification
} from "../components/dashboard/transactionRisk";


function shortenAddress(address) {

    if (!address) {
        return "—";
    }

    if (address.length <= 16) {
        return address;
    }

    return `${address.slice(0, 8)}...${address.slice(-6)}`;

}


function formatDate(value) {

    if (!value) {
        return "—";
    }

    const date =
        new Date(value);

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return "—";
    }

    return date.toLocaleString(
        "en-IN",
        {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit"
        }
    );

}


function DashboardPage() {

    const navigate =
        useNavigate();

    const {
        user
    } = useAuth();


    const [wallet, setWallet] =
        useState(null);

    const [transactions, setTransactions] =
        useState([]);

    const [stats, setStats] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] =
        useState("");

    const [feedError, setFeedError] =
        useState("");


    const loadDashboard =
        useCallback(
            async (
                isRefresh = false
            ) => {

                try {

                    if (isRefresh) {
                        setRefreshing(true);
                    } else {
                        setLoading(true);
                    }

                    setError("");


                    const results =
                        await Promise.allSettled([

                            walletService.getWallets(),

                            transactionService.getDashboardStats(),

                            transactionService.getRecentTransactions(
                                12
                            )
                        ]);


                    const [
                        walletResult,
                        statsResult,
                        recentResult
                    ] = results;


                    if (
                        walletResult.status ===
                        "fulfilled"
                    ) {

                        const walletData =
                            walletResult.value;

                        const walletList =
                            Array.isArray(walletData)
                                ? walletData
                                : (
                                    Array.isArray(
                                        walletData?.data
                                    )
                                        ? walletData.data
                                        : []
                                );

                        setWallet(
                            walletList[0] || null
                        );

                    }


                    if (
                        statsResult.status ===
                        "fulfilled"
                    ) {

                        setStats(
                            statsResult.value?.data ??
                            statsResult.value ??
                            null
                        );

                    }


                    if (
                        recentResult.status ===
                        "fulfilled"
                    ) {

                        const recentData =
                            recentResult.value?.data ??
                            recentResult.value;

                        setTransactions(
                            Array.isArray(recentData)
                                ? recentData
                                : []
                        );

                        setFeedError("");

                    }

                    const allFailed =
                        results.every(
                            (result) =>
                                result.status ===
                                "rejected"
                        );

                    if (allFailed) {

                        throw new Error(
                            "Unable to load dashboard data."
                        );

                    }

                } catch (requestError) {

                    setError(
                        requestError?.response?.data?.message ||
                        requestError?.message ||
                        "Unable to load dashboard."
                    );

                } finally {

                    setLoading(false);
                    setRefreshing(false);

                }

            },
            []
        );


    useEffect(() => {

        loadDashboard();

    }, [loadDashboard]);

    useEffect(() => {

        let isMounted = true;
        let requestPending = false;

        const refreshLiveFeed =
            async () => {

                if (
                    !isMounted ||
                    requestPending ||
                    document.visibilityState !== "visible"
                ) {
                    return;
                }

                requestPending = true;

                try {

                    const recentResponse =
                        await transactionService.getRecentTransactions(12);

                    if (
                        isMounted
                    ) {
                        const recentData =
                            recentResponse?.data ??
                            recentResponse;

                        if (Array.isArray(recentData)) {
                            setTransactions(recentData);
                        }
                    }

                    if (isMounted) {
                        setFeedError("");
                    }

                } catch (requestError) {

                    if (isMounted) {
                        setFeedError(
                            requestError?.response?.data?.message ||
                            "Live transaction feed is temporarily unavailable."
                        );
                    }

                } finally {

                    requestPending = false;

                }

            };

        const refreshWhenVisible =
            () => {
                if (document.visibilityState === "visible") {
                    refreshLiveFeed();
                }
            };

        document.addEventListener(
            "visibilitychange",
            refreshWhenVisible
        );

        const timer =
            window.setInterval(
                refreshLiveFeed,
                8000
            );

        return () => {
            isMounted = false;
            document.removeEventListener(
                "visibilitychange",
                refreshWhenVisible
            );
            window.clearInterval(timer);
        };

    }, []);


    const walletAddress =
        wallet?.walletAddress ||
        user?.walletAddress ||
        null;


    const totalTransactions =
        Number(
            stats?.totalTransactions ??
            stats?.total ??
            transactions.length ??
            0
        );


    const approvedTransactions =
        Number(
            stats?.approvedTransactions ??
            stats?.approved ??
            0
        );


    const blockedTransactions =
        Number(
            stats?.blockedTransactions ??
            stats?.blocked ??
            (
                Number(
                    stats?.rejected ?? 0
                ) +
                Number(
                    stats?.quarantined ?? 0
                )
            )
        );


    const averageRiskScore =
        Number(
            stats?.averageRiskScore ??
            stats?.avgRiskScore ??
            stats?.riskScore ??
            0
        );


    if (loading) {

        return (

            <div className="dashboard-loading">

                <div className="dashboard-loader" />

                <h3>
                    Loading secure dashboard
                </h3>

                <p>
                    Fetching wallet and transaction
                    information...
                </p>

            </div>

        );

    }


    return (

        <div className="dashboard-page">

            {
                error && (

                    <div className="dashboard-error">

                        <AlertCircle
                            size={18}
                        />

                        <span>
                            {error}
                        </span>

                        <button
                            type="button"
                            onClick={() =>
                                loadDashboard(true)
                            }
                        >
                            Retry
                        </button>

                    </div>

                )
            }


            <section className="dashboard-welcome">

                <div>

                    <span className="dashboard-eyebrow">
                        SECURE PAYMENT NETWORK
                    </span>

                    <h1>
                        Welcome back
                        {
                            user?.fullName
                                ? `, ${user.fullName.split(" ")[0]}`
                                : ""
                        }
                    </h1>

                    <p>
                        Send blockchain payments protected
                        by post-quantum cryptography and
                        real-time AI anomaly detection.
                    </p>

                </div>


                <button
                    type="button"
                    className="dashboard-refresh"
                    onClick={() =>
                        loadDashboard(true)
                    }
                    disabled={refreshing}
                >

                    <RefreshCw
                        size={16}
                        className={
                            refreshing
                                ? "spin"
                                : ""
                        }
                    />

                    {
                        refreshing
                            ? "Refreshing"
                            : "Refresh"
                    }

                </button>

            </section>


            <section className="dashboard-wallet-card">

                <div className="wallet-card-main">

                    <div className="wallet-card-icon">

                        <WalletCards
                            size={24}
                        />

                    </div>


                    <div>

                        <span className="wallet-card-label">
                            Your Secure Wallet
                        </span>

                        <h2>
                            {
                                wallet?.nickname ||
                                "Primary Wallet"
                            }
                        </h2>

                        <code>
                            {
                                walletAddress
                                    ? shortenAddress(
                                        walletAddress
                                    )
                                    : "No wallet registered"
                            }
                        </code>

                    </div>

                </div>


                <div className="wallet-card-status">

                    <div>

                        <span>
                            Network
                        </span>

                        <strong>
                            {
                                wallet?.network ||
                                "Ganache"
                            }
                        </strong>

                    </div>


                    <div>

                        <span>
                            PQ Security
                        </span>

                        <strong className="secure-value">

                            <ShieldCheck
                                size={14}
                            />

                            {
                                wallet?.pqVerified === false
                                    ? "Pending"
                                    : "Protected"
                            }

                        </strong>

                    </div>

                </div>


                <button
                    type="button"
                    className="wallet-card-send"
                    onClick={() =>
                        navigate("/send")
                    }
                    disabled={!walletAddress}
                >

                    <Send size={17} />

                    Send Money

                </button>

            </section>


            <section className="dashboard-stat-grid">

                <div className="dashboard-stat-card">

                    <div className="stat-card-top">

                        <div className="stat-icon">

                            <ReceiptText
                                size={19}
                            />

                        </div>

                        <span>
                            Total Transactions
                        </span>

                    </div>

                    <strong>
                        {totalTransactions}
                    </strong>

                    <p>
                        Processed transactions
                    </p>

                </div>


                <div className="dashboard-stat-card">

                    <div className="stat-card-top">

                        <div className="stat-icon stat-icon-success">

                            <ShieldCheck
                                size={19}
                            />

                        </div>

                        <span>
                            Approved
                        </span>

                    </div>

                    <strong>
                        {approvedTransactions}
                    </strong>

                    <p>
                        Security checks passed
                    </p>

                </div>


                <div className="dashboard-stat-card">

                    <div className="stat-card-top">

                        <div className="stat-icon stat-icon-danger">

                            <Activity
                                size={19}
                            />

                        </div>

                        <span>
                            Blocked
                        </span>

                    </div>

                    <strong>
                        {blockedTransactions}
                    </strong>

                    <p>
                        Suspicious activity stopped
                    </p>

                </div>


                <div className="dashboard-stat-card dashboard-risk-card">

                    <div className="stat-card-top">

                        <div className="stat-icon stat-icon-risk">

                            <Activity
                                size={19}
                            />

                        </div>

                        <span>
                            Average Risk
                        </span>

                    </div>

                    <RiskMeter
                        score={averageRiskScore}
                        compact
                    />

                </div>

            </section>


            <section className="dashboard-grid">

                <div className="dashboard-panel recent-panel">

                    <div className="dashboard-panel-header">

                        <div>

                            <h3>
                                Live transaction feed
                            </h3>

                            <p>
                                Manual submissions · auto-refreshes every 8 seconds
                            </p>

                        </div>


                        <div className="dashboard-feed-header-actions">
                            <span
                                className={
                                    `dashboard-feed-state ${
                                        feedError
                                            ? "paused"
                                            : "connected"
                                    }`
                                }
                                title={
                                    feedError ||
                                    "Polling recent wallet activity"
                                }
                            >
                                <span />
                                {feedError ? "RECONNECTING" : "LIVE"}
                            </span>

                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        "/transactions"
                                    )
                                }
                            >
                                View all

                                <ArrowUpRight
                                    size={14}
                                />

                            </button>
                        </div>

                    </div>


                    {
                        transactions.length === 0
                            ? (

                                <div className="dashboard-empty">

                                    <ReceiptText
                                        size={28}
                                    />

                                    <strong>
                                        No transactions yet
                                    </strong>

                                    <p>
                                        Your secure payment
                                        activity will appear here.
                                    </p>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            navigate(
                                                "/send"
                                            )
                                        }
                                    >
                                        Make your first payment
                                    </button>

                                </div>

                            )
                            : (

                                <div className="recent-transactions">

                                    {
                                        transactions.map(
                                            (
                                                transaction,
                                                index
                                            ) => {

                                                const outgoing =
                                                    walletAddress &&
                                                    transaction.sender
                                                        ?.toLowerCase() ===
                                                    walletAddress
                                                        ?.toLowerCase();


                                                return (

                                                    <button
                                                        type="button"
                                                        className="recent-transaction-row"
                                                        key={
                                                            transaction.transactionId ||
                                                            transaction._id ||
                                                            index
                                                        }
                                                        onClick={() =>
                                                            navigate(
                                                                `/transactions/${
                                                                    transaction.transactionId ||
                                                                    transaction._id
                                                                }`
                                                            )
                                                        }
                                                    >

                                                        <div
                                                            className={
                                                                `recent-transaction-icon ${
                                                                    outgoing
                                                                        ? "outgoing"
                                                                        : "incoming"
                                                                }`
                                                            }
                                                        >

                                                            {
                                                                outgoing
                                                                    ? (
                                                                        <ArrowUpRight
                                                                            size={18}
                                                                        />
                                                                    )
                                                                    : (
                                                                        <ArrowDownLeft
                                                                            size={18}
                                                                        />
                                                                    )
                                                            }

                                                        </div>


                                                        <div className="recent-transaction-info">

                                                            <strong>
                                                                {
                                                                    outgoing
                                                                        ? "Sent"
                                                                        : "Received"
                                                                }
                                                            </strong>

                                                            <span>
                                                                {
                                                                    outgoing
                                                                        ? `To ${shortenAddress(
                                                                            transaction.receiver
                                                                        )}`
                                                                        : `From ${shortenAddress(
                                                                            transaction.sender
                                                                        )}`
                                                                }
                                                            </span>

                                                        </div>


                                                        <div className="recent-transaction-date">

                                                            {
                                                                formatDate(
                                                                    transaction.createdAt
                                                                )
                                                            }

                                                        </div>


                                                        <div className="recent-transaction-amount">

                                                            <strong>
                                                                {
                                                                    outgoing
                                                                        ? "-"
                                                                        : "+"
                                                                }
                                                                {
                                                                    Number(
                                                                        transaction.amount ||
                                                                        0
                                                                    )
                                                                } ETH
                                                            </strong>

                                                            <div className="recent-transaction-badges">
                                                                <span
                                                                    className={
                                                                        `transaction-classification ${
                                                                            getTransactionClassification(
                                                                                transaction
                                                                            ).toLowerCase()
                                                                        }`
                                                                    }
                                                                >
                                                                    {
                                                                        getTransactionClassification(
                                                                            transaction
                                                                        )
                                                                    }
                                                                </span>

                                                                <StatusBadge
                                                                    status={
                                                                        transaction.oracleDecision ||
                                                                        transaction.decision ||
                                                                        "PENDING"
                                                                    }
                                                                    size="small"
                                                                />
                                                            </div>

                                                        </div>

                                                    </button>

                                                );

                                            }
                                        )
                                    }

                                </div>

                            )
                    }

                </div>


                <div className="dashboard-side-column">

                    <TransactionActivity
                        transactions={transactions}
                        walletAddress={walletAddress}
                    />

                    <div className="dashboard-panel quick-actions-panel">

                        <div className="dashboard-panel-header">

                            <div>

                                <h3>
                                    Quick Actions
                                </h3>

                                <p>
                                    Common operations
                                </p>

                            </div>

                        </div>


                        <button
                            type="button"
                            className="quick-action"
                            onClick={() =>
                                navigate("/send")
                            }
                        >

                            <div>
                                <Send size={19} />
                            </div>

                            <span>

                                <strong>
                                    Send Money
                                </strong>

                                <small>
                                    Secure blockchain transfer
                                </small>

                            </span>

                            <ArrowUpRight
                                size={16}
                            />

                        </button>


                        <button
                            type="button"
                            className="quick-action"
                            onClick={() =>
                                navigate(
                                    "/transactions"
                                )
                            }
                        >

                            <div>
                                <ReceiptText
                                    size={19}
                                />
                            </div>

                            <span>

                                <strong>
                                    Transaction History
                                </strong>

                                <small>
                                    View security decisions
                                </small>

                            </span>

                            <ArrowUpRight
                                size={16}
                            />

                        </button>


                        <button
                            type="button"
                            className="quick-action"
                            onClick={() =>
                                navigate("/wallet")
                            }
                        >

                            <div>
                                <WalletCards
                                    size={19}
                                />
                            </div>

                            <span>

                                <strong>
                                    My Wallet
                                </strong>

                                <small>
                                    Wallet security details
                                </small>

                            </span>

                            <ArrowUpRight
                                size={16}
                            />

                        </button>

                    </div>


                    <div className="dashboard-security-card">

                        <div className="dashboard-security-icon">

                            <ShieldCheck
                                size={25}
                            />

                        </div>

                        <h3>
                            Multi-Layer Protection
                        </h3>

                        <p>
                            Every payment is verified using
                            post-quantum signatures, analyzed
                            by the AI Oracle, and validated
                            before blockchain execution.
                        </p>

                    </div>

                </div>

            </section>

        </div>

    );

}


export default DashboardPage;
import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import {
    Activity,
    ArrowRight,
    RefreshCw
} from "lucide-react";

import adminService
    from "../../services/adminService";

import TransactionActivity
    from "../dashboard/TransactionActivity";

import {
    getTransactionClassification
} from "../dashboard/transactionRisk";


function shortenAddress(address) {

    if (!address) {
        return "Unknown wallet";
    }

    return `${address.slice(0, 8)}...${address.slice(-6)}`;

}


function formatDate(value) {

    if (!value) {
        return "—";
    }

    const date =
        new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString();

}


function AdminLiveActivity() {

    const [transactions, setTransactions] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] =
        useState("");

    const [lastUpdated, setLastUpdated] =
        useState(null);

    const requestPending =
        useRef(false);

    const isMounted =
        useRef(false);


    const loadTransactions =
        useCallback(
            async (manual = false) => {

                if (requestPending.current) {
                    return;
                }

                requestPending.current = true;

                if (manual) {
                    setRefreshing(true);
                }

                try {

                    const response =
                        await adminService.getRecentNetworkTransactions(30);

                    const data =
                        response?.data ?? response;

                    if (!Array.isArray(data)) {
                        throw new Error(
                            "The administrator transaction feed returned an invalid response."
                        );
                    }

                    if (isMounted.current) {
                        setTransactions(data);
                        setLastUpdated(new Date());
                        setError("");
                    }

                } catch (requestError) {

                    if (isMounted.current) {
                        setError(
                            requestError?.response?.data?.message ||
                            requestError?.message ||
                            "Unable to load all-wallet transaction activity."
                        );
                    }

                } finally {

                    requestPending.current = false;
                    if (isMounted.current) {
                        setLoading(false);
                        if (manual) {
                            setRefreshing(false);
                        }
                    }

                }

            },
            []
        );


    useEffect(() => {

        isMounted.current = true;

        const refreshWhenVisible =
            () => {
                if (document.visibilityState === "visible") {
                    loadTransactions();
                }
            };

        loadTransactions();
        document.addEventListener(
            "visibilitychange",
            refreshWhenVisible
        );

        const timer =
            window.setInterval(
                () => {
                    if (isMounted.current) {
                        loadTransactions();
                    }
                },
                8000
            );

        return () => {
            isMounted.current = false;
            document.removeEventListener(
                "visibilitychange",
                refreshWhenVisible
            );
            window.clearInterval(timer);
        };

    }, [
        loadTransactions
    ]);


    return (

        <section className="admin-live-activity">

            <div className="admin-section-heading">

                <div>
                    <span className="admin-section-kicker">
                        NETWORK-WIDE MONITORING
                    </span>

                    <h2>
                        Live transactions across all wallets
                    </h2>

                </div>

                <div className="admin-live-activity-actions">
                    <span className="admin-live-feed-status">
                        <i />
                        {error ? "FEED ISSUE" : "LIVE"}
                    </span>

                    <button
                        type="button"
                        className="admin-secondary-button"
                        onClick={() => loadTransactions(true)}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={15}
                            className={refreshing ? "spin" : ""}
                        />
                        Refresh
                    </button>
                </div>

            </div>

            {
                error && (
                    <div className="admin-live-feed-error">
                        {error}
                    </div>
                )
            }

            {
                lastUpdated && (
                    <p className="admin-live-feed-updated">
                        Last updated {lastUpdated.toLocaleTimeString()}
                    </p>
                )
            }

            <div className="admin-live-activity-grid">

                <div className="admin-live-transaction-list">

                    {
                        loading
                            ? (
                                <div className="admin-empty-state">
                                    Loading network transactions...
                                </div>
                            )
                            : transactions.length === 0
                                ? (
                                    <div className="admin-empty-state">
                                        <Activity size={24} />
                                        <strong>No wallet transactions yet</strong>
                                    </div>
                                )
                                : transactions.map((transaction, index) => {

                                    const classification =
                                        getTransactionClassification(transaction);

                                    return (
                                        <article
                                            className="admin-live-transaction"
                                            key={
                                                transaction.transactionId ||
                                                transaction._id ||
                                                index
                                            }
                                        >
                                            <div className="admin-live-transaction-summary">
                                                <div className="admin-live-transaction-route">
                                                    <strong>{transaction.senderName}</strong>
                                                    <span>{shortenAddress(transaction.sender)}</span>
                                                    <ArrowRight size={14} />
                                                    <strong>{transaction.receiverName}</strong>
                                                    <span>{shortenAddress(transaction.receiver)}</span>
                                                </div>

                                                <time>
                                                    {formatDate(
                                                        transaction.source === "QUANTUMSHIELD_HISTORICAL_REPLAY"
                                                            ? transaction.timestamp
                                                            : transaction.createdAt
                                                    )}
                                                </time>
                                            </div>

                                            <div className="admin-live-transaction-meta">
                                                <strong>{transaction.amount} ETH</strong>
                                                {
                                                    transaction.source === "QUANTUMSHIELD_HISTORICAL_REPLAY"
                                                        ? (
                                                            <span className="admin-live-demo-tag">
                                                                QUANTUMSHIELD · HISTORICAL REPLAY
                                                            </span>
                                                        )
                                                        : (
                                                            <>
                                                                <span
                                                                    className={`admin-live-risk ${classification.toLowerCase()}`}
                                                                >
                                                                    {classification}
                                                                </span>
                                                                <span>
                                                                    {transaction.oracleDecision || transaction.processingStatus || "PENDING"}
                                                                </span>
                                                            </>
                                                        )
                                                }
                                                {
                                                    transaction.isDemo &&
                                                    transaction.source !== "QUANTUMSHIELD_HISTORICAL_REPLAY" && (
                                                        <span className="admin-live-demo-tag">
                                                            
                                                        </span>
                                                    )
                                                }
                                            </div>
                                        </article>
                                    );
                                })
                    }

                </div>

                <TransactionActivity
                    transactions={transactions}
                    streamAsReceived
                />

            </div>

        </section>

    );

}


export default AdminLiveActivity;

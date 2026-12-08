import {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    ArrowDownUp,
    Search,
    ShieldCheck,
    ChevronRight,
    RefreshCw,
    AlertCircle,
    Inbox,
    LoaderCircle
} from "lucide-react";

import {
    useNavigate
} from "react-router-dom";

import transactionService
    from "../services/transactionService";

import StatusBadge
    from "../components/common/StatusBadge";

import RiskMeter
    from "../components/common/RiskMeter";


function shortenAddress(address) {

    if (!address) {
        return "—";
    }

    return `${address.slice(0, 8)}...${address.slice(-6)}`;
}


function formatDate(date) {

    if (!date) {
        return "—";
    }

    const parsed =
        new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return "—";
    }

    return parsed.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


function normalizeTransactions(response) {

    const payload =
        response?.data ?? response;

    if (Array.isArray(payload)) {
        return payload;
    }

    if (Array.isArray(payload?.transactions)) {
        return payload.transactions;
    }

    return [];
}


function TransactionsPage() {

    const navigate =
        useNavigate();

    const [transactions, setTransactions] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [search, setSearch] =
        useState("");

    const [filter, setFilter] =
        useState("ALL");


    async function loadTransactions() {

        try {

            setLoading(true);
            setError("");

            const response =
                await transactionService
                    .getTransactions();

            setTransactions(
                normalizeTransactions(response)
            );

        } catch (requestError) {

            setError(
                requestError?.response?.data?.message ||
                requestError?.message ||
                "Unable to load transactions."
            );

        } finally {

            setLoading(false);

        }

    }


    useEffect(() => {

        loadTransactions();

    }, []);


    const filteredTransactions =
        useMemo(() => {

            const query =
                search.trim().toLowerCase();

            return transactions.filter(
                (transaction) => {

                    const decision =
                        (
                            transaction.oracleDecision ||
                            transaction.decision ||
                            ""
                        ).toUpperCase();

                    const matchesFilter =
                        filter === "ALL" ||
                        decision === filter;

                    if (!matchesFilter) {
                        return false;
                    }

                    if (!query) {
                        return true;
                    }

                    const searchable =
                        [
                            transaction.transactionId,
                            transaction.blockchainTxHash,
                            transaction.sender,
                            transaction.receiver,
                            decision,
                            transaction.prediction
                        ]
                            .filter(Boolean)
                            .join(" ")
                            .toLowerCase();

                    return searchable.includes(query);

                }
            );

        }, [
            transactions,
            search,
            filter
        ]);


    function openTransaction(transaction) {

        const identifier =
            transaction.transactionId ||
            transaction._id;

        if (!identifier) {
            return;
        }

        navigate(
            `/transactions/${identifier}`
        );

    }


    return (

        <div className="transactions-page">

            <div className="transactions-heading">

                <div>

                    <span>
                        ACTIVITY
                    </span>

                    <h1>
                        Transactions
                    </h1>

                    <p>
                        Review your transfers and their
                        AI Oracle security decisions.
                    </p>

                </div>


                <button
                    type="button"
                    className="transactions-refresh"
                    onClick={loadTransactions}
                    disabled={loading}
                >

                    <RefreshCw
                        size={15}
                        className={
                            loading
                                ? "spin"
                                : ""
                        }
                    />

                    Refresh

                </button>

            </div>


            <div className="transactions-summary">

                <div>

                    <div className="transaction-summary-icon">

                        <ArrowDownUp size={18} />

                    </div>

                    <div>

                        <span>
                            Total Transactions
                        </span>

                        <strong>
                            {transactions.length}
                        </strong>

                    </div>

                </div>


                <div>

                    <div className="transaction-summary-icon">

                        <ShieldCheck size={18} />

                    </div>

                    <div>

                        <span>
                            Approved
                        </span>

                        <strong>

                            {
                                transactions.filter(
                                    (transaction) =>
                                        transaction.oracleDecision ===
                                        "APPROVED"
                                ).length
                            }

                        </strong>

                    </div>

                </div>


                <div>

                    <div className="transaction-summary-icon">

                        <AlertCircle size={18} />

                    </div>

                    <div>

                        <span>
                            Flagged
                        </span>

                        <strong>

                            {
                                transactions.filter(
                                    (transaction) =>
                                        [
                                            "REVIEW",
                                            "QUARANTINED",
                                            "REJECTED"
                                        ].includes(
                                            transaction.oracleDecision
                                        )
                                ).length
                            }

                        </strong>

                    </div>

                </div>

            </div>


            <section className="transactions-card">

                <div className="transactions-toolbar">

                    <div className="transactions-search">

                        <Search size={15} />

                        <input
                            type="text"
                            placeholder="Search wallet, transaction ID or hash..."
                            value={search}
                            onChange={(event) =>
                                setSearch(
                                    event.target.value
                                )
                            }
                        />

                    </div>


                    <select
                        value={filter}
                        onChange={(event) =>
                            setFilter(
                                event.target.value
                            )
                        }
                    >

                        <option value="ALL">
                            All decisions
                        </option>

                        <option value="APPROVED">
                            Approved
                        </option>

                        <option value="REVIEW">
                            Review
                        </option>

                        <option value="QUARANTINED">
                            Quarantined
                        </option>

                        <option value="REJECTED">
                            Rejected
                        </option>

                    </select>

                </div>


                {
                    error && (

                        <div className="transactions-error">

                            <AlertCircle size={17} />

                            <span>
                                {error}
                            </span>

                        </div>

                    )
                }


                {
                    loading
                        ? (

                            <div className="transactions-empty">

                                <LoaderCircle
                                    size={28}
                                    className="spin"
                                />

                                <h3>
                                    Loading transactions
                                </h3>

                                <p>
                                    Retrieving your secure
                                    transaction history...
                                </p>

                            </div>

                        )
                        : filteredTransactions.length === 0
                            ? (

                                <div className="transactions-empty">

                                    <Inbox size={31} />

                                    <h3>
                                        No transactions found
                                    </h3>

                                    <p>
                                        Your transactions will
                                        appear here after they
                                        are processed.
                                    </p>

                                </div>

                            )
                            : (

                                <div className="transactions-table-wrapper">

                                    <table className="transactions-table">

                                        <thead>

                                            <tr>

                                                <th>
                                                    Transaction
                                                </th>

                                                <th>
                                                    Receiver
                                                </th>

                                                <th>
                                                    Amount
                                                </th>

                                                <th>
                                                    Risk
                                                </th>

                                                <th>
                                                    Decision
                                                </th>

                                                <th>
                                                    PQ
                                                </th>

                                                <th>
                                                    Date
                                                </th>

                                                <th />

                                            </tr>

                                        </thead>


                                        <tbody>

                                            {
                                                filteredTransactions.map(
                                                    (transaction) => {

                                                        const decision =
                                                            transaction.oracleDecision ||
                                                            transaction.decision ||
                                                            "PENDING";

                                                        const pqStatus =
                                                            transaction.pqStatus ||
                                                            (
                                                                transaction.pqVerified
                                                                    ? "VALID"
                                                                    : "PENDING"
                                                            );

                                                        return (

                                                            <tr
                                                                key={
                                                                    transaction._id ||
                                                                    transaction.transactionId
                                                                }
                                                                onClick={() =>
                                                                    openTransaction(
                                                                        transaction
                                                                    )
                                                                }
                                                            >

                                                                <td>

                                                                    <div className="transaction-id-cell">

                                                                        <div className="transaction-row-icon">

                                                                            <ArrowDownUp
                                                                                size={15}
                                                                            />

                                                                        </div>

                                                                        <div>

                                                                            <strong>
                                                                                {
                                                                                    transaction.transactionId
                                                                                        ? `${transaction.transactionId.slice(0, 8)}...`
                                                                                        : "Transaction"
                                                                                }
                                                                            </strong>

                                                                            <span>
                                                                                {
                                                                                    transaction.prediction ||
                                                                                    "—"
                                                                                }
                                                                            </span>

                                                                        </div>

                                                                    </div>

                                                                </td>


                                                                <td>

                                                                    <code>
                                                                        {
                                                                            shortenAddress(
                                                                                transaction.receiver
                                                                            )
                                                                        }
                                                                    </code>

                                                                </td>


                                                                <td>

                                                                    <strong className="transaction-amount">

                                                                        {
                                                                            Number(
                                                                                transaction.amount || 0
                                                                            ).toLocaleString(
                                                                                "en-IN",
                                                                                {
                                                                                    maximumFractionDigits: 6
                                                                                }
                                                                            )
                                                                        }

                                                                        {" ETH"}

                                                                    </strong>

                                                                </td>


                                                                <td>

                                                                    <div className="transaction-risk-cell">

                                                                        <RiskMeter
                                                                            value={
                                                                                Number(
                                                                                    transaction.riskScore || 0
                                                                                )
                                                                            }
                                                                            compact
                                                                        />

                                                                        <span>
                                                                            {
                                                                                Number(
                                                                                    transaction.riskScore || 0
                                                                                )
                                                                            }
                                                                        </span>

                                                                    </div>

                                                                </td>


                                                                <td>

                                                                    <StatusBadge
                                                                        status={
                                                                            decision
                                                                        }
                                                                    />

                                                                </td>


                                                                <td>

                                                                    <StatusBadge
                                                                        status={
                                                                            pqStatus
                                                                        }
                                                                    />

                                                                </td>


                                                                <td>

                                                                    <span className="transaction-date">

                                                                        {
                                                                            formatDate(
                                                                                transaction.createdAt
                                                                            )
                                                                        }

                                                                    </span>

                                                                </td>


                                                                <td>

                                                                    <ChevronRight
                                                                        size={16}
                                                                        className="transaction-chevron"
                                                                    />

                                                                </td>

                                                            </tr>

                                                        );

                                                    }
                                                )
                                            }

                                        </tbody>

                                    </table>

                                </div>

                            )
                }

            </section>

        </div>

    );

}


export default TransactionsPage;
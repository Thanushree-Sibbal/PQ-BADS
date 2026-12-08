import {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    useNavigate
} from "react-router-dom";

import {
    CheckCircle2,
    XCircle,
    History,
    RefreshCw,
    Search,
    Eye,
    ShieldCheck,
    UserRound,
    Clock3
} from "lucide-react";

import adminService
    from "../services/adminService";


function shortAddress(address) {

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

    if (
        Number.isNaN(
            parsed.getTime()
        )
    ) {
        return "—";
    }

    return parsed.toLocaleString();

}


function AdminReviewHistoryPage() {

    const navigate =
        useNavigate();


    const [
        reviews,
        setReviews
    ] = useState([]);


    const [
        loading,
        setLoading
    ] = useState(true);


    const [
        error,
        setError
    ] = useState("");


    const [
        search,
        setSearch
    ] = useState("");


    const [
        filter,
        setFilter
    ] = useState("ALL");


    useEffect(() => {

        loadHistory();

    }, []);


    async function loadHistory() {

        try {

            setLoading(true);
            setError("");


            const response =
                await adminService
                    .getReviewHistory();


            const data =
                response?.data ||
                response;


            setReviews(
                Array.isArray(data)
                    ? data
                    : []
            );

        }
        catch (error) {

            console.error(
                "Review history error:",
                error
            );


            setError(
                error?.response
                    ?.data
                    ?.message ||
                error?.message ||
                "Unable to load review history."
            );

        }
        finally {

            setLoading(false);

        }

    }


    const filteredReviews =
        useMemo(
            () => {

                const query =
                    search
                        .trim()
                        .toLowerCase();


                return reviews.filter(
                    transaction => {

                        const status =
                            transaction
                                ?.adminReview
                                ?.status ||
                            "";


                        const matchesFilter =
                            filter === "ALL" ||
                            status === filter;


                        if (!matchesFilter) {
                            return false;
                        }


                        if (!query) {
                            return true;
                        }


                        const values = [

                            transaction
                                ?.transactionId,

                            transaction
                                ?.sender,

                            transaction
                                ?.receiver,

                            transaction
                                ?.adminReview
                                ?.note,

                            transaction
                                ?.adminReview
                                ?.reviewedBy
                                ?.fullName,

                            transaction
                                ?.adminReview
                                ?.reviewedBy
                                ?.email

                        ];


                        return values.some(
                            value =>
                                String(
                                    value || ""
                                )
                                    .toLowerCase()
                                    .includes(
                                        query
                                    )
                        );

                    }
                );

            },
            [
                reviews,
                search,
                filter
            ]
        );


    const statistics =
        useMemo(
            () => {

                let approved = 0;
                let rejected = 0;


                reviews.forEach(
                    transaction => {

                        const status =
                            transaction
                                ?.adminReview
                                ?.status;


                        if (
                            status ===
                            "APPROVED"
                        ) {

                            approved += 1;

                        }


                        if (
                            status ===
                            "REJECTED"
                        ) {

                            rejected += 1;

                        }

                    }
                );


                return {

                    total:
                        reviews.length,

                    approved,

                    rejected

                };

            },
            [reviews]
        );


    function openTransaction(
        transaction
    ) {

        const transactionId =
            transaction
                ?.transactionId;


        if (!transactionId) {

            console.error(
                "Cannot open review: transactionId is missing.",
                transaction
            );

            setError(
                "This review record does not contain a valid transaction ID."
            );

            return;

        }


        navigate(
            `/admin/reviews/${encodeURIComponent(
                transactionId
            )}`
        );

    }


    return (

        <div className="admin-page">

            {/* ==========================================
                PAGE HEADING
            ========================================== */}

            <section className="admin-page-heading">

                <div>

                    <span className="admin-section-kicker">
                        HUMAN OVERSIGHT
                    </span>


                    <h1>
                        Review History
                    </h1>


                    <p>
                        Audit transactions previously
                        investigated by administrators
                        after AI Oracle escalation.
                    </p>

                </div>


                <button
                    type="button"
                    className="admin-secondary-button"
                    onClick={loadHistory}
                    disabled={loading}
                >

                    <RefreshCw
                        size={16}
                        className={
                            loading
                                ? "network-spin"
                                : ""
                        }
                    />

                    Refresh

                </button>

            </section>


            {/* ==========================================
                STATISTICS
            ========================================== */}

            <section className="admin-history-stats">

                <HistoryStat
                    icon={
                        <History
                            size={19}
                        />
                    }
                    label="Reviewed"
                    value={
                        statistics.total
                    }
                />


                <HistoryStat
                    icon={
                        <CheckCircle2
                            size={19}
                        />
                    }
                    label="Approved"
                    value={
                        statistics.approved
                    }
                    className="approved"
                />


                <HistoryStat
                    icon={
                        <XCircle
                            size={19}
                        />
                    }
                    label="Rejected"
                    value={
                        statistics.rejected
                    }
                    className="rejected"
                />

            </section>


            {/* ==========================================
                FILTER BAR
            ========================================== */}

            <section className="admin-history-panel">

                <div className="admin-history-toolbar">

                    <div className="admin-history-search">

                        <Search
                            size={16}
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={
                                event =>
                                    setSearch(
                                        event.target
                                            .value
                                    )
                            }
                            placeholder="Search transaction, wallet or reviewer..."
                        />

                    </div>


                    <div className="admin-history-filters">

                        <button
                            type="button"
                            className={
                                filter === "ALL"
                                    ? "active"
                                    : ""
                            }
                            onClick={() =>
                                setFilter(
                                    "ALL"
                                )
                            }
                        >
                            All
                        </button>


                        <button
                            type="button"
                            className={
                                filter === "APPROVED"
                                    ? "active"
                                    : ""
                            }
                            onClick={() =>
                                setFilter(
                                    "APPROVED"
                                )
                            }
                        >

                            <CheckCircle2
                                size={13}
                            />

                            Approved

                        </button>


                        <button
                            type="button"
                            className={
                                filter === "REJECTED"
                                    ? "active"
                                    : ""
                            }
                            onClick={() =>
                                setFilter(
                                    "REJECTED"
                                )
                            }
                        >

                            <XCircle
                                size={13}
                            />

                            Rejected

                        </button>

                    </div>

                </div>


                {/* ======================================
                    ERROR
                ====================================== */}

                {
                    error && (

                        <div className="admin-error-state compact">
                            {error}
                        </div>

                    )
                }


                {/* ======================================
                    CONTENT
                ====================================== */}

                {
                    loading ? (

                        <div className="admin-empty-state">

                            <RefreshCw
                                size={30}
                                className="network-spin"
                            />

                            <strong>
                                Loading review history
                            </strong>

                            <span>
                                Retrieving administrator
                                decisions...
                            </span>

                        </div>

                    ) : filteredReviews.length === 0 ? (

                        <div className="admin-empty-state">

                            <History
                                size={36}
                            />

                            <strong>
                                No review history
                            </strong>

                            <span>

                                {
                                    reviews.length === 0
                                        ? "No administrator decisions have been recorded yet."
                                        : "No review records match the current filters."
                                }

                            </span>

                        </div>

                    ) : (

                        <div className="admin-history-table-wrapper">

                            <table className="admin-history-table">

                                <thead>

                                    <tr>

                                        <th>
                                            Transaction
                                        </th>

                                        <th>
                                            Payment
                                        </th>

                                        <th>
                                            AI Assessment
                                        </th>

                                        <th>
                                            Decision
                                        </th>

                                        <th>
                                            Reviewed By
                                        </th>

                                        <th>
                                            Reviewed
                                        </th>

                                        <th />

                                    </tr>

                                </thead>


                                <tbody>

                                    {
                                        filteredReviews.map(
                                            (
                                                transaction,
                                                index
                                            ) => (

                                                <HistoryRow
                                                    key={
                                                        transaction
                                                            ?.transactionId ||
                                                        transaction
                                                            ?._id ||
                                                        index
                                                    }
                                                    transaction={
                                                        transaction
                                                    }
                                                    onOpen={
                                                        openTransaction
                                                    }
                                                />

                                            )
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


function HistoryRow({
    transaction,
    onOpen
}) {

    const status =
        transaction
            ?.adminReview
            ?.status ||
        "UNKNOWN";


    const approved =
        status === "APPROVED";


    const reviewer =
        transaction
            ?.adminReview
            ?.reviewedBy;


    return (

        <tr>

            {/* TRANSACTION */}

            <td>

                <div className="admin-history-transaction">

                    <div className="admin-history-transaction-icon">

                        <ShieldCheck
                            size={17}
                        />

                    </div>


                    <div>

                        <strong
                            title={
                                transaction
                                    ?.transactionId
                            }
                        >

                            {
                                transaction
                                    ?.transactionId
                                    ? transaction
                                        .transactionId
                                        .slice(
                                            0,
                                            18
                                        )
                                    : "Missing ID"
                            }

                        </strong>


                        <span>

                            {
                                formatDate(
                                    transaction
                                        ?.createdAt
                                )
                            }

                        </span>

                    </div>

                </div>

            </td>


            {/* PAYMENT */}

            <td>

                <div className="admin-history-payment">

                    <strong>
                        {
                            transaction
                                ?.amount ??
                            0
                        } ETH
                    </strong>


                    <span
                        title={
                            transaction
                                ?.sender
                        }
                    >

                        {
                            shortAddress(
                                transaction
                                    ?.sender
                            )
                        }

                    </span>


                    <span
                        title={
                            transaction
                                ?.receiver
                        }
                    >

                        → {
                            shortAddress(
                                transaction
                                    ?.receiver
                            )
                        }

                    </span>

                </div>

            </td>


            {/* AI */}

            <td>

                <div className="admin-history-risk">

                    <strong>

                        {
                            transaction
                                ?.riskScore ??
                            0
                        }

                        <small>
                            /1000
                        </small>

                    </strong>


                    <span>

                        {
                            transaction
                                ?.severity ||
                            "—"
                        }

                    </span>

                </div>

            </td>


            {/* DECISION */}

            <td>

                <span
                    className={
                        `admin-history-decision ${
                            approved
                                ? "approved"
                                : status ===
                                  "REJECTED"
                                    ? "rejected"
                                    : "unknown"
                        }`
                    }
                >

                    {
                        approved
                            ? (
                                <CheckCircle2
                                    size={13}
                                />
                            )
                            : (
                                <XCircle
                                    size={13}
                                />
                            )
                    }

                    {status}

                </span>

            </td>


            {/* REVIEWER */}

            <td>

                <div className="admin-history-reviewer">

                    <UserRound
                        size={15}
                    />


                    <div>

                        <strong>

                            {
                                reviewer
                                    ?.fullName ||
                                "Administrator"
                            }

                        </strong>


                        {
                            reviewer
                                ?.email && (

                                <span>
                                    {
                                        reviewer
                                            .email
                                    }
                                </span>

                            )
                        }

                    </div>

                </div>

            </td>


            {/* DATE */}

            <td>

                <div className="admin-history-date">

                    <Clock3
                        size={14}
                    />

                    <span>

                        {
                            formatDate(
                                transaction
                                    ?.adminReview
                                    ?.reviewedAt
                            )
                        }

                    </span>

                </div>

            </td>


            {/* VIEW */}

            <td>

                <button
                    type="button"
                    className="admin-history-view-button"
                    disabled={
                        !transaction
                            ?.transactionId
                    }
                    onClick={() =>
                        onOpen(
                            transaction
                        )
                    }
                    title={
                        transaction
                            ?.transactionId
                            ? "View transaction"
                            : "Transaction ID unavailable"
                    }
                >

                    <Eye
                        size={16}
                    />

                </button>

            </td>

        </tr>

    );

}


function HistoryStat({
    icon,
    label,
    value,
    className = ""
}) {

    return (

        <article
            className={
                `admin-history-stat ${className}`
            }
        >

            <div className="admin-history-stat-icon">
                {icon}
            </div>


            <div>

                <span>
                    {label}
                </span>

                <strong>
                    {value}
                </strong>

            </div>

        </article>

    );

}


export default AdminReviewHistoryPage;
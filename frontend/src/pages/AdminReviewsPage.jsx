import {
    useEffect,
    useState
} from "react";

import {
    CheckCircle2,
    RefreshCw,
    ShieldAlert
} from "lucide-react";

import adminService
    from "../services/adminService";

import AdminReviewCard
    from "../components/admin/AdminReviewCard";


function AdminReviewsPage() {

    const [reviews, setReviews] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");


    useEffect(() => {

        loadReviews();

    }, []);


    async function loadReviews() {

        try {

            setLoading(true);
            setError("");

            const response =
                await adminService
                    .getPendingReviews();

            setReviews(
                response?.data || []
            );

        }
        catch (error) {

            console.error(
                "Review queue error:",
                error
            );

            setError(
                error?.response?.data?.message ||
                "Unable to load review queue."
            );

        }
        finally {

            setLoading(false);

        }

    }


    return (

        <div className="admin-page">

            <section className="admin-page-heading">

                <div>

                    <span className="admin-section-kicker">
                        AI ORACLE ESCALATIONS
                    </span>

                    <h1>
                        Review Queue
                    </h1>

                    <p>
                        Transactions held by the AI
                        Oracle for human verification
                        appear here.
                    </p>

                </div>


                <button
                    type="button"
                    className="admin-secondary-button"
                    onClick={loadReviews}
                    disabled={loading}
                >

                    <RefreshCw
                        size={17}
                    />

                    Refresh

                </button>

            </section>


            <div className="admin-queue-summary">

                <ShieldAlert
                    size={20}
                />

                <div>

                    <strong>
                        {reviews.length} transaction{
                            reviews.length === 1
                                ? ""
                                : "s"
                        } awaiting review
                    </strong>

                    <span>
                        Funds remain unexecuted until
                        an administrator makes a decision.
                    </span>

                </div>

            </div>


            {
                loading ? (

                    <div className="admin-empty-state">
                        Loading transactions...
                    </div>

                ) : error ? (

                    <div className="admin-error-state">
                        {error}
                    </div>

                ) : reviews.length === 0 ? (

                    <div className="admin-empty-state">

                        <CheckCircle2
                            size={38}
                        />

                        <strong>
                            No pending reviews
                        </strong>

                        <span>
                            The AI Oracle review queue
                            is currently clear.
                        </span>

                    </div>

                ) : (

                    <div className="admin-review-grid">

                        {
                            reviews.map(
                                (transaction) => (

                                    <AdminReviewCard
                                        key={
                                            transaction.transactionId
                                        }
                                        transaction={
                                            transaction
                                        }
                                    />

                                )
                            )
                        }

                    </div>

                )
            }

        </div>

    );

}


export default AdminReviewsPage;
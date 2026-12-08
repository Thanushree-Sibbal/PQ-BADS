import {
    useEffect,
    useState
} from "react";

import {
    useNavigate
} from "react-router-dom";

import {
    AlertTriangle,
    CheckCircle2,
    ClipboardCheck,
    Network,
    ShieldCheck,
    XCircle,
    ArrowRight
} from "lucide-react";

import adminService
    from "../services/adminService";

import AdminReviewCard
    from "../components/admin/AdminReviewCard";


function AdminDashboardPage() {

    const navigate =
        useNavigate();

    const [stats, setStats] =
        useState({
            pending: 0,
            approved: 0,
            rejected: 0,
            total: 0
        });

    const [reviews, setReviews] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");


    useEffect(() => {

        loadDashboard();

    }, []);


    async function loadDashboard() {

        try {

            setLoading(true);
            setError("");

            const [
                statsResponse,
                reviewsResponse
            ] =
                await Promise.all([
                    adminService.getReviewStats(),
                    adminService.getPendingReviews()
                ]);


            setStats(
                statsResponse?.data || {
                    pending: 0,
                    approved: 0,
                    rejected: 0,
                    total: 0
                }
            );


            setReviews(
                reviewsResponse?.data || []
            );

        }
        catch (error) {

            console.error(
                "Admin dashboard error:",
                error
            );

            setError(
                error?.response?.data?.message ||
                "Unable to load administrator dashboard."
            );

        }
        finally {

            setLoading(false);

        }

    }


    return (



        <div className="admin-page">

            <section className="admin-hero">

                <div>

                    <span className="admin-eyebrow">
                        SECURITY OPERATIONS
                    </span>

                    <h1>
                        Administrator Overview
                    </h1>

                    <p>
                        Monitor AI-flagged payments,
                        review security decisions and
                        inspect blockchain activity.
                    </p>

                </div>


                <div className="admin-hero-security">

                    <ShieldCheck size={22} />

                    <div>

                        <strong>
                            Security System Active
                        </strong>

                        <span>
                            PQC + AI Oracle + Human Review
                        </span>

                    </div>

                </div>

            </section>


            <section className="admin-stat-grid">

                <article className="admin-stat-card warning">

                    <div className="admin-stat-icon">
                        <AlertTriangle size={21} />
                    </div>

                    <div>

                        <span>
                            Pending Reviews
                        </span>

                        <strong>
                            {stats.pending}
                        </strong>

                    </div>

                </article>


                <article className="admin-stat-card success">

                    <div className="admin-stat-icon">
                        <CheckCircle2 size={21} />
                    </div>

                    <div>

                        <span>
                            Approved
                        </span>

                        <strong>
                            {stats.approved}
                        </strong>

                    </div>

                </article>


                <article className="admin-stat-card danger">

                    <div className="admin-stat-icon">
                        <XCircle size={21} />
                    </div>

                    <div>

                        <span>
                            Rejected
                        </span>

                        <strong>
                            {stats.rejected}
                        </strong>

                    </div>

                </article>


                <article className="admin-stat-card">

                    <div className="admin-stat-icon">
                        <ClipboardCheck size={21} />
                    </div>

                    <div>

                        <span>
                            Total Reviews
                        </span>

                        <strong>
                            {stats.total}
                        </strong>

                    </div>

                </article>

            </section>


            <section className="admin-network-preview">

                <div className="admin-section-heading">

                    <div>

                        <span className="admin-section-kicker">
                            NETWORK INTELLIGENCE
                        </span>

                        <h2>
                            Wallet Security Network
                        </h2>

                        <p>
                            Explore wallet relationships,
                            reviewed transactions and
                            security states across the
                            blockchain network.
                        </p>

                    </div>


                    <button
                        type="button"
                        className="admin-secondary-button"
                        onClick={() =>
                            navigate(
                                "/admin/network"
                            )
                        }
                    >

                        <Network size={17} />

                        Open Network

                        <ArrowRight size={16} />

                    </button>

                </div>


                <div className="network-preview-placeholder">

                    <div className="network-preview-orbit orbit-one" />
                    <div className="network-preview-orbit orbit-two" />

                    <div className="preview-node node-green" />
                    <div className="preview-node node-blue" />
                    <div className="preview-node node-yellow" />
                    <div className="preview-node node-red" />
                    <div className="preview-node node-small" />

                    <Network size={32} />

                    <strong>
                        Blockchain Wallet Graph
                    </strong>

                    <span>
                        Interactive network available
                        in Wallet Network
                    </span>

                </div>

            </section>


            <section className="admin-dashboard-reviews">

                <div className="admin-section-heading">

                    <div>

                        <span className="admin-section-kicker">
                            HUMAN REVIEW
                        </span>

                        <h2>
                            Transactions Requiring Attention
                        </h2>

                    </div>


                    <button
                        type="button"
                        className="admin-text-button"
                        onClick={() =>
                            navigate(
                                "/admin/reviews"
                            )
                        }
                    >
                        View all
                        <ArrowRight size={16} />
                    </button>

                </div>


                {
                    loading ? (

                        <div className="admin-empty-state">
                            Loading review queue...
                        </div>

                    ) : error ? (

                        <div className="admin-error-state">
                            {error}
                        </div>

                    ) : reviews.length === 0 ? (

                        <div className="admin-empty-state">

                            <CheckCircle2 size={32} />

                            <strong>
                                Review queue is clear
                            </strong>

                            <span>
                                There are currently no
                                transactions awaiting
                                administrator review.
                            </span>

                        </div>

                    ) : (

                        <div className="admin-review-grid">

                            {
                                reviews
                                    .slice(0, 3)
                                    .map(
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

            </section>

        </div>

    );

}


export default AdminDashboardPage;
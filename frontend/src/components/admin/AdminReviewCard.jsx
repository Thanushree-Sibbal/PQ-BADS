import {
    ArrowRight,
    Clock3,
    ShieldAlert
} from "lucide-react";

import {
    useNavigate
} from "react-router-dom";


function shortAddress(address) {

    if (!address) {
        return "Unknown";
    }

    return `${address.slice(0, 8)}...${address.slice(-6)}`;
}


function AdminReviewCard({
    transaction
}) {

    const navigate =
        useNavigate();


    const riskScore =
        Number(
            transaction?.riskScore || 0
        );


    function openReview() {

        navigate(
            `/admin/reviews/${transaction.transactionId}`
        );

    }


    return (

        <article className="admin-review-card">

            <div className="admin-review-card-top">

                <div className="admin-review-icon">

                    <ShieldAlert
                        size={20}
                    />

                </div>


                <div className="admin-review-main">

                    <div className="admin-review-title-row">

                        <div>

                            <span className="admin-review-label">
                                Transaction under review
                            </span>

                            <h3>
                                {transaction.amount} ETH
                            </h3>

                        </div>


                        <span className="review-pending-badge">

                            <Clock3
                                size={14}
                            />

                            Pending

                        </span>

                    </div>


                    <div className="admin-review-route">

                        <span>
                            {shortAddress(
                                transaction.sender
                            )}
                        </span>

                        <ArrowRight
                            size={15}
                        />

                        <span>
                            {shortAddress(
                                transaction.receiver
                            )}
                        </span>

                    </div>

                </div>

            </div>


            <div className="admin-review-information">

                <div>

                    <span>
                        Risk Score
                    </span>

                    <strong>
                        {riskScore}/1000
                    </strong>

                </div>


                <div>

                    <span>
                        AI Decision
                    </span>

                    <strong>
                        {
                            transaction.oracleDecision ||
                            "REVIEW"
                        }
                    </strong>

                </div>


                <div>

                    <span>
                        PQ Verification
                    </span>

                    <strong>
                        {
                            transaction.pqStatus ||
                            "PENDING"
                        }
                    </strong>

                </div>


                <div>

                    <span>
                        Submitted
                    </span>

                    <strong>

                        {
                            transaction.createdAt
                                ? new Date(
                                    transaction.createdAt
                                ).toLocaleString()
                                : "—"
                        }

                    </strong>

                </div>

            </div>


            {
                transaction.topRiskFactors?.length > 0 && (

                    <div className="admin-risk-preview">

                        <span>
                            AI risk indicator
                        </span>

                        <p>
                            {
                                transaction
                                    .topRiskFactors[0]
                            }
                        </p>

                    </div>

                )
            }


            <button
                type="button"
                className="admin-review-button"
                onClick={openReview}
            >

                Review Transaction

                <ArrowRight
                    size={17}
                />

            </button>

        </article>

    );

}


export default AdminReviewCard;
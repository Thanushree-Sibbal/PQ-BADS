function StatusBadge({
    status = "PENDING",
    size = "normal"
}) {

    const normalized =
        String(status || "PENDING")
            .trim()
            .toUpperCase();


    function getVariant() {

        switch (normalized) {

            case "APPROVED":
            case "VALID":
            case "NORMAL":
            case "ACTIVE":
            case "COMPLETED":
            case "SUCCESS":
                return "success";

            case "REVIEW":
            case "PENDING":
            case "PROCESSING":
            case "CREATED":
            case "MEDIUM":
                return "warning";

            case "QUARANTINED":
            case "HIGH":
            case "SUSPICIOUS":
                return "quarantined";

            case "REJECTED":
            case "INVALID":
            case "FAILED":
            case "CRITICAL":
            case "ANOMALY":
            case "BLOCKED":
                return "danger";

            case "LOW":
                return "low";

            default:
                return "neutral";
        }
    }


    return (

        <span
            className={
                `status-badge status-${getVariant()} ${
                    size === "small"
                        ? "status-small"
                        : ""
                }`
            }
        >
            <span className="status-dot" />

            {normalized}
        </span>

    );
}


export default StatusBadge;
const RISK_COLORS = {
    NORMAL: "#10a36f",
    SUSPICIOUS: "#d98a12",
    MALICIOUS: "#dc3c4c"
};


export function getTransactionClassification(transaction) {

    const status =
        String(transaction?.securityStatus || "")
            .toUpperCase();

    const decision =
        String(transaction?.oracleDecision || transaction?.decision || "")
            .toUpperCase();

    const prediction =
        String(transaction?.prediction || "")
            .toUpperCase();

    if (
        status === "MALICIOUS" ||
        ["REJECTED", "QUARANTINED"].includes(decision)
    ) {
        return "MALICIOUS";
    }

    if (
        status === "SUSPICIOUS" ||
        decision === "REVIEW" ||
        transaction?.processingStatus === "UNDER_REVIEW" ||
        prediction === "ANOMALY"
    ) {
        return "SUSPICIOUS";
    }

    return "NORMAL";

}


export function getTransactionRiskColor(classification) {
    return RISK_COLORS[classification] || RISK_COLORS.NORMAL;
}

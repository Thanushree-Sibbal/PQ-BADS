function RiskMeter({
    score = 0,
    compact = false
}) {

    const numericScore =
        Number(score) || 0;

    const safeScore =
        Math.max(
            0,
            Math.min(
                numericScore,
                1000
            )
        );

    const percentage =
        safeScore / 10;


    function getRisk() {

        if (safeScore < 350) {

            return {
                label: "Low Risk",
                variant: "low"
            };

        }

        if (safeScore < 600) {

            return {
                label: "Moderate Risk",
                variant: "medium"
            };

        }

        if (safeScore < 850) {

            return {
                label: "High Risk",
                variant: "high"
            };

        }

        return {
            label: "Critical Risk",
            variant: "critical"
        };

    }


    const risk =
        getRisk();


    return (

        <div
            className={
                `risk-meter ${
                    compact
                        ? "risk-meter-compact"
                        : ""
                }`
            }
        >

            <div className="risk-meter-header">

                <div>

                    <span className="risk-meter-label">
                        Risk Score
                    </span>

                    {
                        !compact && (

                            <span
                                className={
                                    `risk-level risk-level-${risk.variant}`
                                }
                            >
                                {risk.label}
                            </span>

                        )
                    }

                </div>


                <strong>
                    {Math.round(safeScore)}
                    <span>/1000</span>
                </strong>

            </div>


            <div className="risk-track">

                <div
                    className={
                        `risk-fill risk-fill-${risk.variant}`
                    }
                    style={{
                        width:
                            `${percentage}%`
                    }}
                />

            </div>


            {
                !compact && (

                    <div className="risk-scale">

                        <span>0</span>

                        <span>350</span>

                        <span>600</span>

                        <span>850</span>

                        <span>1000</span>

                    </div>

                )
            }

        </div>

    );
}


export default RiskMeter;
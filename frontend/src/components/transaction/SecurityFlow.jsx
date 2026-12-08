import {
    Check,
    ShieldCheck,
    BrainCircuit,
    Blocks,
    X,
    LoaderCircle
} from "lucide-react";


function SecurityFlow({
    result = null,
    processing = false
}) {

    const decision =
        String(
            result?.decision ||
            ""
        ).toUpperCase();


    const transactionSucceeded =
        decision === "APPROVED";


    const oracleCompleted =
        Boolean(
            result?.decision ||
            result?.riskScore !== undefined
        );


    const steps = [

        {
            key: "pq",
            title: "Post-Quantum Verification",
            description:
                "Quantum-resistant signature validation",
            icon: ShieldCheck,
            state:
                processing
                    ? "processing"
                    : result
                        ? (
                            result.pqVerified === false
                                ? "failed"
                                : "complete"
                        )
                        : "waiting"
        },

        {
            key: "oracle",
            title: "AI Oracle Analysis",
            description:
                "Real-time anomaly and risk evaluation",
            icon: BrainCircuit,
            state:
                processing
                    ? "waiting"
                    : oracleCompleted
                        ? (
                            transactionSucceeded
                                ? "complete"
                                : "blocked"
                        )
                        : "waiting"
        },

        {
            key: "blockchain",
            title: "Blockchain Execution",
            description:
                "Validated transaction recorded on-chain",
            icon: Blocks,
            state:
                transactionSucceeded
                    ? "complete"
                    : result
                        ? "blocked"
                        : "waiting"
        }

    ];

    function StateIcon({
        state
    }) {

        if (state === "processing") {

            return (
                <LoaderCircle
                    size={16}
                    className="spin"
                />
            );

        }


        if (state === "complete") {

            return (
                <Check size={16} />
            );

        }


        if (
            state === "failed" ||
            state === "blocked"
        ) {

            return (
                <X size={16} />
            );

        }


        return (
            <span className="security-wait-dot" />
        );

    }


    return (

        <section className="security-flow-card">

            <div className="section-heading">

                <div>

                    <h3>
                        Security Pipeline
                    </h3>

                    <p>
                        Real-time transaction
                        verification
                    </p>

                </div>

            </div>


            <div className="security-flow">

                {
                    steps.map(
                        (
                            step,
                            index
                        ) => {

                            const Icon =
                                step.icon;

                            return (

                                <div
                                    className="security-flow-item"
                                    key={step.key}
                                >

                                    <div
                                        className={
                                            `security-step security-step-${step.state}`
                                        }
                                    >

                                        <div className="security-step-icon">

                                            <Icon
                                                size={21}
                                            />

                                        </div>


                                        <div className="security-step-content">

                                            <strong>
                                                {step.title}
                                            </strong>

                                            <span>
                                                {
                                                    step.description
                                                }
                                            </span>

                                        </div>


                                        <div
                                            className={
                                                `security-step-state security-state-${step.state}`
                                            }
                                        >

                                            <StateIcon
                                                state={
                                                    step.state
                                                }
                                            />

                                        </div>

                                    </div>


                                    {
                                        index <
                                        steps.length - 1 && (

                                            <div
                                                className={
                                                    `security-connector security-connector-${step.state}`
                                                }
                                            />

                                        )
                                    }

                                </div>

                            );

                        }
                    )
                }

            </div>

        </section>

    );
}


export default SecurityFlow;
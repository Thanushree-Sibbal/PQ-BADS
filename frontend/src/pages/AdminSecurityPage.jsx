import {
    Activity,
    BrainCircuit,
    CheckCircle2,
    Database,
    KeyRound,
    LockKeyhole,
    Network,
    ShieldCheck,
    UserCheck
} from "lucide-react";


const securityLayers = [

    {
        title: "Post-Quantum Authentication",
        description:
            "Transactions are cryptographically verified using the post-quantum signature layer before blockchain execution.",
        status: "Operational",
        icon: KeyRound
    },

    {
        title: "AI Anomaly Oracle",
        description:
            "Transaction behaviour is evaluated by the AI Oracle using wallet, behavioural and transaction risk features.",
        status: "Operational",
        icon: BrainCircuit
    },

    {
        title: "Human Review Layer",
        description:
            "Transactions classified for REVIEW are suspended until an administrator approves or rejects them.",
        status: "Operational",
        icon: UserCheck
    },

    {
        title: "Blockchain Execution",
        description:
            "Approved transactions proceed to the blockchain execution layer and receive immutable transaction metadata.",
        status: "Operational",
        icon: Network
    }

];


function AdminSecurityPage() {

    return (

        <div className="admin-page">

            {/* =========================================
                HEADING
            ========================================= */}

            <section className="admin-page-heading">

                <div>

                    <span className="admin-section-kicker">
                        SECURITY ARCHITECTURE
                    </span>

                    <h1>
                        System Security
                    </h1>

                    <p>
                        Monitor the layered security
                        architecture protecting the
                        PQ SecurePay transaction pipeline.
                    </p>

                </div>


                <div className="admin-security-health">

                    <span className="admin-security-health-dot" />

                    System Operational

                </div>

            </section>


            {/* =========================================
                SECURITY STATUS
            ========================================= */}

            <section className="admin-security-overview">

                <div className="admin-security-hero">

                    <div className="admin-security-shield">

                        <ShieldCheck
                            size={42}
                        />

                    </div>


                    <div>

                        <span className="admin-security-label">
                            SECURITY STATUS
                        </span>

                        <h2>
                            Multi-Layer Protection Active
                        </h2>

                        <p>
                            Transactions pass through
                            cryptographic verification,
                            behavioural anomaly detection,
                            policy enforcement and
                            blockchain validation.
                        </p>

                    </div>

                </div>


                <div className="admin-security-indicators">

                    <SecurityIndicator
                        icon={LockKeyhole}
                        label="PQC Layer"
                        value="Active"
                    />

                    <SecurityIndicator
                        icon={BrainCircuit}
                        label="AI Oracle"
                        value="Active"
                    />

                    <SecurityIndicator
                        icon={Database}
                        label="Blockchain"
                        value="Connected"
                    />

                    <SecurityIndicator
                        icon={UserCheck}
                        label="Admin Review"
                        value="Enabled"
                    />

                </div>

            </section>


            {/* =========================================
                SECURITY PIPELINE
            ========================================= */}

            <section className="admin-security-section">

                <div className="admin-security-section-heading">

                    <div>

                        <span>
                            TRANSACTION PROTECTION
                        </span>

                        <h2>
                            Security Pipeline
                        </h2>

                    </div>

                    <Activity
                        size={20}
                    />

                </div>


                <div className="admin-security-pipeline">

                    <PipelineStep
                        number="01"
                        title="Transaction Request"
                        description="User initiates a blockchain payment."
                    />

                    <PipelineConnector />

                    <PipelineStep
                        number="02"
                        title="PQC Verification"
                        description="Post-quantum signature is validated."
                    />

                    <PipelineConnector />

                    <PipelineStep
                        number="03"
                        title="AI Oracle"
                        description="Behavioural risk and anomaly features are analysed."
                    />

                    <PipelineConnector />

                    <PipelineStep
                        number="04"
                        title="Policy Decision"
                        description="Transaction is approved, rejected or escalated."
                    />

                    <PipelineConnector />

                    <PipelineStep
                        number="05"
                        title="Blockchain"
                        description="Approved transaction is executed on-chain."
                    />

                </div>

            </section>


            {/* =========================================
                SECURITY LAYERS
            ========================================= */}

            <section className="admin-security-section">

                <div className="admin-security-section-heading">

                    <div>

                        <span>
                            DEFENCE LAYERS
                        </span>

                        <h2>
                            Security Components
                        </h2>

                    </div>

                </div>


                <div className="admin-security-layer-grid">

                    {
                        securityLayers.map(
                            ({
                                title,
                                description,
                                status,
                                icon: Icon
                            }) => (

                                <article
                                    className="admin-security-layer-card"
                                    key={title}
                                >

                                    <div className="admin-security-layer-icon">

                                        <Icon
                                            size={21}
                                        />

                                    </div>


                                    <div className="admin-security-layer-content">

                                        <div className="admin-security-layer-title">

                                            <h3>
                                                {title}
                                            </h3>

                                            <span>

                                                <CheckCircle2
                                                    size={13}
                                                />

                                                {status}

                                            </span>

                                        </div>


                                        <p>
                                            {description}
                                        </p>

                                    </div>

                                </article>

                            )
                        )
                    }

                </div>

            </section>


            {/* =========================================
                DECISION MODEL
            ========================================= */}

            <section className="admin-security-section">

                <div className="admin-security-section-heading">

                    <div>

                        <span>
                            AI + HUMAN OVERSIGHT
                        </span>

                        <h2>
                            Transaction Decision Model
                        </h2>

                    </div>

                </div>


                <div className="admin-decision-model">

                    <DecisionCard
                        status="APPROVED"
                        title="Low Risk"
                        description={
                            <>
                                Transaction passes the
                                automated security checks
                                and can proceed to blockchain
                                execution.
                            </>
                        }
                    />


                    <DecisionCard
                        status="REVIEW"
                        title="Uncertain / Elevated Risk"
                        description={
                            <>
                                Transaction execution is
                                suspended and the case is
                                transferred to the
                                administrator review queue.
                            </>
                        }
                    />


                    <DecisionCard
                        status="REJECTED"
                        title="High Risk"
                        description={
                            <>
                                Transaction is prevented
                                from executing when the
                                security policy determines
                                that the risk is unacceptable.
                            </>
                        }
                    />

                </div>

            </section>

        </div>

    );

}


function SecurityIndicator({
    icon: Icon,
    label,
    value
}) {

    return (

        <div className="admin-security-indicator">

            <div className="admin-security-indicator-icon">

                <Icon
                    size={18}
                />

            </div>

            <div>

                <span>
                    {label}
                </span>

                <strong>
                    {value}
                </strong>

            </div>

        </div>

    );

}


function PipelineStep({
    number,
    title,
    description
}) {

    return (

        <div className="admin-pipeline-step">

            <span className="admin-pipeline-number">
                {number}
            </span>

            <div className="admin-pipeline-icon">

                <ShieldCheck
                    size={19}
                />

            </div>

            <strong>
                {title}
            </strong>

            <p>
                {description}
            </p>

        </div>

    );

}


function PipelineConnector() {

    return (

        <div className="admin-pipeline-connector">

            <span />

        </div>

    );

}


function DecisionCard({
    status,
    title,
    description
}) {

    const className =
        status.toLowerCase();


    return (

        <article
            className={
                `admin-decision-card ${className}`
            }
        >

            <div className="admin-decision-card-top">

                <span
                    className={
                        `admin-decision-badge ${className}`
                    }
                >
                    {status}
                </span>

            </div>

            <h3>
                {title}
            </h3>

            <p>
                {description}
            </p>

        </article>

    );

}


export default AdminSecurityPage;
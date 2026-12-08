import {
    Handle,
    Position
} from "@xyflow/react";

import {
    ShieldCheck,
    ShieldAlert,
    Clock3,
    Wallet
} from "lucide-react";


function shortenAddress(address) {

    if (!address) {
        return "Unknown";
    }

    return `${address.slice(0, 6)}...${address.slice(-4)}`;

}


function getStateInformation(state) {

    switch (String(state || "ACTIVE").toUpperCase()) {

        case "BLOCKED":
        case "DANGER":
        case "MALICIOUS":
            return {
                label: "Danger",
                className: "blocked",
                Icon: ShieldAlert
            };

        case "PENDING_REVIEW":
        case "SUSPICIOUS":
        case "MEDIUM_RISK":
            return {
                label: "Suspicious",
                className: "review",
                Icon: Clock3
            };

        default:
            return {
                label: "Normal",
                className: "active",
                Icon: ShieldCheck
            };
    }
}


function WalletNetworkNode({
    data,
    selected
}) {

    const state =
        getStateInformation(
            data?.securityState
        );

    const StateIcon =
        state.Icon;


    return (

        <div
            className={
                `wallet-network-node ${state.className} ${
                    selected ? "selected" : ""
                }`
            }
            data-security-level={
                state.className === "active"
                    ? "normal"
                    : state.className === "review"
                        ? "suspicious"
                        : "danger"
            }
        >

            {/* Incoming transaction: A -> B enters B from the left. */}
            <Handle
                type="target"
                position={Position.Left}
                className="wallet-node-handle"
            />


            <div className="wallet-node-icon">

                <Wallet
                    size={17}
                    strokeWidth={2.2}
                />

            </div>


            <div className="wallet-node-content">

                <strong>
                    {data?.label || "Wallet"}
                </strong>

                <span className="wallet-node-address">
                    {
                        shortenAddress(
                            data?.walletAddress
                        )
                    }
                </span>

            </div>


            <div
                className={
                    `wallet-node-status ${state.className}`
                }
                title={state.label}
                aria-label={state.label}
            >

                <StateIcon
                    size={12}
                    strokeWidth={2.5}
                />

            </div>


            {/* Outgoing transaction leaves A from the right. */}
            <Handle
                type="source"
                position={Position.Right}
                className="wallet-node-handle"
            />

        </div>

    );

}


export default WalletNetworkNode;

import {
    Handle,
    Position
} from "@xyflow/react";

import {
    ShieldCheck,
    ShieldAlert,
    Clock3,
    CheckCircle2,
    Wallet
} from "lucide-react";


function shortenAddress(address) {

    if (!address) {
        return "Unknown";
    }

    return `${address.slice(0, 6)}...${address.slice(-4)}`;
}


function getStateInformation(state) {

    switch (state) {

        case "BLOCKED":
            return {
                label: "Blocked",
                className: "blocked",
                Icon: ShieldAlert
            };

        case "PENDING_REVIEW":
            return {
                label: "Under Review",
                className: "review",
                Icon: Clock3
            };

        case "REVIEW_APPROVED":
            return {
                label: "Reviewed",
                className: "reviewed",
                Icon: CheckCircle2
            };

        default:
            return {
                label: "Active",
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
            data.securityState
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
        >

            <Handle
                type="target"
                position={Position.Top}
                className="wallet-node-handle"
            />


            <div className="wallet-node-icon">

                <Wallet size={18} />

            </div>


            <div className="wallet-node-content">

                <strong>
                    {data.label}
                </strong>

                <span className="wallet-node-address">
                    {
                        shortenAddress(
                            data.walletAddress
                        )
                    }
                </span>

            </div>


            <div
                className={
                    `wallet-node-status ${state.className}`
                }
                title={state.label}
            >

                <StateIcon size={13} />

            </div>


            <Handle
                type="source"
                position={Position.Bottom}
                className="wallet-node-handle"
            />

        </div>

    );

}


export default WalletNetworkNode;
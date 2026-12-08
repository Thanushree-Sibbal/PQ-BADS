import {
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";

import {
    MarkerType,
    Position
} from "@xyflow/react";

import {
    getTransactionClassification,
    getTransactionRiskColor
} from "./transactionRisk";

import WalletGraph from "./WalletGraph";

import {
    useTransactions
} from "../../context/TransactionContext";


function shortenAddress(address) {
    if (!address) {
        return "Unknown wallet";
    }

    return `${address.slice(0, 6)}...${address.slice(-4)}`;
}


const RISK_PRIORITY = {
    NORMAL: 0,
    SUSPICIOUS: 1,
    MALICIOUS: 2
};


function mergeWalletRisk(
    walletRisk,
    address,
    classification
) {
    const id = String(address || "").toLowerCase();

    if (!id) {
        return;
    }

    const current =
        walletRisk.get(id) || "NORMAL";

    if (
        RISK_PRIORITY[classification] >
        RISK_PRIORITY[current]
    ) {
        walletRisk.set(
            id,
            classification
        );
    }
}


function getNodeRiskClass(classification) {
    switch (classification) {
        case "MALICIOUS":
            return "wallet-movement-node-danger";

        case "SUSPICIOUS":
            return "wallet-movement-node-suspicious";

        default:
            return "wallet-movement-node-normal";
    }
}


/*
 * Creates a stable, readable wallet layout.
 *
 * Wallets are arranged in two vertical columns:
 *
 *     SENDER                 RECEIVER
 *
 *       A  ────────────────> B
 *
 *       C  ────────────────> D
 *
 * This makes the direction of a transaction immediately
 * understandable instead of scattering nodes around the graph.
 */
function getWalletPosition(
    index,
    isReceiver
) {
    const columnX = isReceiver
        ? 560
        : 80;

    const row =
        index % 4;

    const rowY =
        55 + row * 105;

    return {
        x: columnX,
        y: rowY
    };
}


function createGraph(
    transactions,
    walletAddress,
    walletPositions
) {
    const wallet =
        walletAddress?.toLowerCase();

    const chronologicalTransactions =
        [...transactions]
            .sort(
                (left, right) =>
                    new Date(
                        left.streamedAt ||
                        left.createdAt ||
                        left.timestamp ||
                        0
                    ).getTime() -
                    new Date(
                        right.streamedAt ||
                        right.createdAt ||
                        right.timestamp ||
                        0
                    ).getTime()
            )
            .slice(-30);


    const nodes = [];
    const edges = [];

    const nodeIds = new Set();
    const walletRisk = new Map();


    const receiverWallets =
        new Set(
            chronologicalTransactions
                .map(
                    transaction =>
                        String(
                            transaction.receiver || ""
                        ).toLowerCase()
                )
                .filter(Boolean)
        );


    /*
     * First pass:
     *
     * Determine the strongest risk level for
     * every wallet appearing in the visible feed.
     */
    chronologicalTransactions.forEach(
        transaction => {
            const isReplay =
                transaction.source ===
                "QUANTUMSHIELD_HISTORICAL_REPLAY";

            const classification =
                isReplay
                    ? "NORMAL"
                    : getTransactionClassification(
                        transaction
                    );

            mergeWalletRisk(
                walletRisk,
                transaction.sender,
                classification
            );

            mergeWalletRisk(
                walletRisk,
                transaction.receiver,
                classification
            );
        }
    );


    /*
     * Add a wallet node only once.
     *
     * The important change here is that the position
     * is assigned according to whether the wallet is
     * primarily a sender or receiver.
     */
    function addWallet(address) {
        const id =
            String(address || "").toLowerCase();

        if (!id) {
            return null;
        }


        if (!nodeIds.has(id)) {
            nodeIds.add(id);

            const isOwner =
                id === wallet;

            const isReceiver =
                receiverWallets.has(id);

            const classification =
                walletRisk.get(id) || "NORMAL";

            const riskClass =
                getNodeRiskClass(
                    classification
                );


            /*
             * Keep the same position once assigned.
             *
             * This prevents the node from jumping
             * around whenever a new transaction arrives.
             */
            if (!walletPositions.has(id)) {
                const senderCount =
                    Array.from(
                        walletPositions.values()
                    ).filter(
                        position =>
                            position.column === "sender"
                    ).length;

                const receiverCount =
                    Array.from(
                        walletPositions.values()
                    ).filter(
                        position =>
                            position.column === "receiver"
                    ).length;


                const isReceiverColumn =
                    isReceiver &&
                    !isOwner;

                const position =
                    getWalletPosition(
                        isReceiverColumn
                            ? receiverCount
                            : senderCount,
                        isReceiverColumn
                    );


                walletPositions.set(
                    id,
                    {
                        ...position,
                        column:
                            isReceiverColumn
                                ? "receiver"
                                : "sender"
                    }
                );
            }


            const storedPosition =
                walletPositions.get(id);


            nodes.push({
                id,

                position: {
                    x: storedPosition.x,
                    y: storedPosition.y
                },

                width: 154,
                height: 51,

                sourcePosition:
                    Position.Right,

                targetPosition:
                    Position.Left,

                className: [
                    "wallet-movement-node",
                    riskClass,

                    isOwner
                        ? "wallet-movement-node-owner"
                        : "",

                    isReceiver
                        ? "wallet-movement-node-receiver"
                        : ""

                ]
                    .filter(Boolean)
                    .join(" "),

                style: {
                    width: 154,
                    padding: 0
                },

                data: {
                    label: (
                        <div className="wallet-movement-node-content">

                            <span>
                                {isOwner
                                    ? "YOUR WALLET"
                                    : isReceiver
                                        ? "RECEIVER"
                                        : "SENDER"}
                            </span>

                            <code>
                                {shortenAddress(address)}
                            </code>

                        </div>
                    ),

                    risk: classification
                }
            });
        }


        return id;
    }


    /*
     * Build transaction edges.
     *
     * IMPORTANT:
     *
     * source = sender
     * target = receiver
     *
     * Therefore React Flow draws:
     *
     * SENDER ───────────────> RECEIVER
     *
     * because sender nodes use the RIGHT handle and
     * receiver nodes use the LEFT handle.
     */
    chronologicalTransactions.forEach(
        (transaction, index) => {

            const source =
                addWallet(
                    transaction.sender
                );

            const target =
                addWallet(
                    transaction.receiver
                );


            if (!source || !target) {
                return;
            }


            const isQuantumShieldReplay =
                transaction.source ===
                "QUANTUMSHIELD_HISTORICAL_REPLAY";


            const classification =
                isQuantumShieldReplay
                    ? "NORMAL"
                    : getTransactionClassification(
                        transaction
                    );


            const color =
                isQuantumShieldReplay
                    ? "#39936d"
                    : getTransactionRiskColor(
                        classification
                    );


            const edgeLabel =
                isQuantumShieldReplay
                    ? "HISTORICAL REPLAY"
                    : classification === "MALICIOUS"
                        ? "HIGH RISK"
                        : classification === "SUSPICIOUS"
                            ? "MEDIUM RISK"
                            : "LOW RISK";


            const isLatest =
                index ===
                chronologicalTransactions.length - 1;


            const transactionId =
                String(
                    transaction.transactionId ||
                    transaction._id ||
                    `movement-${index}`
                );


            /*
             * Small deterministic offset for multiple
             * transactions between the same wallets.
             *
             * This prevents several lines from sitting
             * exactly on top of each other.
             */
            const duplicateOffset =
                index % 3;


            edges.push({
                id:
                    `transaction-edge-${transactionId}-${index}`,

                source,

                target,

                sourceHandle: null,

                targetHandle: null,

                /*
                 * SmoothStep keeps the transaction path
                 * visually attached to the two nodes.
                 */
                type: "smoothstep",

                animated: isLatest,

                className: [
                    "wallet-transaction-edge",

                    classification === "MALICIOUS"
                        ? "edge-danger"
                        : classification === "SUSPICIOUS"
                            ? "edge-suspicious"
                            : "edge-normal",

                    isLatest
                        ? "edge-live"
                        : ""
                ]
                    .filter(Boolean)
                    .join(" "),

                label: edgeLabel,

                labelStyle: {
                    fill: color,
                    fontSize: 9,
                    fontWeight: 800
                },

                labelBgStyle: {
                    fill: "#ffffff",
                    fillOpacity: 0.96
                },

                labelBgPadding: [5, 3],

                /*
                 * This slightly changes the routing of
                 * repeated transactions so that multiple
                 * transfers remain distinguishable.
                 */
                pathOptions: {
                    offset:
                        18 +
                        duplicateOffset * 8,

                    borderRadius: 12
                },

                style: {
                    stroke: color,

                    strokeWidth:
                        isLatest
                            ? 3
                            : 2
                },

                markerEnd: {
                    type:
                        MarkerType.ArrowClosed,

                    color
                },

                data: {
                    transactionId,
                    classification,
                    live: isLatest
                }
            });
        }
    );


    return {
        nodes,
        edges
    };
}


function getTransactionKey(transaction) {
    return String(
        transaction.transactionId ||
        transaction._id ||
        [
            transaction.source || "",
            transaction.sender || "",
            transaction.receiver || "",
            transaction.amount || "",
            transaction.streamedAt ||
            transaction.createdAt ||
            transaction.timestamp ||
            ""
        ].join(":")
    );
}


function TransactionActivity({
    transactions = [],
    walletAddress,
    streamAsReceived = false
}) {

    const [
        revealedTransactions,
        setRevealedTransactions
    ] = useState([]);


    const queuedTransactions =
        useRef([]);


    const seenTransactionKeys =
        useRef(new Set());


    const walletPositions =
        useRef(new Map());


    const streamTimer =
        useRef(null);


    const {
        setGraphData
    } = useTransactions();


    useEffect(() => {

        if (!streamAsReceived) {
            return undefined;
        }


        transactions.forEach(
            transaction => {

                const key =
                    getTransactionKey(
                        transaction
                    );


                if (
                    seenTransactionKeys.current
                        .has(key)
                ) {
                    return;
                }


                seenTransactionKeys.current.add(
                    key
                );


                queuedTransactions.current.push(
                    transaction
                );


                if (
                    seenTransactionKeys.current
                        .size > 500
                ) {

                    const oldestKey =
                        seenTransactionKeys.current
                            .values()
                            .next()
                            .value;


                    seenTransactionKeys.current.delete(
                        oldestKey
                    );
                }
            }
        );


        if (
            streamTimer.current !== null ||
            queuedTransactions.current.length === 0
        ) {
            return undefined;
        }


        const revealNextTransaction =
            () => {

                const nextTransaction =
                    queuedTransactions.current.shift();


                if (nextTransaction) {

                    setRevealedTransactions(
                        current => [
                            ...current,
                            nextTransaction
                        ].slice(-30)
                    );
                }


                if (
                    queuedTransactions.current.length > 0
                ) {

                    streamTimer.current =
                        window.setTimeout(
                            revealNextTransaction,
                            900
                        );

                } else {

                    streamTimer.current =
                        null;
                }
            };


        /*
         * First transaction appears quickly.
         */
        streamTimer.current =
            window.setTimeout(
                revealNextTransaction,
                250
            );


        return undefined;

    }, [
        streamAsReceived,
        transactions
    ]);


    useEffect(
        () => () => {

            if (
                streamTimer.current !== null
            ) {
                window.clearTimeout(
                    streamTimer.current
                );

                streamTimer.current =
                    null;
            }
        },
        []
    );


    const displayedTransactions =
        streamAsReceived
            ? revealedTransactions
            : transactions;


    const graph =
        useMemo(
            () =>
                createGraph(
                    displayedTransactions,
                    walletAddress,
                    walletPositions.current
                ),
            [
                displayedTransactions,
                walletAddress
            ]
        );


    useEffect(() => {

        setGraphData(graph);

    }, [
        graph,
        setGraphData
    ]);


    return (
        <WalletGraph />
    );
}


export default TransactionActivity;
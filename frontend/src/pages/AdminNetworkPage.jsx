import {
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";

import {
    Background,
    Controls,
    ReactFlow,
    useEdgesState,
    useNodesState
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import {
    Activity,
    Clock3,
    Network,
    RefreshCw,
    Search,
    ShieldAlert,
    ShieldCheck,
    Wallet,
    X,
    ArrowRight,
    ReceiptText
} from "lucide-react";

import adminService
    from "../services/adminService";

import WalletNetworkNode
    from "../components/admin/WalletNetworkNode";


const nodeTypes = {
    walletNode: WalletNetworkNode
};


const FILTERS = [
    {
        value: "ALL",
        label: "All"
    },
    {
        value: "ACTIVE",
        label: "Active"
    },
    {
        value: "PENDING_REVIEW",
        label: "Under Review"
    },
    {
        value: "REVIEW_APPROVED",
        label: "Reviewed"
    },
    {
        value: "BLOCKED",
        label: "Blocked"
    }
];


function shortenAddress(address) {

    if (!address) {
        return "Unknown";
    }

    return `${address.slice(0, 8)}...${address.slice(-6)}`;
}


function getNodeClass(securityState) {

    switch (securityState) {

        case "BLOCKED":
            return "blocked";

        case "PENDING_REVIEW":
            return "review";

        case "REVIEW_APPROVED":
            return "reviewed";

        default:
            return "active";
    }
}


function getEdgeClass(securityState) {

    switch (securityState) {

        case "HIGH_RISK":
        case "ADMIN_REJECTED":
            return "network-edge-danger";

        case "PENDING_REVIEW":
            return "network-edge-review";

        case "ADMIN_APPROVED":
            return "network-edge-approved";

        default:
            return "network-edge-normal";
    }
}


/**
 * =====================================================
 * Relationship-Aware Layout
 * =====================================================
 *
 * The most connected wallet is placed in the centre.
 * Remaining wallets are arranged around it.
 *
 * This is considerably cleaner than the previous
 * square grid for a security-network visualization.
 */
function createGraphNodes(
    rawNodes = [],
    rawEdges = []
) {

    if (!rawNodes.length) {
        return [];
    }


    const connectionCounts =
        new Map();


    rawNodes.forEach(node => {

        connectionCounts.set(
            node.id,
            0
        );

    });


    rawEdges.forEach(edge => {

        if (
            connectionCounts.has(
                edge.source
            )
        ) {

            connectionCounts.set(
                edge.source,
                connectionCounts.get(
                    edge.source
                ) + 1
            );

        }


        if (
            connectionCounts.has(
                edge.target
            )
        ) {

            connectionCounts.set(
                edge.target,
                connectionCounts.get(
                    edge.target
                ) + 1
            );

        }

    });


    const ordered =
        [...rawNodes].sort(
            (a, b) => {

                const connectionsA =
                    connectionCounts.get(
                        a.id
                    ) || 0;

                const connectionsB =
                    connectionCounts.get(
                        b.id
                    ) || 0;

                return (
                    connectionsB -
                    connectionsA
                );

            }
        );


    const centerNode =
        ordered[0];


    const remainingNodes =
        ordered.slice(1);


    const graphNodes = [

        {
            id: centerNode.id,

            type: "walletNode",

            position: {
                x: 0,
                y: 0
            },

            data: {
                ...centerNode,
                networkCenter: true
            }
        }

    ];


    if (!remainingNodes.length) {
        return graphNodes;
    }


    /*
     * Increase radius gradually as wallet count grows.
     */
    const radius =
        Math.max(
            320,
            remainingNodes.length * 42
        );


    remainingNodes.forEach(
        (node, index) => {

            const angle =
                (
                    Math.PI * 2 *
                    index
                ) /
                remainingNodes.length;


            const x =
                Math.cos(angle) *
                radius;


            const y =
                Math.sin(angle) *
                radius *
                0.72;


            graphNodes.push({

                id: node.id,

                type: "walletNode",

                position: {
                    x,
                    y
                },

                data: {
                    ...node,
                    networkCenter: false
                }

            });

        }
    );


    return graphNodes;

}


function createGraphEdges(edges = []) {

    return edges.map(
        (edge, index) => ({

            id:
                edge.id ||
                `edge-${index}`,

            source:
                edge.source,

            target:
                edge.target,

            type: "default",

            animated:
                edge.securityState ===
                "PENDING_REVIEW",

            className:
                getEdgeClass(
                    edge.securityState
                ),

            label:
                edge.transactionCount > 1
                    ? `${edge.transactionCount} tx`
                    : `${edge.totalAmount ?? 0} ETH`,

            labelStyle: {
                fontSize: 10,
                fontWeight: 700
            },

            labelBgPadding: [
                6,
                4
            ],

            labelBgBorderRadius: 6,

            data: {
                ...edge
            }

        })
    );

}


function AdminNetworkPage() {

    const [
        networkData,
        setNetworkData
    ] = useState(null);


    const [
        nodes,
        setNodes,
        onNodesChange
    ] = useNodesState([]);


    const [
        edges,
        setEdges,
        onEdgesChange
    ] = useEdgesState([]);


    const [
        loading,
        setLoading
    ] = useState(true);


    const [
        error,
        setError
    ] = useState("");


    const [
        filter,
        setFilter
    ] = useState("ALL");


    const [
        search,
        setSearch
    ] = useState("");


    const [
        selectedWallet,
        setSelectedWallet
    ] = useState(null);


    const [
        selectedRelationship,
        setSelectedRelationship
    ] = useState(null);


    const loadNetwork =
        useCallback(
            async () => {

                try {

                    setLoading(true);
                    setError("");


                    const response =
                        await adminService
                            .getWalletNetwork();


                    const data =
                        response?.data ||
                        response;


                    const rawNodes =
                        data?.nodes || [];


                    const rawEdges =
                        data?.edges || [];


                    setNetworkData(
                        data
                    );


                    setNodes(
                        createGraphNodes(
                            rawNodes,
                            rawEdges
                        )
                    );


                    setEdges(
                        createGraphEdges(
                            rawEdges
                        )
                    );


                    setSelectedWallet(
                        null
                    );


                    setSelectedRelationship(
                        null
                    );

                }
                catch (error) {

                    console.error(
                        "Wallet network error:",
                        error
                    );


                    setError(
                        error.response
                            ?.data
                            ?.message ||
                        "Unable to load wallet network."
                    );

                }
                finally {

                    setLoading(false);

                }

            },
            [
                setNodes,
                setEdges
            ]
        );


    useEffect(() => {

        loadNetwork();

    }, [loadNetwork]);


    /**
     * =====================================================
     * Visible Wallets
     * =====================================================
     */
    const visibleNodeIds =
        useMemo(
            () => {

                const query =
                    search
                        .trim()
                        .toLowerCase();


                return new Set(

                    nodes
                        .filter(
                            node => {

                                const matchesFilter =
                                    filter === "ALL" ||
                                    node.data
                                        .securityState ===
                                    filter;


                                if (!matchesFilter) {
                                    return false;
                                }


                                if (!query) {
                                    return true;
                                }


                                const label =
                                    node.data
                                        .label
                                        ?.toLowerCase() ||
                                    "";


                                const address =
                                    node.data
                                        .walletAddress
                                        ?.toLowerCase() ||
                                    "";


                                const ownerName =
                                    node.data
                                        .owner
                                        ?.fullName
                                        ?.toLowerCase() ||
                                    "";


                                const ownerEmail =
                                    node.data
                                        .owner
                                        ?.email
                                        ?.toLowerCase() ||
                                    "";


                                return (
                                    label.includes(
                                        query
                                    ) ||
                                    address.includes(
                                        query
                                    ) ||
                                    ownerName.includes(
                                        query
                                    ) ||
                                    ownerEmail.includes(
                                        query
                                    )
                                );

                            }
                        )
                        .map(
                            node =>
                                node.id
                        )

                );

            },
            [
                nodes,
                filter,
                search
            ]
        );


    const filteredNodes =
        useMemo(
            () =>
                nodes.filter(
                    node =>
                        visibleNodeIds.has(
                            node.id
                        )
                ),
            [
                nodes,
                visibleNodeIds
            ]
        );


    const filteredEdges =
        useMemo(
            () =>
                edges.filter(
                    edge =>
                        visibleNodeIds.has(
                            edge.source
                        ) &&
                        visibleNodeIds.has(
                            edge.target
                        )
                ),
            [
                edges,
                visibleNodeIds
            ]
        );


    /**
     * =====================================================
     * Selected Wallet Neighbourhood
     * =====================================================
     */
    const highlightedNodeIds =
        useMemo(
            () => {

                if (!selectedWallet) {
                    return null;
                }


                const ids =
                    new Set([
                        selectedWallet.id ||
                        selectedWallet.walletAddress
                    ]);


                edges.forEach(edge => {

                    if (
                        edge.source ===
                        selectedWallet.walletAddress
                    ) {

                        ids.add(
                            edge.target
                        );

                    }


                    if (
                        edge.target ===
                        selectedWallet.walletAddress
                    ) {

                        ids.add(
                            edge.source
                        );

                    }

                });


                return ids;

            },
            [
                selectedWallet,
                edges
            ]
        );


    const displayNodes =
        useMemo(
            () =>
                filteredNodes.map(
                    node => ({

                        ...node,

                        className:
                            highlightedNodeIds &&
                            !highlightedNodeIds.has(
                                node.id
                            )
                                ? "network-node-dimmed"
                                : ""

                    })
                ),
            [
                filteredNodes,
                highlightedNodeIds
            ]
        );


    const displayEdges =
        useMemo(
            () =>
                filteredEdges.map(
                    edge => {

                        if (!selectedWallet) {
                            return edge;
                        }


                        const selectedAddress =
                            selectedWallet
                                .walletAddress;


                        const connected =
                            edge.source ===
                                selectedAddress ||
                            edge.target ===
                                selectedAddress;


                        return {

                            ...edge,

                            className:
                                connected
                                    ? `${edge.className} network-edge-highlighted`
                                    : `${edge.className} network-edge-dimmed`

                        };

                    }
                ),
            [
                filteredEdges,
                selectedWallet
            ]
        );


    function handleNodeClick(
        event,
        node
    ) {

        setSelectedRelationship(
            null
        );


        setSelectedWallet(
            node.data
        );

    }


    function handleEdgeClick(
        event,
        edge
    ) {

        setSelectedWallet(
            null
        );


        setSelectedRelationship(
            edge.data
        );

    }


    function closeInspector() {

        setSelectedWallet(
            null
        );


        setSelectedRelationship(
            null
        );

    }


    const stats =
        networkData?.stats || {};


    return (

        <div className="admin-page admin-network-page">

            <div className="admin-page-heading">

                <div>

                    <span className="admin-section-kicker">
                        SECURITY INTELLIGENCE
                    </span>

                    <h1>
                        Registered Wallet Network
                    </h1>

                    <p>
                        Monitor registered application
                        wallets, transaction relationships
                        and AI security states.
                    </p>

                </div>


                <button
                    type="button"
                    className="admin-secondary-button"
                    onClick={loadNetwork}
                    disabled={loading}
                >

                    <RefreshCw
                        size={15}
                        className={
                            loading
                                ? "network-spin"
                                : ""
                        }
                    />

                    Refresh

                </button>

            </div>


            <div className="network-stat-grid">

                <NetworkStatCard
                    icon={<Wallet size={18} />}
                    label="Registered"
                    value={
                        stats.totalWallets ??
                        0
                    }
                />


                <NetworkStatCard
                    icon={<ShieldCheck size={18} />}
                    label="Active"
                    value={
                        stats.activeWallets ??
                        0
                    }
                    className="active"
                />


                <NetworkStatCard
                    icon={<Clock3 size={18} />}
                    label="Under Review"
                    value={
                        stats.pendingReviewWallets ??
                        0
                    }
                    className="review"
                />


                <NetworkStatCard
                    icon={<ShieldAlert size={18} />}
                    label="Blocked"
                    value={
                        stats.blockedWallets ??
                        0
                    }
                    className="blocked"
                />


                <NetworkStatCard
                    icon={<Network size={18} />}
                    label="Connections"
                    value={
                        stats.totalConnections ??
                        0
                    }
                />

            </div>


            <section className="wallet-network-section">

                <div className="wallet-network-toolbar">

                    <div className="network-toolbar-left">

                        <div className="network-search">

                            <Search size={16} />

                            <input
                                type="text"
                                value={search}
                                onChange={
                                    event =>
                                        setSearch(
                                            event.target
                                                .value
                                        )
                                }
                                placeholder="Search wallet or owner..."
                            />

                        </div>


                        <div className="network-filters">

                            {
                                FILTERS.map(
                                    item => (

                                        <button
                                            key={
                                                item.value
                                            }
                                            type="button"
                                            className={
                                                filter ===
                                                item.value
                                                    ? "active"
                                                    : ""
                                            }
                                            onClick={() =>
                                                setFilter(
                                                    item.value
                                                )
                                            }
                                        >

                                            {
                                                item.label
                                            }

                                        </button>

                                    )
                                )
                            }

                        </div>

                    </div>


                    <div className="network-legend">

                        <span>
                            <i className="legend-dot active" />
                            Active
                        </span>

                        <span>
                            <i className="legend-dot reviewed" />
                            Reviewed
                        </span>

                        <span>
                            <i className="legend-dot review" />
                            Review
                        </span>

                        <span>
                            <i className="legend-dot blocked" />
                            Blocked
                        </span>

                    </div>

                </div>


                {
                    error && (

                        <div className="admin-error-state">
                            {error}
                        </div>

                    )
                }


                <div className="wallet-network-workspace">

                    <div className="wallet-network-canvas">

                        {
                            loading
                                ? (

                                    <NetworkLoading />

                                )
                                : displayNodes.length === 0
                                    ? (

                                        <div className="network-loading">

                                            <Network
                                                size={28}
                                            />

                                            <strong>
                                                No registered wallets found
                                            </strong>

                                            <span>
                                                No wallets match the current search or filter.
                                            </span>

                                        </div>

                                    )
                                    : (

                                        <ReactFlow
                                            nodes={
                                                displayNodes
                                            }
                                            edges={
                                                displayEdges
                                            }
                                            nodeTypes={
                                                nodeTypes
                                            }
                                            onNodesChange={
                                                onNodesChange
                                            }
                                            onEdgesChange={
                                                onEdgesChange
                                            }
                                            onNodeClick={
                                                handleNodeClick
                                            }
                                            onEdgeClick={
                                                handleEdgeClick
                                            }
                                            fitView
                                            fitViewOptions={{
                                                padding: 0.35,
                                                minZoom: 0.55,
                                                maxZoom: 1
                                            }}
                                            minZoom={0.35}
                                            maxZoom={1.6}
                                            nodesConnectable={
                                                false
                                            }
                                            nodesDraggable
                                            elementsSelectable
                                        >

                                            <Background
                                                gap={28}
                                                size={1}
                                            />

                                            <Controls
                                                showInteractive={
                                                    false
                                                }
                                            />

                                        </ReactFlow>

                                    )
                        }

                    </div>


                    {
                        (
                            selectedWallet ||
                            selectedRelationship
                        ) && (

                            <aside className="network-inspector">

                                <button
                                    type="button"
                                    className="network-inspector-close"
                                    onClick={
                                        closeInspector
                                    }
                                    aria-label="Close inspector"
                                >

                                    <X size={17} />

                                </button>


                                {
                                    selectedWallet
                                        ? (

                                            <WalletInspector
                                                wallet={
                                                    selectedWallet
                                                }
                                            />

                                        )
                                        : (

                                            <RelationshipInspector
                                                relationship={
                                                    selectedRelationship
                                                }
                                            />

                                        )
                                }

                            </aside>

                        )
                    }

                </div>

            </section>

        </div>

    );

}


function NetworkStatCard({
    icon,
    label,
    value,
    className = ""
}) {

    return (

        <div
            className={
                `network-stat-card ${className}`
            }
        >

            <div className="network-stat-icon">
                {icon}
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


function NetworkLoading() {

    return (

        <div className="network-loading">

            <Activity
                size={26}
                className="network-spin"
            />

            <strong>
                Building registered wallet network
            </strong>

            <span>
                Analysing transaction relationships...
            </span>

        </div>

    );

}


function WalletInspector({
    wallet
}) {

    const stateClass =
        getNodeClass(
            wallet.securityState
        );


    return (

        <div>

            <span className="admin-section-kicker">
                SELECTED WALLET
            </span>


            <div className="network-inspector-heading">

                <div
                    className={
                        `network-inspector-wallet-icon ${stateClass}`
                    }
                >

                    <Wallet size={21} />

                </div>


                <div>

                    <h2>
                        {wallet.label}
                    </h2>

                    <span>
                        {
                            shortenAddress(
                                wallet.walletAddress
                            )
                        }
                    </span>

                </div>

            </div>


            <div
                className={
                    `network-wallet-state ${stateClass}`
                }
            >

                {
                    wallet.securityState
                        ?.replaceAll(
                            "_",
                            " "
                        )
                }

            </div>


            {
                wallet.owner && (

                    <div className="network-owner-card">

                        <span>
                            Account Owner
                        </span>

                        <strong>
                            {
                                wallet.owner
                                    .fullName
                            }
                        </strong>

                        <small>
                            {
                                wallet.owner
                                    .email
                            }
                        </small>

                    </div>

                )
            }


            <div className="network-inspector-list">

                <InspectorRow
                    label="Risk Score"
                    value={
                        `${wallet.averageRiskScore ?? 0} / 1000`
                    }
                />

                <InspectorRow
                    label="Transactions"
                    value={
                        wallet.transactionCount ??
                        0
                    }
                />

                <InspectorRow
                    label="Connections"
                    value={
                        wallet.connectionCount ??
                        0
                    }
                />

                <InspectorRow
                    label="Approved"
                    value={
                        wallet.approvedTransactions ??
                        0
                    }
                />

                <InspectorRow
                    label="Pending Reviews"
                    value={
                        wallet.pendingReviews ??
                        0
                    }
                />

                <InspectorRow
                    label="Rejected"
                    value={
                        wallet.rejectedTransactions ??
                        0
                    }
                />

            </div>


            <div className="network-address-box">

                <span>
                    Wallet Address
                </span>

                <code>
                    {wallet.walletAddress}
                </code>

            </div>

        </div>

    );

}


function RelationshipInspector({
    relationship
}) {

    return (

        <div>

            <span className="admin-section-kicker">
                TRANSACTION RELATIONSHIP
            </span>


            <div className="network-relationship-title">

                <ReceiptText size={21} />

                <h2>
                    Wallet Connection
                </h2>

            </div>


            <div className="network-route-display">

                <div>

                    <span>
                        Sender
                    </span>

                    <strong>
                        {
                            shortenAddress(
                                relationship.source
                            )
                        }
                    </strong>

                </div>


                <ArrowRight size={17} />


                <div>

                    <span>
                        Receiver
                    </span>

                    <strong>
                        {
                            shortenAddress(
                                relationship.target
                            )
                        }
                    </strong>

                </div>

            </div>


            <div className="network-inspector-list">

                <InspectorRow
                    label="Transactions"
                    value={
                        relationship
                            .transactionCount ??
                        0
                    }
                />

                <InspectorRow
                    label="Total Amount"
                    value={
                        `${relationship.totalAmount ?? 0} ETH`
                    }
                />

                <InspectorRow
                    label="Approved"
                    value={
                        relationship
                            .approvedCount ??
                        0
                    }
                />

                <InspectorRow
                    label="Pending Review"
                    value={
                        relationship
                            .pendingReviewCount ??
                        0
                    }
                />

                <InspectorRow
                    label="Rejected"
                    value={
                        relationship
                            .rejectedCount ??
                        0
                    }
                />

                <InspectorRow
                    label="State"
                    value={
                        relationship
                            .securityState
                            ?.replaceAll(
                                "_",
                                " "
                            ) ||
                        "NORMAL"
                    }
                />

            </div>

        </div>

    );

}


function InspectorRow({
    label,
    value
}) {

    return (

        <div>

            <span>
                {label}
            </span>

            <strong>
                {value}
            </strong>

        </div>

    );

}


export default AdminNetworkPage;
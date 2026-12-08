import {
    useEffect,
    useRef
} from "react";

import {
    Box,
    Card,
    CardContent,
    Typography
} from "@mui/material";

import {
    Background,
    Controls,
    ReactFlow,
    useNodesInitialized,
    useReactFlow
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import {
    useTransactions
} from "../../context/TransactionContext";


function InitialFitView({ nodeCount }) {

    const { fitView } =
        useReactFlow();

    const nodesInitialized =
        useNodesInitialized();

    const hasFitted =
        useRef(false);


    useEffect(() => {

        if (
            nodeCount === 0 ||
            !nodesInitialized ||
            hasFitted.current
        ) {
            return undefined;
        }

        const frame =
            window.requestAnimationFrame(() => {

                fitView({
                    padding: 0.22,
                    minZoom: 0.35,
                    maxZoom: 1.25,
                    duration: 500
                });

                hasFitted.current = true;

            });

        return () =>
            window.cancelAnimationFrame(frame);

    }, [
        fitView,
        nodeCount,
        nodesInitialized
    ]);


    return null;

}


function LegendItem({
    className,
    children
}) {

    return (
        <span className="wallet-network-legend-item">
            <i className={`wallet-network-legend-dot ${className}`} />
            {children}
        </span>
    );

}


export default function WalletGraph() {

    const { graphData } =
        useTransactions();


    return (
        <Card
            className="wallet-network-card"
            sx={{
                width: "100%",
                height: {
                    xs: 430,
                    sm: 520
                },
                color: "#172033",
                background: "#ffffff",
                border: "1px solid #e3e8ef",
                borderRadius: "12px",
                boxShadow:
                    "0 3px 14px rgba(15, 23, 42, 0.035)"
            }}
        >
            <CardContent
                sx={{
                    boxSizing: "border-box",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    p: 2,
                    "&:last-child": {
                        pb: 2
                    }
                }}
            >
                <div className="wallet-network-card-heading">
                    <div>
                        <span className="wallet-network-kicker">
                            LIVE NETWORK
                        </span>

                        <Typography
                            variant="h6"
                            sx={{
                                color: "#202b3c",
                                fontWeight: 750,
                                fontSize: 16,
                                lineHeight: 1.2,
                                mb: 0.4
                            }}
                        >
                            Live Wallet Network
                        </Typography>

                        <Typography
                            sx={{
                                color: "#7b8798",
                                fontSize: 11,
                                lineHeight: 1.45
                            }}
                        >
                            Transactions travel from sender to receiver in real time.
                        </Typography>
                    </div>

                    <span className="wallet-network-live-pill">
                        <i /> LIVE
                    </span>
                </div>

                <Box
                    className="wallet-network-canvas"
                    sx={{
                        position: "relative",
                        flex: 1,
                        minHeight: 0,
                        borderRadius: "10px",
                        overflow: "hidden",
                        mt: 1.5,
                        background: "#f8fafc"
                    }}
                >
                    {
                        graphData?.nodes?.length > 0
                            ? (
                                <ReactFlow
                                    nodes={graphData.nodes}
                                    edges={graphData.edges}
                                    fitView
                                    fitViewOptions={{
                                        padding: 0.22
                                    }}
                                    nodesDraggable={false}
                                    nodesConnectable={false}
                                    elementsSelectable={false}
                                    proOptions={{
                                        hideAttribution: true
                                    }}
                                >
                                    <InitialFitView
                                        nodeCount={
                                            graphData.nodes.length
                                        }
                                    />

                                    <Background
                                        gap={28}
                                        size={1}
                                        color="#dfe6ee"
                                    />

                                    <Controls />
                                </ReactFlow>
                            )
                            : (
                                <Box
                                    className="wallet-movement-empty"
                                    sx={{
                                        height: "100%",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        flexDirection: "column",
                                        gap: 0.8
                                    }}
                                >
                                    <Typography
                                        sx={{
                                            color: "#344054",
                                            fontWeight: 750,
                                            fontSize: 13
                                        }}
                                    >
                                        Waiting for live transactions
                                    </Typography>

                                    <Typography
                                        sx={{
                                            color: "#8a95a5",
                                            fontSize: 11,
                                            textAlign: "center",
                                            maxWidth: 280
                                        }}
                                    >
                                        Wallets and transaction paths will appear as activity enters the feed.
                                    </Typography>
                                </Box>
                            )
                    }
                </Box>

                <Box
                    className="wallet-network-legend"
                    sx={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "center",
                        gap: 1.8,
                        mt: 1.3
                    }}
                >
                    <LegendItem className="normal">
                        Normal
                    </LegendItem>
                    <LegendItem className="suspicious">
                        Suspicious
                    </LegendItem>
                    <LegendItem className="danger">
                        Danger
                    </LegendItem>
                    <LegendItem className="live">
                        Active transaction
                    </LegendItem>
                </Box>
            </CardContent>
        </Card>
    );

}

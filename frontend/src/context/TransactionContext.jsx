import {
    createContext,
    useContext,
    useMemo,
    useState
} from "react";


const emptyGraphData = {
    nodes: [],
    edges: []
};

const TransactionContext =
    createContext(null);


export function TransactionProvider({
    children
}) {

    const [graphData, setGraphData] =
        useState(emptyGraphData);

    const value =
        useMemo(
            () => ({
                graphData,
                setGraphData
            }),
            [graphData]
        );

    return (
        <TransactionContext.Provider value={value}>
            {children}
        </TransactionContext.Provider>
    );

}


export function useTransactions() {

    const context =
        useContext(TransactionContext);

    if (!context) {
        throw new Error(
            "useTransactions must be used within a TransactionProvider."
        );
    }

    return context;

}

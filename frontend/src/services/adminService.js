import api from "./api";


function requireTransactionId(
    transactionId
) {

    if (
        !transactionId ||
        transactionId === "undefined" ||
        transactionId === "null"
    ) {

        throw new Error(
            "A valid transaction ID is required."
        );

    }

    return transactionId;

}


const adminService = {

    async getPendingReviews() {

        const response =
            await api.get(
                "/admin/reviews"
            );

        return response.data;

    },


    async getReviewHistory() {

        const response =
            await api.get(
                "/admin/reviews/history"
            );

        return response.data;

    },


    async getWalletNetwork() {

        const response =
            await api.get(
                "/admin/network"
            );

        return response.data;

    },

    async getRecentNetworkTransactions(limit = 30) {

        const response =
            await api.get(
                "/admin/transactions/recent",
                {
                    params: {
                        limit
                    }
                }
            );

        return response.data;

    },


    async getReviewStats() {

        const response =
            await api.get(
                "/admin/reviews/stats"
            );

        return response.data;

    },


    async getReview(
        transactionId
    ) {

        const id =
            requireTransactionId(
                transactionId
            );

        const response =
            await api.get(
                `/admin/reviews/${encodeURIComponent(id)}`
            );

        return response.data;

    },


    async approveReview(
        transactionId,
        note = ""
    ) {

        const id =
            requireTransactionId(
                transactionId
            );

        const response =
            await api.post(
                `/admin/reviews/${encodeURIComponent(id)}/approve`,
                {
                    note
                }
            );

        return response.data;

    },


    async rejectReview(
        transactionId,
        note = ""
    ) {

        const id =
            requireTransactionId(
                transactionId
            );

        const response =
            await api.post(
                `/admin/reviews/${encodeURIComponent(id)}/reject`,
                {
                    note
                }
            );

        return response.data;

    }

};


export default adminService;
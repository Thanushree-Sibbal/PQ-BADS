import apiClient from "./apiClient";

const transactionApi = {

    async create(receiver, amount) {

        const response =
            await apiClient.post(
                "/transactions",
                {
                    receiver,
                    amount: Number(amount)
                }
            );

        return response.data;
    },

    async getAll() {

        const response =
            await apiClient.get(
                "/transactions"
            );

        return response.data;
    },

    async getById(transactionId) {

        const response =
            await apiClient.get(
                `/transactions/${transactionId}`
            );

        return response.data;
    },

    async getRecent(limit = 10) {

        const response =
            await apiClient.get(
                "/transactions/recent",
                {
                    params: {
                        limit
                    }
                }
            );

        return response.data;
    },

    async getDashboardStats() {

        const response =
            await apiClient.get(
                "/transactions/dashboard"
            );

        return response.data;
    }

};

export default transactionApi;
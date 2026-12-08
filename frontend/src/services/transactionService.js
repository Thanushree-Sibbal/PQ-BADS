import api from "./api";


const transactionService = {

    async createTransaction(data) {

        const response =
            await api.post(
                "/transactions",
                data
            );

        return response.data;

    },


    async getTransactions() {

        const response =
            await api.get(
                "/transactions"
            );

        return response.data;

    },


    async getTransaction(id) {

        const response =
            await api.get(
                `/transactions/${id}`
            );

        return response.data;

    },


    async getDashboardStats() {

        const response =
            await api.get(
                "/transactions/dashboard"
            );

        return response.data;

    },


    async getRecentTransactions(
        limit = 5
    ) {

        const response =
            await api.get(
                "/transactions/recent",
                {
                    params: {
                        limit
                    }
                }
            );

        return response.data;

    }

};


export default transactionService;
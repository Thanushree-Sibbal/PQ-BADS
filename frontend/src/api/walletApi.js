import apiClient from "./apiClient";

const walletApi = {

    async getWallets() {

        const response =
            await apiClient.get(
                "/wallets"
            );

        return response.data;
    },

    async getWallet(address) {

        const response =
            await apiClient.get(
                `/wallets/${address}`
            );

        return response.data;
    },

    async createWallet(nickname = "Primary Wallet") {

        const response =
            await apiClient.post(
                "/wallets",
                {
                    nickname
                }
            );

        return response.data;
    },

    async deleteWallet(address) {

        const response =
            await apiClient.delete(
                `/wallets/${address}`
            );

        return response.data;
    }

};

export default walletApi;
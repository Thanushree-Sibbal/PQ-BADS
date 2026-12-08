import api from "./api";


const walletService = {

    async getWallets() {

        const response =
            await api.get(
                "/wallets"
            );

        return response.data;

    },

    async searchRecipients(search) {

        const response =
            await api.get(
                "/wallets/recipients",
                {
                    params: {
                        search
                    }
                }
            );

        return response.data;

    },


    async getWallet(address) {

        const response =
            await api.get(
                `/wallets/${address}`
            );

        return response.data;

    },


    async createWallet(
        nickname = "Primary Wallet"
    ) {

        const response =
            await api.post(
                "/wallets",
                {
                    nickname
                }
            );

        return response.data;

    },


    async deleteWallet(address) {

        const response =
            await api.delete(
                `/wallets/${address}`
            );

        return response.data;

    }

};


export default walletService;
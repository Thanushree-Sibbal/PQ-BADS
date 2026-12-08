import apiClient from "./apiClient";

const authApi = {

    async login(email, password) {

        const response =
            await apiClient.post(
                "/auth/login",
                {
                    email,
                    password
                }
            );

        return response.data;
    },

    async register(data) {

        const response =
            await apiClient.post(
                "/auth/register",
                data
            );

        return response.data;
    },

    async profile() {

        const response =
            await apiClient.get(
                "/auth/profile"
            );

        return response.data;
    }

};

export default authApi;
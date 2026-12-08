import api from "./api";


const authService = {

    /**
     * Register new user.
     */
    async register(data) {

        const response =
            await api.post(
                "/auth/register",
                data,
                {
                    timeout: 120000
                }
            );

        return response.data;

    },


    /**
     * Login.
     */
    async login(email, password) {

        const response =
            await api.post(
                "/auth/login",
                {
                    email,
                    password
                }
            );

        return response.data;

    },


    /**
     * Current authenticated user.
     */
    async getProfile() {

        const response =
            await api.get(
                "/auth/profile"
            );

        return response.data;

    }

};


export default authService;
import axios from "axios";


const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:5000/api/v1";


const api = axios.create({

    baseURL: API_BASE_URL,

    timeout: 30000,

    headers: {
        "Content-Type": "application/json"
    }

});


/**
 * Attach JWT automatically to every authenticated request.
 */
api.interceptors.request.use(

    (config) => {

        const token =
            localStorage.getItem("pq_token");

        if (token) {

            config.headers.Authorization =
                `Bearer ${token}`;

        }

        return config;

    },

    (error) => Promise.reject(error)

);


/**
 * Handle common API errors.
 */
api.interceptors.response.use(

    (response) => response,

    (error) => {

        /*
         * Only clear authentication for an actual
         * authentication failure.
         *
         * AI Oracle transaction blocks use 403,
         * so we MUST NOT log the user out for them.
         */
        if (error.response?.status === 401) {

            localStorage.removeItem("pq_token");
            localStorage.removeItem("pq_user");

            const path =
                window.location.pathname;

            if (
                path !== "/login" &&
                path !== "/register"
            ) {

                window.location.href = "/login";

            }

        }

        return Promise.reject(error);

    }

);


export default api;
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState
} from "react";

import authService
    from "../services/authService";


const AuthContext =
    createContext(null);


function readStoredUser() {

    try {

        const stored =
            localStorage.getItem(
                "pq_user"
            );

        return stored
            ? JSON.parse(stored)
            : null;

    } catch {

        localStorage.removeItem(
            "pq_user"
        );

        return null;

    }

}


export function AuthProvider({
    children
}) {

    const [user, setUser] =
        useState(readStoredUser);

    const [loading, setLoading] =
        useState(true);


    /**
     * Save authentication result returned
     * by register/login.
     */
    const saveSession =
        useCallback((result) => {

            const token =
                result?.token;

            const authenticatedUser =
                result?.user;

            if (!token) {

                throw new Error(
                    "Authentication token was not returned by the server."
                );

            }

            localStorage.setItem(
                "pq_token",
                token
            );

            if (authenticatedUser) {

                localStorage.setItem(
                    "pq_user",
                    JSON.stringify(
                        authenticatedUser
                    )
                );

                setUser(
                    authenticatedUser
                );

            }

            return authenticatedUser;

        }, []);


    /**
     * Register.
     */
    const register =
        useCallback(
            async (formData) => {

                const response =
                    await authService.register(
                        formData
                    );

                const result =
                    response?.data;

                saveSession(result);

                return result;

            },
            [saveSession]
        );


    /**
     * Login.
     */
    const login =
        useCallback(
            async (
                email,
                password
            ) => {

                const response =
                    await authService.login(
                        email,
                        password
                    );

                const result =
                    response?.data;

                saveSession(result);

                return result;

            },
            [saveSession]
        );


    /**
     * Logout is client-side because the current
     * backend uses stateless JWT authentication.
     */
    const logout =
        useCallback(() => {

            localStorage.removeItem(
                "pq_token"
            );

            localStorage.removeItem(
                "pq_user"
            );

            setUser(null);

        }, []);


    /**
     * Refresh authenticated user from backend.
     */
    const refreshProfile =
        useCallback(async () => {

            const token =
                localStorage.getItem(
                    "pq_token"
                );

            if (!token) {

                setUser(null);

                return null;

            }

            const response =
                await authService.getProfile();

            const profile =
                response?.data;

            if (profile) {

                setUser(profile);

                localStorage.setItem(
                    "pq_user",
                    JSON.stringify(profile)
                );

            }

            return profile;

        }, []);


    /**
     * Restore session on application startup.
     */
    useEffect(() => {

        let active = true;


        async function restoreSession() {

            const token =
                localStorage.getItem(
                    "pq_token"
                );

            if (!token) {

                if (active) {

                    setUser(null);
                    setLoading(false);

                }

                return;

            }


            try {

                const response =
                    await authService.getProfile();

                const profile =
                    response?.data;

                if (!active) {
                    return;
                }

                setUser(profile);

                localStorage.setItem(
                    "pq_user",
                    JSON.stringify(profile)
                );

            } catch {

                if (!active) {
                    return;
                }

                localStorage.removeItem(
                    "pq_token"
                );

                localStorage.removeItem(
                    "pq_user"
                );

                setUser(null);

            } finally {

                if (active) {

                    setLoading(false);

                }

            }

        }


        restoreSession();


        return () => {

            active = false;

        };

    }, []);


    const value =
        useMemo(
            () => ({

                user,

                loading,

                isAuthenticated:
                    Boolean(user),

                register,

                login,

                logout,

                refreshProfile

            }),
            [
                user,
                loading,
                register,
                login,
                logout,
                refreshProfile
            ]
        );


    return (

        <AuthContext.Provider
            value={value}
        >

            {children}

        </AuthContext.Provider>

    );

}


export function useAuth() {

    const context =
        useContext(AuthContext);

    if (!context) {

        throw new Error(
            "useAuth must be used inside AuthProvider."
        );

    }

    return context;

}
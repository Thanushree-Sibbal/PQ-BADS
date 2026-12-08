import {
    Navigate
} from "react-router-dom";

import {
    useAuth
} from "../context/AuthContext";


function ProtectedRoute({
    children,
    requiredRole = null
}) {

    const {
        user,
        loading
    } = useAuth();


    if (loading) {

        return (
            <div className="route-loading">
                Loading...
            </div>
        );

    }


    if (!user) {

        return (
            <Navigate
                to="/login"
                replace
            />
        );

    }


    if (
        requiredRole &&
        user.role !== requiredRole
    ) {

        if (
            user.role === "ADMIN"
        ) {

            return (
                <Navigate
                    to="/admin"
                    replace
                />
            );

        }


        return (
            <Navigate
                to="/"
                replace
            />
        );

    }


    return children;

}


export default ProtectedRoute;
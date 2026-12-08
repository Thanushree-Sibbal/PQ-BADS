import {
    useMemo
} from "react";

import {
    useLocation,
    useNavigate
} from "react-router-dom";

import {
    LogOut,
    ShieldCheck
} from "lucide-react";

import {
    useAuth
} from "../../context/AuthContext";


const userPages = {

    "/": {
        title: "Dashboard",
        subtitle:
            "Overview of your secure payment activity"
    },

    "/send": {
        title: "Send Money",
        subtitle:
            "Transfer funds through the secure transaction pipeline"
    },

    "/transactions": {
        title: "Transactions",
        subtitle:
            "Review your payment history and Oracle decisions"
    },

    "/wallet": {
        title: "My Wallet",
        subtitle:
            "Manage your blockchain wallet"
    },

    "/security": {
        title: "Security",
        subtitle:
            "Post-quantum and AI security overview"
    }

};


const adminPages = {

    "/admin": {
        title: "Security Operations",
        subtitle:
            "Monitor AI Oracle decisions and blockchain activity"
    },

    "/admin/reviews": {
        title: "Review Queue",
        subtitle:
            "Investigate transactions escalated by the AI Oracle"
    },

    "/admin/history": {
        title: "Review History",
        subtitle:
            "Audit administrator transaction decisions"
    },

    "/admin/network": {
        title: "Wallet Network",
        subtitle:
            "Explore wallet relationships and security states"
    },

    "/admin/security": {
        title: "System Security",
        subtitle:
            "Monitor the post-quantum blockchain security layer"
    }

};


function Header() {

    const location =
        useLocation();

    const navigate =
        useNavigate();

    const {
        user,
        logout
    } = useAuth();


    const isAdmin =
        user?.role === "ADMIN";


    const page =
        useMemo(() => {

            if (
                location.pathname.startsWith(
                    "/admin/reviews/"
                )
            ) {

                return {
                    title:
                        "Transaction Investigation",
                    subtitle:
                        "Review AI risk signals and make a final decision"
                };

            }


            if (
                location.pathname.startsWith(
                    "/transactions/"
                )
            ) {

                return {
                    title:
                        "Transaction Details",
                    subtitle:
                        "Inspect blockchain and security information"
                };

            }


            const pages =
                isAdmin
                    ? adminPages
                    : userPages;


            return (
                pages[location.pathname] || {
                    title: "PQ SecurePay",
                    subtitle:
                        "Post-quantum blockchain security"
                }
            );

        }, [
            location.pathname,
            isAdmin
        ]);


    const initials =
        useMemo(() => {

            const name =
                user?.fullName?.trim();

            if (!name) {
                return "U";
            }

            return name
                .split(/\s+/)
                .slice(0, 2)
                .map(
                    part =>
                        part
                            .charAt(0)
                            .toUpperCase()
                )
                .join("");

        }, [user?.fullName]);


    function handleLogout() {

        logout();

        navigate(
            "/login",
            {
                replace: true
            }
        );

    }


    return (

        <header className="top-header">

            <div className="header-page-title">

                <h2>
                    {page.title}
                </h2>

                <p>
                    {page.subtitle}
                </p>

            </div>


            <div className="header-actions">

                <div className="header-security-status">

                    <ShieldCheck
                        size={16}
                    />

                    <span>

                        {
                            isAdmin
                                ? "Admin Session"
                                : "Secure Session"
                        }

                    </span>

                </div>


                <div className="header-user">

                    <div className="header-avatar">
                        {initials}
                    </div>


                    <div className="header-user-info">

                        <strong>
                            {
                                user?.fullName ||
                                "User"
                            }
                        </strong>

                        <span>

                            {
                                isAdmin
                                    ? "Administrator"
                                    : user?.email ||
                                      "Authenticated"
                            }

                        </span>

                    </div>

                </div>


                <button
                    type="button"
                    className="header-logout"
                    onClick={handleLogout}
                    title="Sign out"
                >

                    <LogOut
                        size={18}
                    />

                </button>

            </div>

        </header>

    );

}


export default Header;
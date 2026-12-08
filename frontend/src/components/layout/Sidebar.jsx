import {
    NavLink
} from "react-router-dom";

import {
    ClipboardCheck,
    History,
    LayoutDashboard,
    Network,
    ReceiptText,
    Send,
    ShieldCheck,
    WalletCards
} from "lucide-react";

import {
    useAuth
} from "../../context/AuthContext";


const userNavigation = [

    {
        label: "Home",
        path: "/",
        icon: LayoutDashboard,
        end: true
    },

    {
        label: "Send Money",
        path: "/send",
        icon: Send
    },

    {
        label: "Transactions",
        path: "/transactions",
        icon: ReceiptText
    },

    {
        label: "My Wallet",
        path: "/wallet",
        icon: WalletCards
    },

    {
        label: "Security",
        path: "/security",
        icon: ShieldCheck
    }

];


const adminNavigation = [

    {
        label: "Overview",
        path: "/admin",
        icon: LayoutDashboard,
        end: true
    },

    {
        label: "Review Queue",
        path: "/admin/reviews",
        icon: ClipboardCheck
    },

    {
        label: "Review History",
        path: "/admin/history",
        icon: History
    },

    {
        label: "Wallet Network",
        path: "/admin/network",
        icon: Network
    },

    {
        label: "Security",
        path: "/admin/security",
        icon: ShieldCheck
    }

];


function Sidebar() {

    const {
        user
    } = useAuth();


    const isAdmin =
        user?.role === "ADMIN";


    const navigation =
        isAdmin
            ? adminNavigation
            : userNavigation;


    return (

        <aside className="sidebar">

            <div className="sidebar-brand">

                <div className="sidebar-brand-icon">

                    <ShieldCheck
                        size={22}
                    />

                </div>


                <div>

                    <h1>
                        PQ SecurePay
                    </h1>

                    <span>

                        {
                            isAdmin
                                ? "Security Operations"
                                : "Quantum-Safe Payments"
                        }

                    </span>

                </div>

            </div>


            {
                isAdmin && (

                    <div className="sidebar-admin-badge">

                        <ShieldCheck
                            size={15}
                        />

                        Administrator Console

                    </div>

                )
            }


            <nav className="sidebar-navigation">

                <p className="sidebar-label">

                    {
                        isAdmin
                            ? "ADMINISTRATION"
                            : "MENU"
                    }

                </p>


                {
                    navigation.map(
                        ({
                            label,
                            path,
                            icon: Icon,
                            end
                        }) => (

                            <NavLink

                                key={path}

                                to={path}

                                end={end}

                                className={({
                                    isActive
                                }) =>
                                    `sidebar-link ${
                                        isActive
                                            ? "active"
                                            : ""
                                    }`
                                }

                            >

                                <Icon
                                    size={18}
                                />

                                <span>
                                    {label}
                                </span>

                            </NavLink>

                        )
                    )
                }

            </nav>


            <div className="sidebar-security">

                <div className="sidebar-security-icon">

                    <ShieldCheck
                        size={18}
                    />

                </div>


                <div>

                    <strong>
                        Protected
                    </strong>

                    <span>

                        {
                            isAdmin
                                ? "AI + Human Oversight"
                                : "PQC + AI Oracle"
                        }

                    </span>

                </div>

            </div>

        </aside>

    );

}


export default Sidebar;
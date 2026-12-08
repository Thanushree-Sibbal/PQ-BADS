import {
    BrowserRouter,
    Navigate,
    Route,
    Routes
} from "react-router-dom";

import ProtectedRoute
    from "./routes/ProtectedRoute";

import AppLayout
    from "./layouts/AppLayout";
import AdminSecurityPage
    from "./pages/AdminSecurityPage";

// ======================================================
// PUBLIC PAGES
// ======================================================

import LoginPage
    from "./pages/LoginPage";

import RegisterPage
    from "./pages/RegisterPage";


// ======================================================
// USER PAGES
// ======================================================

import DashboardPage
    from "./pages/DashboardPage";

import SendPage
    from "./pages/SendPage";

import TransactionsPage
    from "./pages/TransactionsPage";

import TransactionDetailsPage
    from "./pages/TransactionDetailsPage";

import WalletPage
    from "./pages/WalletPage";

import SecurityPage
    from "./pages/SecurityPage";


// ======================================================
// ADMIN PAGES
// ======================================================

import AdminDashboardPage
    from "./pages/AdminDashboardPage";

import AdminReviewsPage
    from "./pages/AdminReviewsPage";

import AdminReviewDetailsPage
    from "./pages/AdminReviewDetailsPage";

import AdminReviewHistoryPage
    from "./pages/AdminReviewHistoryPage";

import AdminNetworkPage
    from "./pages/AdminNetworkPage";


function App() {

    return (

        <BrowserRouter>

            <Routes>

                {/* =================================================
                    PUBLIC ROUTES
                ================================================= */}

                <Route
                    path="/login"
                    element={
                        <LoginPage />
                    }
                />

                <Route
                    path="/register"
                    element={
                        <RegisterPage />
                    }
                />


                {/* =================================================
                    USER APPLICATION
                ================================================= */}

                <Route
                    element={
                        <ProtectedRoute
                            requiredRole="USER"
                        >
                            <AppLayout />
                        </ProtectedRoute>
                    }
                >

                    <Route
                        path="/"
                        element={
                            <DashboardPage />
                        }
                    />


                    <Route
                        path="/send"
                        element={
                            <SendPage />
                        }
                    />


                    <Route
                        path="/transactions"
                        element={
                            <TransactionsPage />
                        }
                    />


                    <Route
                        path="/transactions/:id"
                        element={
                            <TransactionDetailsPage />
                        }
                    />


                    <Route
                        path="/wallet"
                        element={
                            <WalletPage />
                        }
                    />


                    <Route
                        path="/security"
                        element={
                            <SecurityPage />
                        }
                    />

                </Route>


                {/* =================================================
                    ADMIN APPLICATION
                ================================================= */}

                <Route
                    element={
                        <ProtectedRoute
                            requiredRole="ADMIN"
                        >
                            <AppLayout />
                        </ProtectedRoute>
                    }
                >

                    <Route
                        path="/admin"
                        element={
                            <AdminDashboardPage />
                        }
                    />


                    <Route
                        path="/admin/reviews"
                        element={
                            <AdminReviewsPage />
                        }
                    />


                    <Route
                        path="/admin/reviews/:transactionId"
                        element={
                            <AdminReviewDetailsPage />
                        }
                    />


                    <Route
                        path="/admin/history"
                        element={
                            <AdminReviewHistoryPage />
                        }
                    />


                    <Route
                        path="/admin/network"
                        element={
                            <AdminNetworkPage />
                        }
                    />

                    <Route
                        path="/admin/security"
                        element={
                            <ProtectedRoute
                                requiredRole="ADMIN"
                            >
                                <AdminSecurityPage />
                            </ProtectedRoute>
                        }
                    />

                </Route>


                {/* =================================================
                    UNKNOWN ROUTES
                ================================================= */}

                <Route
                    path="*"
                    element={
                        <Navigate
                            to="/"
                            replace
                        />
                    }
                />

            </Routes>

        </BrowserRouter>

    );

}


export default App;
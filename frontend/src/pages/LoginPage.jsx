import {
    useEffect,
    useState
} from "react";

import {
    Link,
    useNavigate
} from "react-router-dom";

import {
    ShieldCheck,
    Mail,
    Lock,
    Eye,
    EyeOff
} from "lucide-react";

import {
    useAuth
} from "../context/AuthContext";


function LoginPage() {

    const navigate = useNavigate();

    const {
        login,
        isAuthenticated,
        user
    } = useAuth();


    const [form, setForm] = useState({
        email: "",
        password: ""
    });

    const [showPassword, setShowPassword] =
        useState(false);

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");


    /*
     * Redirect an already authenticated user
     * according to their role.
     */
    useEffect(() => {

        if (
            !isAuthenticated ||
            !user
        ) {
            return;
        }

        if (user.role === "ADMIN") {

            navigate(
                "/admin",
                {
                    replace: true
                }
            );

            return;
        }

        navigate(
            "/",
            {
                replace: true
            }
        );

    }, [
        isAuthenticated,
        user,
        navigate
    ]);


    function handleChange(event) {

        const {
            name,
            value
        } = event.target;

        setForm(
            (previous) => ({
                ...previous,
                [name]: value
            })
        );

        if (error) {
            setError("");
        }

    }


    async function handleSubmit(event) {

        event.preventDefault();


        if (
            !form.email.trim() ||
            !form.password
        ) {

            setError(
                "Email and password are required."
            );

            return;
        }


        try {

            setLoading(true);
            setError("");


            /*
             * IMPORTANT:
             * login() should return the backend
             * login response containing the user.
             */
            const result =
                await login(
                    form.email.trim(),
                    form.password
                );


            /*
             * Prefer the user returned directly
             * from login().
             */
            const loggedInUser =
                result?.user ||
                result?.data?.user;


            if (
                loggedInUser?.role === "ADMIN"
            ) {

                navigate(
                    "/admin",
                    {
                        replace: true
                    }
                );

            }
            else {

                navigate(
                    "/",
                    {
                        replace: true
                    }
                );

            }

        }
        catch (error) {

            console.error(
                "Login error:",
                error
            );

            const message =
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Unable to sign in. Please check your credentials.";

            setError(message);

        }
        finally {

            setLoading(false);

        }

    }


    return (

        <main className="auth-page">

            <section className="auth-card">

                <div className="auth-brand">

                    <div className="auth-logo">

                        <ShieldCheck
                            size={30}
                        />

                    </div>

                    <h1>
                        PQ SecurePay
                    </h1>

                    <p>
                        Post-Quantum Secure Blockchain
                        Payment System
                    </p>

                </div>


                <div className="auth-heading">

                    <h2>
                        Welcome back
                    </h2>

                    <p>
                        Sign in to access your secure
                        payment environment.
                    </p>

                </div>


                <form
                    className="auth-form"
                    onSubmit={handleSubmit}
                >

                    <div className="form-group">

                        <label htmlFor="email">
                            Email address
                        </label>


                        <div className="auth-input">

                            <Mail
                                size={18}
                            />

                            <input
                                id="email"
                                name="email"
                                type="email"
                                value={form.email}
                                onChange={handleChange}
                                placeholder="name@example.com"
                                autoComplete="email"
                            />

                        </div>

                    </div>


                    <div className="form-group">

                        <label htmlFor="password">
                            Password
                        </label>


                        <div className="auth-input">

                            <Lock
                                size={18}
                            />

                            <input
                                id="password"
                                name="password"
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                value={form.password}
                                onChange={handleChange}
                                placeholder="Enter your password"
                                autoComplete="current-password"
                            />


                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() =>
                                    setShowPassword(
                                        previous =>
                                            !previous
                                    )
                                }
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                            >

                                {
                                    showPassword
                                        ? (
                                            <EyeOff
                                                size={18}
                                            />
                                        )
                                        : (
                                            <Eye
                                                size={18}
                                            />
                                        )
                                }

                            </button>

                        </div>

                    </div>


                    {
                        error && (

                            <div
                                className="auth-error"
                                role="alert"
                            >

                                {error}

                            </div>

                        )
                    }


                    <button
                        type="submit"
                        className="auth-submit"
                        disabled={loading}
                    >

                        {
                            loading
                                ? "Signing in..."
                                : "Sign In"
                        }

                    </button>

                </form>


                <p className="auth-switch">

                    Don't have an account?

                    {" "}

                    <Link to="/register">
                        Create account
                    </Link>

                </p>

            </section>

        </main>

    );

}


export default LoginPage;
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
    User,
    Mail,
    Lock,
    Eye,
    EyeOff
} from "lucide-react";

import {
    useAuth
} from "../context/AuthContext";


function RegisterPage() {

    const navigate = useNavigate();

    const {
        register,
        isAuthenticated
    } = useAuth();

    const [form, setForm] = useState({

        fullName: "",

        email: "",

        password: "",

        confirmPassword: ""

    });

    const [showPassword, setShowPassword] =
        useState(false);

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");


    useEffect(() => {

        if (isAuthenticated) {

            navigate("/", {
                replace: true
            });
        }

    }, [
        isAuthenticated,
        navigate
    ]);


    function handleChange(event) {

        const {
            name,
            value
        } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));

        if (error) {
            setError("");
        }
    }


    async function handleSubmit(event) {

        event.preventDefault();

        if (form.fullName.trim().length < 3) {

            setError(
                "Full name must contain at least 3 characters."
            );

            return;
        }

        if (!form.email.trim()) {

            setError(
                "Email address is required."
            );

            return;
        }

        if (form.password.length < 8) {

            setError(
                "Password must contain at least 8 characters."
            );

            return;
        }

        if (
            form.password !==
            form.confirmPassword
        ) {

            setError(
                "Passwords do not match."
            );

            return;
        }


        try {

            setLoading(true);
            setError("");

            await register({

                fullName:
                    form.fullName.trim(),

                email:
                    form.email.trim(),

                password:
                    form.password

            });

            navigate("/", {
                replace: true
            });

        } catch (error) {

            const validationErrors =
                error.response?.data?.errors;

            if (
                Array.isArray(validationErrors) &&
                validationErrors.length > 0
            ) {

                setError(
                    validationErrors
                        .map((item) =>
                            typeof item === "string"
                                ? item
                                : item.msg
                        )
                        .join(" ")
                );

            } else if (
                error.code === "ECONNABORTED" ||
                error.code === "ETIMEDOUT"
            ) {

                setError(
                    "Account setup is taking longer than expected. Try signing in before submitting again, as wallet registration may still be completing."
                );

            } else {

                setError(
                    error.response?.data?.message ||
                    error.response?.data?.error ||
                    "Unable to create account."
                );
            }

        } finally {

            setLoading(false);
        }
    }


    return (

        <main className="auth-page">

            <section className="auth-card">

                <div className="auth-brand">

                    <div className="auth-logo">
                        <ShieldCheck size={30} />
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
                        Create your account
                    </h2>

                    <p>
                        Start using secure blockchain
                        payments.
                    </p>

                </div>


                <form
                    className="auth-form"
                    onSubmit={handleSubmit}
                >

                    <div className="form-group">

                        <label htmlFor="fullName">
                            Full name
                        </label>

                        <div className="auth-input">

                            <User size={18} />

                            <input
                                id="fullName"
                                name="fullName"
                                type="text"
                                value={form.fullName}
                                onChange={handleChange}
                                placeholder="Enter your name"
                                autoComplete="name"
                            />

                        </div>

                    </div>


                    <div className="form-group">

                        <label htmlFor="email">
                            Email address
                        </label>

                        <div className="auth-input">

                            <Mail size={18} />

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

                            <Lock size={18} />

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
                                placeholder="Minimum 8 characters"
                                autoComplete="new-password"
                            />

                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() =>
                                    setShowPassword(
                                        (previous) =>
                                            !previous
                                    )
                                }
                            >

                                {
                                    showPassword
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />
                                }

                            </button>

                        </div>

                    </div>


                    <div className="form-group">

                        <label htmlFor="confirmPassword">
                            Confirm password
                        </label>

                        <div className="auth-input">

                            <Lock size={18} />

                            <input
                                id="confirmPassword"
                                name="confirmPassword"
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                value={
                                    form.confirmPassword
                                }
                                onChange={handleChange}
                                placeholder="Repeat your password"
                                autoComplete="new-password"
                            />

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
                                ? "Creating account..."
                                : "Create Account"
                        }

                    </button>

                </form>


                <p className="auth-switch">

                    Already have an account?

                    {" "}

                    <Link to="/login">
                        Sign in
                    </Link>

                </p>

            </section>

        </main>
    );
}


export default RegisterPage;
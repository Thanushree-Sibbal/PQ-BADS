import {
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";

import {
    Check,
    CheckCircle2,
    Copy,
    Fingerprint,
    KeyRound,
    LoaderCircle,
    Network,
    Plus,
    RefreshCw,
    ShieldCheck,
    TriangleAlert,
    Wallet,
    WalletCards
} from "lucide-react";

import walletService
    from "../services/walletService";

import StatusBadge
    from "../components/common/StatusBadge";


function normalizeWallets(response) {

    const payload =
        response?.data ?? response;

    if (Array.isArray(payload)) {
        return payload;
    }

    if (Array.isArray(payload?.wallets)) {
        return payload.wallets;
    }

    if (payload?.wallet) {
        return [payload.wallet];
    }

    return [];
}


function shortenAddress(address) {

    if (!address) {
        return "—";
    }

    return `${address.slice(0, 10)}...${address.slice(-8)}`;
}


function WalletPage() {

    const [wallets, setWallets] =
        useState([]);

    const [selectedWallet, setSelectedWallet] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [creating, setCreating] =
        useState(false);

    const [error, setError] =
        useState("");

    const [copied, setCopied] =
        useState(false);


    const loadWallets =
        useCallback(async () => {

            try {

                setLoading(true);
                setError("");

                const response =
                    await walletService.getWallets();

                const result =
                    normalizeWallets(response);

                setWallets(result);

                setSelectedWallet(
                    result.find(
                        (wallet) =>
                            wallet.isPrimary
                    ) ||
                    result[0] ||
                    null
                );

            } catch (requestError) {

                setError(
                    requestError?.response?.data?.message ||
                    requestError?.message ||
                    "Unable to load wallet."
                );

            } finally {

                setLoading(false);

            }

        }, []);


    useEffect(() => {

        loadWallets();

    }, [loadWallets]);


    const wallet =
        useMemo(
            () => selectedWallet,
            [selectedWallet]
        );


    async function copyAddress() {

        if (!wallet?.walletAddress) {
            return;
        }

        try {

            await navigator.clipboard.writeText(
                wallet.walletAddress
            );

            setCopied(true);

            window.setTimeout(
                () => setCopied(false),
                1500
            );

        } catch {

            setError(
                "Unable to copy wallet address."
            );

        }

    }


    async function createWallet() {

        try {

            setCreating(true);
            setError("");

            await walletService.createWallet(
                "Primary Wallet"
            );

            await loadWallets();

        } catch (requestError) {

            setError(
                requestError?.response?.data?.message ||
                requestError?.message ||
                "Unable to create wallet."
            );

        } finally {

            setCreating(false);

        }

    }


    if (loading) {

        return (

            <div className="wallet-state-page">

                <LoaderCircle
                    size={30}
                    className="spin"
                />

                <h3>
                    Loading your wallet
                </h3>

                <p>
                    Retrieving your secure blockchain wallet...
                </p>

            </div>

        );

    }


    if (!wallet) {

        return (

            <div className="wallet-page">

                <div className="wallet-page-heading">

                    <div>

                        <span>
                            MY WALLET
                        </span>

                        <h1>
                            Wallet
                        </h1>

                        <p>
                            Your secure blockchain payment wallet.
                        </p>

                    </div>

                </div>


                {
                    error && (

                        <div className="wallet-error">

                            <TriangleAlert size={16} />

                            <span>
                                {error}
                            </span>

                        </div>

                    )
                }


                <section className="wallet-empty-card">

                    <div className="wallet-empty-icon">

                        <WalletCards size={30} />

                    </div>

                    <h2>
                        Create your wallet
                    </h2>

                    <p>
                        Create a blockchain wallet to start
                        making secure post-quantum protected
                        transactions.
                    </p>

                    <button
                        type="button"
                        onClick={createWallet}
                        disabled={creating}
                    >

                        {
                            creating
                                ? (
                                    <LoaderCircle
                                        size={16}
                                        className="spin"
                                    />
                                )
                                : (
                                    <Plus size={16} />
                                )
                        }

                        {
                            creating
                                ? "Creating Wallet..."
                                : "Create Wallet"
                        }

                    </button>

                </section>

            </div>

        );

    }


    const blockchainRegistered =
        Boolean(
            wallet.registeredOnChain
        );


    const pqVerified =
        Boolean(
            wallet.pqVerified
        );


    const walletVerified =
        Boolean(
            wallet.isVerified
        );


    return (

        <div className="wallet-page">

            {/* -----------------------------------------
                PAGE HEADER
            ------------------------------------------ */}

            <div className="wallet-page-heading">

                <div>

                    <span>
                        MY WALLET
                    </span>

                    <h1>
                        Wallet
                    </h1>

                    <p>
                        Manage your blockchain payment
                        identity and security.
                    </p>

                </div>


                <button
                    type="button"
                    className="wallet-refresh-button"
                    onClick={loadWallets}
                >

                    <RefreshCw size={14} />

                    Refresh

                </button>

            </div>


            {
                error && (

                    <div className="wallet-error">

                        <TriangleAlert size={16} />

                        <span>
                            {error}
                        </span>

                    </div>

                )
            }


            {/* -----------------------------------------
                PRIMARY WALLET CARD
            ------------------------------------------ */}

            <section className="wallet-primary-card">

                <div className="wallet-primary-top">

                    <div className="wallet-brand">

                        <div className="wallet-brand-icon">

                            <Wallet size={22} />

                        </div>

                        <div>

                            <span>
                                SECURE WALLET
                            </span>

                            <h2>
                                {
                                    wallet.nickname ||
                                    "Primary Wallet"
                                }
                            </h2>

                        </div>

                    </div>


                    {
                        wallet.isPrimary && (

                            <span className="primary-wallet-label">
                                PRIMARY
                            </span>

                        )
                    }

                </div>


                <div className="wallet-address-area">

                    <span>
                        WALLET ADDRESS
                    </span>

                    <div>

                        <code>
                            {
                                shortenAddress(
                                    wallet.walletAddress
                                )
                            }
                        </code>

                        <button
                            type="button"
                            onClick={copyAddress}
                            aria-label="Copy wallet address"
                        >

                            {
                                copied
                                    ? (
                                        <Check size={15} />
                                    )
                                    : (
                                        <Copy size={15} />
                                    )
                            }

                        </button>

                    </div>


                    {
                        copied && (

                            <small>
                                Wallet address copied
                            </small>

                        )
                    }

                </div>


                <div className="wallet-primary-footer">

                    <div>

                        <span>
                            NETWORK
                        </span>

                        <strong>
                            {
                                wallet.network ||
                                "Ganache"
                            }
                        </strong>

                    </div>


                    <div>

                        <span>
                            CHAIN ID
                        </span>

                        <strong>
                            {
                                wallet.chainId ??
                                "—"
                            }
                        </strong>

                    </div>


                    <div>

                        <span>
                            STATUS
                        </span>

                        <StatusBadge
                            status={
                                walletVerified
                                    ? "VERIFIED"
                                    : "PENDING"
                            }
                        />

                    </div>

                </div>

            </section>


            {/* -----------------------------------------
                QUICK SECURITY STATUS
            ------------------------------------------ */}

            <section className="wallet-section">

                <div className="wallet-section-heading">

                    <div>

                        <h2>
                            Security status
                        </h2>

                        <p>
                            Protection enabled for this wallet.
                        </p>

                    </div>

                </div>


                <div className="wallet-security-grid">

                    <div className="wallet-security-item">

                        <div className="wallet-security-icon">

                            <Fingerprint size={19} />

                        </div>


                        <div className="wallet-security-content">

                            <span>
                                Post-Quantum Security
                            </span>

                            <p>
                                PQC identity and signature
                                verification.
                            </p>

                        </div>


                        <StatusBadge
                            status={
                                pqVerified
                                    ? "VERIFIED"
                                    : "PENDING"
                            }
                        />

                    </div>


                    <div className="wallet-security-item">

                        <div className="wallet-security-icon">

                            <Network size={19} />

                        </div>


                        <div className="wallet-security-content">

                            <span>
                                Blockchain Registration
                            </span>

                            <p>
                                Wallet identity registered
                                on the blockchain.
                            </p>

                        </div>


                        <StatusBadge
                            status={
                                blockchainRegistered
                                    ? "REGISTERED"
                                    : "PENDING"
                            }
                        />

                    </div>


                    <div className="wallet-security-item">

                        <div className="wallet-security-icon">

                            <ShieldCheck size={19} />

                        </div>


                        <div className="wallet-security-content">

                            <span>
                                Wallet Verification
                            </span>

                            <p>
                                Application-level wallet
                                verification status.
                            </p>

                        </div>


                        <StatusBadge
                            status={
                                walletVerified
                                    ? "VERIFIED"
                                    : "PENDING"
                            }
                        />

                    </div>


                    <div className="wallet-security-item">

                        <div className="wallet-security-icon">

                            <KeyRound size={19} />

                        </div>


                        <div className="wallet-security-content">

                            <span>
                                Private Key Protection
                            </span>

                            <p>
                                Sensitive wallet keys are
                                encrypted before storage.
                            </p>

                        </div>


                        <StatusBadge
                            status="PROTECTED"
                        />

                    </div>

                </div>

            </section>


            {/* -----------------------------------------
                WALLET INFORMATION
            ------------------------------------------ */}

            <section className="wallet-section">

                <div className="wallet-section-heading">

                    <div>

                        <h2>
                            Wallet details
                        </h2>

                        <p>
                            Blockchain and cryptographic information.
                        </p>

                    </div>

                </div>


                <div className="wallet-details-card">

                    <div>

                        <span>
                            Wallet Name
                        </span>

                        <strong>
                            {
                                wallet.nickname ||
                                "Primary Wallet"
                            }
                        </strong>

                    </div>


                    <div>

                        <span>
                            Network
                        </span>

                        <strong>
                            {
                                wallet.network ||
                                "Ganache"
                            }
                        </strong>

                    </div>


                    <div>

                        <span>
                            Chain ID
                        </span>

                        <strong>
                            {
                                wallet.chainId ??
                                "—"
                            }
                        </strong>

                    </div>


                    <div>

                        <span>
                            Encryption
                        </span>

                        <strong>
                            {
                                wallet.encryptionAlgorithm ||
                                "AES-256-GCM"
                            }
                        </strong>

                    </div>


                    <div>

                        <span>
                            Key Version
                        </span>

                        <strong>
                            {
                                wallet.keyVersion ??
                                "—"
                            }
                        </strong>

                    </div>


                    <div>

                        <span>
                            On-chain Registration
                        </span>

                        <strong>
                            {
                                blockchainRegistered
                                    ? "Completed"
                                    : "Pending"
                            }
                        </strong>

                    </div>

                </div>

            </section>


            {/* -----------------------------------------
                REGISTRATION TX
            ------------------------------------------ */}

            {
                wallet.registrationTxHash && (

                    <section className="wallet-section">

                        <div className="wallet-section-heading">

                            <div>

                                <h2>
                                    Blockchain evidence
                                </h2>

                                <p>
                                    On-chain wallet registration proof.
                                </p>

                            </div>

                        </div>


                        <div className="wallet-proof-card">

                            <div className="wallet-proof-icon">

                                <CheckCircle2 size={20} />

                            </div>


                            <div>

                                <span>
                                    Registration Transaction
                                </span>

                                <code>
                                    {
                                        wallet.registrationTxHash
                                    }
                                </code>

                            </div>


                            <button
                                type="button"
                                onClick={() =>
                                    navigator.clipboard.writeText(
                                        wallet.registrationTxHash
                                    )
                                }
                                aria-label="Copy transaction hash"
                            >

                                <Copy size={14} />

                            </button>

                        </div>

                    </section>

                )
            }

        </div>

    );

}


export default WalletPage;
import {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    ArrowRight,
    Check,
    Copy,
    Send,
    ShieldCheck,
    WalletCards,
    AlertCircle,
    LoaderCircle
} from "lucide-react";

import {
    useNavigate
} from "react-router-dom";

import {
    useAuth
} from "../context/AuthContext";

import walletService
    from "../services/walletService";

import transactionService
    from "../services/transactionService";

import SecurityFlow
    from "../components/transaction/SecurityFlow";

import TransactionResult
    from "../components/transaction/TransactionResult";


function shortenAddress(address) {

    if (!address) {
        return "—";
    }

    return `${address.slice(0, 10)}...${address.slice(-8)}`;
}


function SendPage() {

    const navigate =
        useNavigate();

    const {
        user
    } = useAuth();


    const [wallet, setWallet] =
        useState(null);

    const [receiver, setReceiver] =
        useState("");

    const [amount, setAmount] =
        useState("");

    const [loadingWallet, setLoadingWallet] =
        useState(true);

    const [submitting, setSubmitting] =
        useState(false);

    const [error, setError] =
        useState("");

    const [result, setResult] =
        useState(null);

    const [copied, setCopied] =
        useState(false);


    useEffect(() => {

        async function loadWallet() {

            try {

                setLoadingWallet(true);
                setError("");

                const response =
                    await walletService.getWallets();

                const data =
                    response?.data ??
                    response;

                const wallets =
                    Array.isArray(data)
                        ? data
                        : [];

                setWallet(
                    wallets[0] || null
                );

            } catch (requestError) {

                setError(
                    requestError?.response?.data?.message ||
                    requestError?.message ||
                    "Unable to load your wallet."
                );

            } finally {

                setLoadingWallet(false);

            }

        }

        loadWallet();

    }, []);


    const senderAddress =
        wallet?.walletAddress ||
        user?.walletAddress ||
        "";


    const numericAmount =
        Number(amount);


    const receiverValid =
        /^0x[a-fA-F0-9]{40}$/.test(
            receiver.trim()
        );


    const amountValid =
        amount !== "" &&
        Number.isFinite(numericAmount) &&
        numericAmount > 0;


    const sameWallet =
        senderAddress &&
        receiver &&
        senderAddress.toLowerCase() ===
        receiver.trim().toLowerCase();


    const formValid =
        Boolean(senderAddress) &&
        receiverValid &&
        amountValid &&
        !sameWallet &&
        !submitting;


    const validationMessage =
        useMemo(() => {

            if (!receiver) {
                return "";
            }

            if (!receiverValid) {
                return "Enter a valid Ethereum wallet address.";
            }

            if (sameWallet) {
                return "Sender and receiver wallets cannot be the same.";
            }

            return "";

        }, [
            receiver,
            receiverValid,
            sameWallet
        ]);


    async function copySender() {

        if (!senderAddress) {
            return;
        }

        try {

            await navigator.clipboard.writeText(
                senderAddress
            );

            setCopied(true);

            window.setTimeout(
                () => setCopied(false),
                1500
            );

        } catch {
            // Clipboard can be unavailable
            // outside a secure browser context.
        }

    }


    function normalizeSuccess(response) {

        const data =
            response?.data ??
            response;

        return {

            transactionId:
                data?.transactionId,

            blockchainTxHash:
                data?.blockchainTxHash,

            decision:
                data?.decision ||
                "APPROVED",

            label:
                data?.label,

            riskScore:
                Number(
                    data?.riskScore ?? 0
                ),

            confidence:
                Number(
                    data?.confidence ?? 0
                ),

            probability:
                Number(
                    data?.probability ?? 0
                ),

            pqVerified:
                data?.pqVerified !== false,

            reasons:
                Array.isArray(data?.reasons)
                    ? data.reasons
                    : [],

            summary:
                data?.summary,

            blocked: false

        };

    }


    function normalizeFailure(requestError) {

        const response =
            requestError?.response?.data;

        const details =
            response?.details || {};

        return {

            transactionId: null,

            blockchainTxHash: null,

            decision:
                response?.code ||
                details?.decision ||
                "REJECTED",

            label:
                details?.label ||
                "Suspicious",

            riskScore:
                Number(
                    details?.riskScore ?? 0
                ),

            confidence:
                Number(
                    details?.confidence ?? 0
                ),

            probability:
                Number(
                    details?.probability ?? 0
                ),

            pqVerified:
                details?.pqVerified !== false,

            reasons:
                Array.isArray(details?.reasons)
                    ? details.reasons
                    : [],

            summary: null,

            message:
                response?.message ||
                "Transaction was blocked by the security pipeline.",

            stage:
                response?.stage,

            blocked: true

        };

    }


    async function handleSubmit(event) {

        event.preventDefault();

        if (!formValid) {
            return;
        }

        try {

            setSubmitting(true);
            setError("");
            setResult(null);


            const response =
                await transactionService
                    .createTransaction({

                        receiver:
                            receiver
                                .trim()
                                .toLowerCase(),

                        amount:
                            numericAmount

                    });


            const normalized =
                normalizeSuccess(
                    response
                );

            setResult(normalized);


        } catch (requestError) {

            /*
             * A 403 from the AI Oracle is an expected
             * security decision, not a frontend failure.
             */

            if (
                requestError?.response?.status === 403
            ) {

                setResult(
                    normalizeFailure(
                        requestError
                    )
                );

                return;

            }


            setError(
                requestError?.response?.data?.message ||
                requestError?.response?.data?.errors?.[0] ||
                requestError?.message ||
                "Unable to process transaction."
            );


        } finally {

            setSubmitting(false);

        }

    }


    function resetTransaction() {

        setReceiver("");
        setAmount("");
        setResult(null);
        setError("");

    }


    if (loadingWallet) {

        return (

            <div className="send-loading">

                <LoaderCircle
                    size={28}
                    className="spin"
                />

                <h3>
                    Loading secure wallet
                </h3>

                <p>
                    Preparing transaction environment...
                </p>

            </div>

        );

    }


    return (

        <div className="send-page">

            <div className="send-page-heading">

                <div>

                    <span>
                        SECURE TRANSFER
                    </span>

                    <h1>
                        Send Money
                    </h1>

                    <p>
                        Send ETH through the protected
                        transaction pipeline.
                    </p>

                </div>


                <div className="send-security-label">

                    <ShieldCheck size={16} />

                    PQ Protected

                </div>

            </div>


            {
                error && (

                    <div className="send-error">

                        <AlertCircle
                            size={17}
                        />

                        <span>
                            {error}
                        </span>

                    </div>

                )
            }


            {
                !wallet && (

                    <div className="send-no-wallet">

                        <WalletCards size={32} />

                        <h3>
                            No wallet available
                        </h3>

                        <p>
                            Create a wallet before making
                            blockchain transactions.
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                navigate("/wallet")
                            }
                        >
                            Go to Wallet
                        </button>

                    </div>

                )
            }


            {
                wallet && !result && (

                    <div className="send-layout">

                        <section className="send-form-card">

                            <div className="send-form-header">

                                <div className="send-form-icon">

                                    <Send size={21} />

                                </div>

                                <div>

                                    <h2>
                                        New Payment
                                    </h2>

                                    <p>
                                        Enter the receiver wallet
                                        and transfer amount.
                                    </p>

                                </div>

                            </div>


                            <form
                                onSubmit={handleSubmit}
                            >

                                <div className="send-field">

                                    <label>
                                        From
                                    </label>

                                    <div className="sender-wallet-box">

                                        <div className="sender-wallet-icon">

                                            <WalletCards
                                                size={18}
                                            />

                                        </div>

                                        <div>

                                            <span>
                                                {
                                                    wallet.nickname ||
                                                    "Primary Wallet"
                                                }
                                            </span>

                                            <code>
                                                {
                                                    shortenAddress(
                                                        senderAddress
                                                    )
                                                }
                                            </code>

                                        </div>


                                        <button
                                            type="button"
                                            onClick={copySender}
                                            aria-label="Copy wallet address"
                                        >

                                            {
                                                copied
                                                    ? (
                                                        <Check
                                                            size={15}
                                                        />
                                                    )
                                                    : (
                                                        <Copy
                                                            size={15}
                                                        />
                                                    )
                                            }

                                        </button>

                                    </div>

                                </div>


                                <div className="send-direction">

                                    <div />

                                    <ArrowRight
                                        size={16}
                                    />

                                    <div />

                                </div>


                                <div className="send-field">

                                    <label
                                        htmlFor="receiver"
                                    >
                                        Receiver Wallet
                                    </label>

                                    <input
                                        id="receiver"
                                        type="text"
                                        value={receiver}
                                        onChange={(event) =>
                                            setReceiver(
                                                event.target.value
                                            )
                                        }
                                        placeholder="0x..."
                                        autoComplete="off"
                                        spellCheck="false"
                                        disabled={submitting}
                                    />

                                    {
                                        validationMessage && (

                                            <span className="field-error">
                                                {
                                                    validationMessage
                                                }
                                            </span>

                                        )
                                    }

                                </div>


                                <div className="send-field">

                                    <label
                                        htmlFor="amount"
                                    >
                                        Amount
                                    </label>

                                    <div className="amount-input-wrapper">

                                        <input
                                            id="amount"
                                            type="number"
                                            min="0"
                                            step="any"
                                            value={amount}
                                            onChange={(event) =>
                                                setAmount(
                                                    event.target.value
                                                )
                                            }
                                            placeholder="0.00"
                                            disabled={submitting}
                                        />

                                        <span>
                                            ETH
                                        </span>

                                    </div>

                                    <small>
                                        The AI Oracle evaluates
                                        the transaction before
                                        blockchain execution.
                                    </small>

                                </div>


                                <div className="send-protection-note">

                                    <ShieldCheck
                                        size={18}
                                    />

                                    <div>

                                        <strong>
                                            Protected Transaction
                                        </strong>

                                        <span>
                                            PQ signature verification
                                            and AI anomaly detection
                                            run automatically.
                                        </span>

                                    </div>

                                </div>


                                <button
                                    type="submit"
                                    className="send-submit"
                                    disabled={!formValid}
                                >

                                    {
                                        submitting
                                            ? (
                                                <>
                                                    <LoaderCircle
                                                        size={17}
                                                        className="spin"
                                                    />

                                                    Security checks
                                                    in progress...
                                                </>
                                            )
                                            : (
                                                <>
                                                    <ShieldCheck
                                                        size={17}
                                                    />

                                                    Verify & Send
                                                </>
                                            )
                                    }

                                </button>

                            </form>

                        </section>


                        <SecurityFlow
                            processing={submitting}
                        />

                    </div>

                )
            }


            {
                result && (

                    <div className="send-result-layout">

                        <TransactionResult
                            result={result}
                            onReset={
                                resetTransaction
                            }
                        />


                        <SecurityFlow
                            result={result}
                        />

                    </div>

                )
            }

        </div>

    );

}


export default SendPage;
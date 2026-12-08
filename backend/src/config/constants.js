/**
 * constants.js
 * -------------------------------------------------------
 * Global constants used throughout the backend.
 */

export const ORACLE = {
    BASE_URL: process.env.ORACLE_BASE_URL || "http://127.0.0.1:8000",
    PREDICTION_ENDPOINT: "/prediction/",
    REQUEST_TIMEOUT: 10000
};

export const RISK_LEVEL = {
    LOW: 300,
    MEDIUM: 600,
    HIGH: 850,
    MAX: 1000
};

export const TRANSACTION_STATUS = {
    PENDING: "PENDING",
    APPROVED: "APPROVED",
    REVIEW: "REVIEW",
    QUARANTINED: "QUARANTINED",
    REJECTED: "REJECTED",
    FAILED: "FAILED"
};

export const WALLET_STATUS = {
    ACTIVE: "ACTIVE",
    BLOCKED: "BLOCKED"
};

export const API = {
    SUCCESS: "success",
    ERROR: "error"
};
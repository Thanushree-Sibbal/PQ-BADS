import validator from "validator";

/**
 * @file validateRequest.js
 * @description Common request validation middleware.
 */

/**
 * Validates Ethereum wallet addresses.
 *
 * @param {string} address
 * @returns {boolean}
 */
function isValidWallet(address) {
  return (
    typeof address === "string" &&
    /^0x[a-fA-F0-9]{40}$/.test(address)
  );
}

/**
 * Generic validation middleware.
 *
 * @param {(req: import("express").Request) => string[]} validatorFn
 * @returns {import("express").RequestHandler}
 */
export function validateRequest(validatorFn) {
  return (req, res, next) => {
    const errors = validatorFn(req);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        errors
      });
    }

    next();
  };
}

/**
 * Registration request validator.
 */
export function validateRegistration(req) {
  const errors = [];

  const {
    fullName,
    email,
    password,
    walletAddress
  } = req.body;

  if (!fullName || fullName.trim().length < 3) {
    errors.push(
      "Full name must contain at least 3 characters."
    );
  }

  if (!email || !validator.isEmail(email)) {
    errors.push("A valid email address is required.");
  }

  if (!password || password.length < 8) {
    errors.push(
      "Password must contain at least 8 characters."
    );
  }

  if (!isValidWallet(walletAddress)) {
    errors.push(
      "A valid Ethereum wallet address is required."
    );
  }

  return errors;
}

/**
 * Login request validator.
 */
export function validateLogin(req) {
  const errors = [];

  const { email, password } = req.body;

  if (!email || !validator.isEmail(email)) {
    errors.push("Invalid email address.");
  }

  if (!password) {
    errors.push("Password is required.");
  }

  return errors;
}

/**
 * Wallet registration validator.
 */
export function validateWallet(req) {
  const errors = [];

  const { walletAddress } = req.body;

  if (!isValidWallet(walletAddress)) {
    errors.push("Invalid wallet address.");
  }

  return errors;
}

/**
 * Transaction creation validator.
 *
 * PQ signatures are now generated automatically
 * by the backend.
 */
export function validateTransaction(req) {
  const errors = [];

  const {
    receiver,
    amount
  } = req.body;


  if (!isValidWallet(receiver)) {
    errors.push("Invalid receiver wallet.");
  }

  if (
    typeof amount !== "number" ||
    Number.isNaN(amount) ||
    amount <= 0
  ) {
    errors.push(
      "Amount must be greater than zero."
    );
  }

  return errors;
}
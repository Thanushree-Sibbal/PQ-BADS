import jwt from "jsonwebtoken";

import env from "../config/env.js";

/**
 * @file jwt.js
 * @description JWT utility functions.
 */

/**
 * Generates a signed JWT for an authenticated user.
 *
 * @param {Object} user
 * @param {string} user._id
 * @param {string} user.email
 * @param {string} user.role
 * @returns {string}
 */
export function generateToken(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      role: user.role
    },
    env.jwt.secret,
    {
      expiresIn: env.jwt.expiresIn
    }
  );
}

/**
 * Verifies and decodes a JWT.
 *
 * @param {string} token
 * @returns {Object}
 */
export function verifyToken(token) {
  return jwt.verify(
    token,
    env.jwt.secret
  );
}
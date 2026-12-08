import axios from "axios";

import env from "../config/env.js";

/**
 * @file pqcService.js
 * @description Client for communicating with the Post-Quantum
 *              cryptographic verification service.
 */

class PQCService {
  constructor() {
    this.client = axios.create({
      baseURL: env.pq.baseUrl,
      timeout: 10000,
      headers: {
        "Content-Type": "application/json"
      }
    });
  }

  /**
   * Verifies a Post-Quantum digital signature.
   *
   * Expected request:
   * {
   *   message,
   *   signature,
   *   publicKey
   * }
   *
   * Expected response:
   * {
   *   status: "VALID" | "INVALID"
   * }
   *
   * @param {Object} payload
   * @returns {Promise<{status: string}>}
   */
  /**
 * Verify a Post-Quantum signature.
 */
  async verifySignature({
    payload,
    signature,
    public_key
  }) {
    const response = await this.client.post(
      "/verify",
      {
        payload,
        signature,
        public_key
      }
    );

    return response.data;
  }

  /**
   * Performs a health check on the PQ verification service.
   *
   * @returns {Promise<Object>}
   */
  async health() {
    const response = await this.client.get("/health");

    return response.data;
  }
  async generateKeys() {
    const response = await this.client.post("/generate-keys");
    return response.data;
  }

  async signPayload(payload, privateKey) {
    const response = await this.client.post("/sign", {
      payload,
      private_key: privateKey
    });

    return response.data;
  }
}

const pqcService = new PQCService();

export default pqcService;
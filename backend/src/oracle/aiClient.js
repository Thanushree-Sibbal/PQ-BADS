import axios from "axios";

import env from "../config/env.js";
import { ORACLE } from "../config/constants.js";

/**
 * -------------------------------------------------------
 * AI Oracle Client
 * -------------------------------------------------------
 * Handles all communication with the FastAPI AI Oracle.
 */

class AIClient {
  constructor() {
    this.client = axios.create({
      baseURL: env.ai?.baseUrl || ORACLE.BASE_URL,
      timeout: ORACLE.REQUEST_TIMEOUT,
      headers: {
        "Content-Type": "application/json",
      },
    });
  }

  /**
   * Send transaction features to the AI Oracle.
   */
  async predict(features) {
    try {
      const response = await this.client.post(
        ORACLE.PREDICTION_ENDPOINT,
        features
      );

      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.detail ||
          error.message ||
          "Unable to communicate with AI Oracle."
      );
    }
  }

  /**
   * Check whether the AI Oracle is online.
   */
  async health() {
    try {
      const response = await this.client.get("/");

      return response.data;
    } catch (error) {
      throw new Error(
        "AI Oracle is unavailable."
      );
    }
  }
}

const aiClient = new AIClient();

export default aiClient;
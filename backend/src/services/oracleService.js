import aiClient from "../oracle/aiClient.js";

/**
 * -------------------------------------------------------
 * Oracle Service
 * -------------------------------------------------------
 * Business layer between controllers and AI Oracle.
 */

class OracleService {

  /**
   * Evaluate a transaction using the AI Oracle.
   */
  async evaluateTransaction(features) {

    if (!features) {

      throw new Error("Transaction features are required.");

    }

    const result = await aiClient.predict(features);

    if (!result.success) {

      throw new Error("AI Oracle evaluation failed.");

    }

    return result.data;

  }

  /**
   * Check AI Oracle availability.
   */
  async health() {

    return await aiClient.health();

  }

}

const oracleService = new OracleService();

export default oracleService;
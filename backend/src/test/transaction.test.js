import request from "supertest";
import mongoose from "mongoose";

import app from "../src/app.js";
import User from "../src/models/User.js";
import TransactionLog from "../src/models/TransactionLog.js";

describe("Transaction API", () => {
  let authToken = "";

  beforeEach(async () => {
    await User.deleteMany({});
    await TransactionLog.deleteMany({});

    const registerResponse = await request(app)
      .post("/api/auth/register")
      .send({
        fullName: "Alice Johnson",
        email: "alice@example.com",
        password: "StrongPassword123",
        walletAddress: "0x1111111111111111111111111111111111111111"
      });

    authToken = registerResponse.body.token;
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  describe("POST /api/transaction/create", () => {
    it("should reject requests without authentication", async () => {
      const response = await request(app)
        .post("/api/transaction/create")
        .send({});

      expect(response.statusCode).toBe(401);
    });

    it("should validate transaction payload", async () => {
      const response = await request(app)
        .post("/api/transaction/create")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          sender: "invalid-address",
          receiver: "0x2222222222222222222222222222222222222222",
          amount: 0,
          signature: ""
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.success).toBe(false);
      expect(Array.isArray(response.body.errors)).toBe(true);
    });
  });

  describe("GET /api/transaction/history", () => {
    it("should return transaction history for the authenticated user", async () => {
      const response = await request(app)
        .get("/api/transaction/history")
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.transactions)).toBe(true);
    });
  });

  describe("GET /api/transaction/:id", () => {
    it("should return 404 for an unknown transaction", async () => {
      const response = await request(app)
        .get("/api/transaction/non-existent-id")
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.statusCode).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });
});
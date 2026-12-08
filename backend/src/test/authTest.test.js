import request from "supertest";
import mongoose from "mongoose";

import app from "../src/app.js";
import User from "../src/models/User.js";

describe("Authentication API", () => {
  beforeEach(async () => {
    await User.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  describe("POST /api/auth/register", () => {
    it("should register a new user", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          fullName: "Alice Johnson",
          email: "alice@example.com",
          password: "StrongPassword123",
          walletAddress: "0x1111111111111111111111111111111111111111"
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
    });
  });

  describe("POST /api/auth/login", () => {
    it("should authenticate an existing user", async () => {
      await request(app)
        .post("/api/auth/register")
        .send({
          fullName: "Bob Smith",
          email: "bob@example.com",
          password: "Password123",
          walletAddress: "0x2222222222222222222222222222222222222222"
        });

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "bob@example.com",
          password: "Password123"
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
    });
  });

  describe("GET /api/auth/profile", () => {
    it("should reject unauthenticated requests", async () => {
      const response = await request(app).get(
        "/api/auth/profile"
      );

      expect(response.statusCode).toBe(401);
    });
  });
});
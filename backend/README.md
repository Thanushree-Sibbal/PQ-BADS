# Post Quantum Blockchain Anomaly Oracle Backend

## Overview

This backend provides secure REST APIs for the Post Quantum Blockchain Anomaly Oracle system.

It integrates with:

- MongoDB
- Express.js
- JWT Authentication
- Ethers.js
- Hardhat Smart Contracts
- FastAPI AI Oracle
- Post-Quantum Verification Service

---

## Project Structure

```text
backend/
│
├── src/
│   ├── blockchain/
│   ├── config/
│   ├── controllers/
│   ├── database/
│   ├── middleware/
│   ├── models/
│   ├── oracle/
│   ├── pqc/
│   ├── routes/
│   ├── utils/
│   ├── app.js
│   └── server.js
│
├── logs/
├── test/
├── .env.example
├── package.json
└── README.md
```

---

## Installation

```bash
npm install
```

---

## Environment Configuration

Create a `.env` file from the provided example.

```bash
cp .env.example .env
```

Update:

- MongoDB connection string
- Ganache RPC URL
- Smart contract addresses
- Wallet private key
- AI service URL
- PQ verification service URL

---

## Running the Backend

Development:

```bash
npm run dev
```

Production:

```bash
npm start
```

---

## Running Tests

```bash
npm test
```

---

## REST API

### Authentication

```
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/profile
```

### Wallet

```
POST /api/wallet/register
GET  /api/wallet/my
GET  /api/wallet/:address
```

### Transactions

```
POST /api/transaction/create
GET  /api/transaction/history
GET  /api/transaction/:id
```

### Dashboard

```
GET /api/dashboard
GET /api/dashboard/risk
GET /api/dashboard/history
```

---

## Architecture

```text
React

↓

Express Backend

↓

Authentication

↓

Controllers

↓

Services

↓

Blockchain Service
AI Oracle
PQ Verification

↓

MongoDB

↓

Ganache Blockchain
```

---

## External Dependencies

- MongoDB
- Ganache
- Hardhat Contracts
- FastAPI AI Oracle
- PQ Verification Service

---

## Security Features

- JWT Authentication
- bcrypt Password Hashing
- Helmet
- CORS
- Rate Limiting
- MongoDB Sanitization
- HTTP Parameter Pollution Protection
- Request Validation
- Audit Logging

---

## Smart Contract Integration

The backend communicates with:

- WalletRegistry
- TransactionLedger
- SecurityManager
- OracleController

through **Ethers.js v6**.

No blockchain calls are made directly from the frontend.

---

## License

MIT
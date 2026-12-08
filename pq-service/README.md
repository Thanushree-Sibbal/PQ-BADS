# Post-Quantum Cryptography Service

## Overview

This service provides Post-Quantum Digital Signature functionality using **liboqs** through the **oqs-python** library.

The service exposes REST APIs for:

- Generate ML-DSA key pairs
- Sign transaction payloads
- Verify digital signatures
- Health monitoring

Only the **Backend** communicates with this service.

---

# Technology Stack

- Python 3.12+
- FastAPI
- Uvicorn
- liboqs
- oqs-python
- Pydantic v2
- python-dotenv
- Pytest

---

# Project Structure

```text
pq-service/
│
├── app/
│   ├── api/
│   ├── core/
│   ├── crypto/
│   ├── schemas/
│   ├── services/
│   └── utils/
│
├── keys/
├── tests/
│
├── main.py
├── requirements.txt
├── .env.example
└── README.md
```

---

# Installation

```bash
python -m venv .venv
```

Activate the virtual environment.

Install dependencies.

```bash
pip install -r requirements.txt
```

---

# Configuration

Copy the environment file.

```bash
cp .env.example .env
```

Default algorithm:

```
ML-DSA-65
```

This can be changed using:

```
PQC_ALGORITHM
```

---

# Running

```bash
uvicorn app.main:app --reload --port 8001
```

---

# API Endpoints

## Health

```
GET /health
```

---

## Generate Keys

```
POST /generate-keys
```

Returns

```json
{
  "algorithm": "ML-DSA-65",
  "public_key": "...",
  "private_key": "..."
}
```

---

## Sign

```
POST /sign
```

Input

```json
{
  "payload": "...",
  "private_key": "..."
}
```

Returns

```json
{
  "algorithm": "ML-DSA-65",
  "signature": "..."
}
```

---

## Verify

```
POST /verify
```

Input

```json
{
  "payload": "...",
  "signature": "...",
  "public_key": "..."
}
```

Returns

```json
{
  "algorithm": "ML-DSA-65",
  "valid": true
}
```

---

# Running Tests

```bash
pytest
```

---

# Security Notes

- Private keys are never logged.
- Raw signatures are never logged.
- Payload contents are not logged.
- The cryptographic implementation relies on **liboqs** rather than custom cryptographic primitives.
- The signature algorithm is configurable via environment variables.

---

# Backend Integration

The backend communicates with this service using REST APIs only.

Workflow:

1. Generate a key pair (when required).
2. Sign a transaction payload.
3. Verify a payload and signature.
4. Receive a boolean verification result.

The service has no direct interaction with:

- Blockchain
- MongoDB
- Frontend
- AI Oracle
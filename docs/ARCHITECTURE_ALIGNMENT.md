# Architecture alignment

## Unified transaction path

```text
React dashboard
  -> Express authentication and validation
  -> authenticated wallet / blocked-wallet checks
  -> ML-DSA transaction signature and verification (PQ service)
  -> MongoDB transaction history and feature extraction
  -> sender/receiver graph + chronological sender sequence
  -> GraphSAGE + LSTM fused transaction classifier (AI Oracle)
  -> replay / sender-spoofing / flash-loan-like rule checks
  -> configurable NORMAL / SUSPICIOUS / MALICIOUS policy
  -> monitor/review/block and audit persistence
  -> Ganache-backed transfer and Solidity ledger only when allowed
```

## Component decisions

| Concern | Implementation |
| --- | --- |
| Transaction application and access control | React dashboard, Express API, JWT, MongoDB and audit services |
| Spatial transaction relationships | The active AI Oracle uses a PyTorch GraphSAGE message-passing encoder over recent sender/receiver/neighbour edges and wallet activity features |
| Temporal transaction behavior | The active model uses an LSTM over recent sender transactions: normalized amount, gas, gas price, inter-arrival gap and contract-interaction flag |
| Fused anomaly classifier | Concatenated GraphSAGE and LSTM embeddings feed one small classification head for normal, flash-loan-like, replay-like, spoofing-like and abnormal-behavior classes |
| Configurable decisions | `NORMAL_THRESHOLD` defaults to 0.30, `MALICIOUS_THRESHOLD` to 0.70; suspicious action is monitor by default or can be configured to hold for admin review |
| PQ authentication | Separate `pq-service` uses real ML-DSA-44 through liboqs-python. The neural detector itself is not quantum-proof; the EVM contracts do not verify ML-DSA signatures |
| Chain enforcement | Local Ganache JSON-RPC, deployed WalletRegistry/TransactionLedger/SecurityManager/OracleController contracts, and backend-only transaction submission |
| Feedback | MongoDB stores model probability/class, rule signals, explanation, admin review, and final transaction outcomes for later reviewed labels; no online learning is claimed |

## Prior implementation and QuantumShield

The previous live AI Oracle classifier was a Random Forest over 44 transaction-history/trust features. That training pipeline, model, scaler, and tests are retained for reproducibility, but the live `DecisionService` now calls the fused graph-temporal model. The existing QuantumShield snapshot of precomputed Isolation Forest wallet scores remains advisory data; it does not run as a second prediction service.

QuantumShield's checked-in predictor loads GraphSAGE and LSTM encoders but scores wallet feature rows with a separate Isolation Forest. Its predictor also expects a `hybrid_isolation_forest.pkl` artifact absent from the repository inventory. The merged runtime uses the architectural GraphSAGE/LSTM ideas with transaction-level synthetic training data and does not claim to use QuantumShield's original checkpoints for live fused scoring. Existing project files and artifacts are not deleted.

## Synthetic evaluation and scope

The graph-temporal generator produces explicitly synthetic normal, flash-loan-like, replay-like, spoofing-like, and abnormal-activity examples. The training script reports actual holdout metrics on that generated set only; they are not real Ethereum benchmark results. At prediction time, the measured model inference latency is also returned.

This is an application-layer screening prototype, not an Ethereum validator or mempool firewall. Flash-loan detection uses behavior heuristics and does not prove atomic execution across multiple contracts. Replay detection is meaningful only when a trustworthy nonce or previously-used-nonce signal is supplied. Sender identity is bound to the authenticated user's stored wallet in the Express API.

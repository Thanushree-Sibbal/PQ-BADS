# AI Oracle

The FastAPI risk service used by the Express backend. Its active transaction classifier fuses a two-layer GraphSAGE encoder with an LSTM encoder and a small classification head. It consumes the canonical application feature vector plus optional transaction graph and chronological history. The existing Random Forest and scaler remain available for prior experiments but are not called by the live decision service.

## Train on explicitly synthetic data

From this directory, use Python 3.12 64-bit and CPU PyTorch:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install torch==2.7.1 --index-url https://download.pytorch.org/whl/cpu
python -m pip install -r requirements.txt
python -m app.training.generate_graph_temporal_dataset --samples 5000 --seed 42
python -m app.training.train_graph_temporal_model --epochs 40 --seed 42
```

The generator creates balanced synthetic classes: `normal`, `flash_loan`, `replay`, `spoofing`, and `abnormal_behavior`. The trainer reports a stratified holdout confusion matrix, accuracy, macro precision/recall/F1, anomaly ROC-AUC, false-positive/negative rates, and writes its checkpoint to `artifacts/models/graph_temporal_model.pt`. Measured metrics are for the generated dataset only and are not real-chain performance claims.

PyTorch Geometric is not required; GraphSAGE neighbor aggregation uses core PyTorch operations to avoid Windows-specific PyG wheel coupling.

## Run

Train first, then run from this directory:

```powershell
.\.venv\Scripts\Activate.ps1
uvicorn main:app --host 127.0.0.1 --port 8000
```

- `GET /` and `GET /health` check API health.
- `POST /prediction/` accepts the existing canonical request plus optional `graphNodes`, `graphEdges`, `transactionSequence`, and security indicators.
- Defaults: `NORMAL_THRESHOLD=0.30`, `MALICIOUS_THRESHOLD=0.70`, `SUSPICIOUS_ACTION=MONITOR`. Change them through environment variables or a local `.env`; set `SUSPICIOUS_ACTION=HOLD` to route suspicious transactions to the backend review queue.

## Security integration and QuantumShield provenance

The backend verifies ML-DSA signatures in its separate PQ service before prediction and supplies the authenticated sender, recent transaction graph, and sequence. Invalid PQ integrity, blocked wallets, replay flags, and sender identity mismatches are independent hard-block signals; flash-loan-like signals raise risk. The imported QuantumShield wallet-risk snapshot remains an optional, precomputed advisory feature. The runtime does not claim to perform live inference using QuantumShield's original checkpoints.

The implemented post-quantum primitive is ML-DSA-44 via `liboqs-python` in `pq-service/`. GNN/LSTM does not provide post-quantum security.

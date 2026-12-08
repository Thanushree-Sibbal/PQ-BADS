# Post-Quantum Blockchain Anomaly Detection and Security Oracle

An integrated local demonstration of graph-temporal transaction screening, post-quantum signatures, security-oracle decisions, a React dashboard, and Ethereum-compatible contract enforcement.

## Project analysis and merge decisions

### Project 1 components

- Synthetic wallet and transaction generator in `dataset_generator/`.
- Express/MongoDB application API, user authentication, transaction history, and audit trail in `backend/`.
- React/Vite dashboard in `frontend/`.
- Solidity wallet registry, security manager, oracle controller, and transaction ledger in `blockchain/`.
- FastAPI AI Oracle in `ai-oracle/`, previously using a Random Forest for the live transaction classifier.
- FastAPI PQ service in `pq-service/`, using ML-DSA signatures.

### QuantumShield components

- GraphSAGE graph encoder, LSTM sequence encoder, preprocessing scripts, and precomputed wallet reputation artifacts.
- Its checked-in prediction service actually uses a separately trained Isolation Forest for wallet scores; its API expects an Isolation Forest artifact that is not listed in the repository model inventory.
- The GraphSAGE and LSTM artifacts are embeddings/encoders, not a trained transaction-level fused classifier.

### Duplicate components and merge decisions

| Concern | Decision |
| --- | --- |
| Transaction-risk classifiers | Keep the existing Random Forest training code/artifact for reproducibility, but use the new fused GraphSAGE+LSTM classifier as the live AI Oracle model. Do not run the old Random Forest and QuantumShield Isolation Forest as competing live decision engines. |
| Graph/temporal analysis | Merge the architectural idea into one CPU PyTorch GraphSAGE + LSTM classifier, using transaction graphs and chronological sender histories from this app. No separate QuantumShield application/API is required. |
| Data preparation | Keep the existing full-feature synthetic transaction generator; add a small deterministic graph/sequence generator for classifier training and evaluation. |
| Application, chain, PQC | Keep the Express API, dashboard, Solidity contracts, and ML-DSA signing service; these have distinct responsibilities and are not duplicate models. |
| Existing files and model artifacts | No existing source, dataset, contract, dashboard, or model artifact is deleted. The imported QuantumShield wallet-risk snapshot remains an advisory reputation input; active transaction scoring uses graph/sequence inference. |

## Final architecture

```text
User / transaction request
  -> Express authentication and validation
  -> authenticated wallet selection and blocked-wallet checks
  -> ML-DSA signature + signature verification
  -> static, recent-sequence, and transaction-graph features
  -> GraphSAGE spatial encoder + LSTM temporal encoder
  -> fused attack-class probabilities
  -> replay / spoofing / flash-loan rules + PQ integrity gate
  -> Security Oracle: NORMAL / SUSPICIOUS / MALICIOUS
  -> ALLOW / MONITOR (or HOLD) / BLOCK
  -> Ganache-backed transfer and smart-contract ledger when permitted
  -> MongoDB transaction/audit history for review and future labeling
```

The GNN/LSTM is an anomaly detector, not a cryptographic primitive. Post-quantum authentication is a separate ML-DSA-44 signature operation provided by the PQ service (`liboqs-python`/liboqs). The local contracts do not independently validate ML-DSA signatures.

Regular users see only their own transactions and can send to other registered wallet owners by searching their name. Administrator accounts have a separate live feed and interactive graph combining app transactions with QuantumShield's recorded Ethereum transaction dataset replayed at approximately one transaction per second; the all-wallet API is protected by the administrator role and refreshes every eight seconds. The QuantumShield rows are historical source data, explicitly labeled as replay, and are not current-chain transactions or predictions from this app's Security Oracle. Stable circular wallet-node positions make the network graph easier to read.

On the Send Money page, type at least two letters of a registered recipient's name to search verified wallets, select the matching person, and enter the amount. Full wallet addresses can still be pasted directly. The authenticated recipient search returns names and wallet addresses only, excludes the sender, and limits the number of results.

### Local demo users and wallet activity

To download QuantumShield's pinned transaction dataset for the Admin historical replay:

```powershell
Set-Location .\backend
node .\scripts\downloadQuantumShieldTransactions.js
```

The downloader verifies the file size and Git blob SHA against the pinned public repository revision. The 81 MB dataset is stored locally under `backend/data/` and excluded from git.

To create five disposable users and ten small, real transfers on the local Ganache chain so the graph has a richer test network:

```powershell
Set-Location .\backend
node .\scripts\seedDemoUsers.js
```

The script writes users, registered/funded wallets, and completed demo transactions to the configured MongoDB database. It refuses to run unless both backend configuration and a loopback RPC report chain ID `1337`. It is safe to re-run: existing demo accounts are reused, and completed demo transfers are not duplicated. It creates `backend/DEMO_USERS.local.md` with the generated login credentials and wallet addresses; that document and its private credential state are git-ignored. Treat the generated passwords as disposable local-development credentials only, never reuse them or run the script against production data.

## Model, thresholds, and generated data

- The live model is a two-layer GraphSAGE message-passing encoder and an LSTM sequence encoder. Their embeddings are concatenated into a compact classification head; there is no separate primary MLP or CNN.
- The graph has sender/receiver/neighbour nodes with interaction, degree, activity, age, value, risk, and contract-interaction attributes. The sequence uses recent sender transactions in time order and normalized amount, gas, gas price, inter-arrival time, and contract-interaction features.
- `ai-oracle/app/training/generate_graph_temporal_dataset.py` generates explicitly **synthetic** `normal`, `flash_loan`, `replay`, `spoofing`, and `abnormal_behavior` samples. It does not use or imply measured real-chain accuracy.
- `ai-oracle/app/training/train_graph_temporal_model.py` splits the generated data, trains the fused model, and measures accuracy, macro precision/recall/F1, anomaly ROC-AUC, false-positive/negative rates, confusion matrix, and inference latency at prediction time. The saved report is marked `synthetic_dataset: true`.
- Defaults are `NORMAL_THRESHOLD=0.30` and `MALICIOUS_THRESHOLD=0.70`. Below the first is NORMAL/ALLOW; between thresholds is SUSPICIOUS/MONITOR by default; at or above the second is MALICIOUS/BLOCK. Set `SUSPICIOUS_ACTION=HOLD` to require administrator review instead of allowing while monitoring.
- Invalid PQ signatures, blocked wallets, replay indicators, and sender-identity mismatches are hard rejection conditions. The application derives sender identity from the authenticated user’s registered wallet rather than trusting a client-supplied sender.
- Rule indicators are logged alongside the model result. Admin review status/notes and transaction outcomes can support later labeled retraining; the app does not perform unvalidated online learning.

## Windows prerequisites

- Windows PowerShell and VS Code.
- Python 3.12 (64-bit), Node.js 20+, npm.
- MongoDB, either local or a development MongoDB URI.
- The Ganache local JSON-RPC chain started below.
- Internet access to install Python/npm packages and PyTorch CPU wheels.

PyTorch Geometric is intentionally not required. The small GraphSAGE message-passing layer is implemented with standard PyTorch tensor operations, avoiding PyG-specific Windows wheel selection.

## Run from PowerShell

Open a separate PowerShell terminal for each long-running service. The commands below assume the current project folder is:

```powershell
Set-Location 'D:\PostQuantum-Blockchain-Anomaly-System-Complete\PostQuantum-Blockchain-Anomaly-System-Complete'
```

### 1. Install blockchain packages

```powershell
Set-Location .\blockchain
npm ci
```

The package provides the local `ganache` runner and Hardhat contract deployment tools.

### 2. Create backend configuration

```powershell
Set-Location ..\backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Set `MONGODB_URI` to your development database. The deployment step writes the four deployed contract addresses into this file. Keep `KEY_ENCRYPTION_SECRET` stable after wallets are created. The example account key is for local development only.

For the Ganache runner below, set `BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545` and use the same funded development account for `BLOCKCHAIN_PRIVATE_KEY` as the key configured in the deployment step. The Ganache GUI's default port (`7545`) is a different chain.

### 3. Start Ganache — terminal 1

From the project root:

```powershell
Set-Location .\blockchain
npm run ganache -- --server.host 127.0.0.1 --server.port 8545 --chain.chainId 1337 --wallet.mnemonic 'test test test test test test test test test test test junk'
```

The project Ganache command uses local RPC `http://127.0.0.1:8545`, chain ID `1337`, and the deterministic Hardhat development mnemonic so the documented local development key is funded. Never reuse that mnemonic/key outside local testing.

### 4. Deploy contracts — terminal 2

Use the same documented local development key as the Ganache signer. From the project root:

```powershell
Set-Location .\blockchain
$env:PRIVATE_KEY = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80'
$env:GANACHE_RPC = 'http://127.0.0.1:8545'
npx hardhat run scripts/deploy.ts --network ganache
Remove-Item Env:\PRIVATE_KEY
Remove-Item Env:\GANACHE_RPC
```

Deployment grants the required contract roles to the backend signer and writes the deployed addresses to `backend/.env`. Restart the backend after deployment. Redeploy after restarting the local chain because Ganache resets its state.

### 5. Generate data and train the fused model — terminal 3

```powershell
Set-Location .\ai-oracle
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install torch==2.7.1 --index-url https://download.pytorch.org/whl/cpu
python -m pip install -r requirements.txt
python -m app.training.generate_graph_temporal_dataset --samples 5000 --seed 42
python -m app.training.train_graph_temporal_model --epochs 40 --seed 42
```

The CPU PyTorch wheel is a large download. Allow the installation to finish before closing the terminal. Dataset output is `ai-oracle/datasets/graph_temporal_transactions.npz`; the model and measured synthetic metrics are written under `ai-oracle/artifacts/`.

### 6. Start the AI Oracle — terminal 4

```powershell
Set-Location .\ai-oracle
.\.venv\Scripts\Activate.ps1
uvicorn main:app --host 127.0.0.1 --port 8000
```

The model must be trained before starting predictions. The service returns a clear error if its fused model artifact is absent. `GET http://127.0.0.1:8000/health` checks service health.

### 7. Install and start the PQ service — terminal 5

```powershell
Set-Location .\pq-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8001
```

The requirements pin `liboqs-python==0.16.0`. This library may bootstrap its native liboqs runtime at first import. The implemented signing algorithm defaults to ML-DSA-44; this is not Kyber/ML-KEM.

### 8. Start the backend — terminal 6

```powershell
Set-Location .\backend
npm ci
npm start
```

The backend requires MongoDB, Ganache, deployed contract addresses, AI Oracle at `http://127.0.0.1:8000`, and PQ service at `http://127.0.0.1:8001`. Check `http://127.0.0.1:5000/` for its health response.

### 9. Start the frontend — terminal 7

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`), register an account, and submit a transaction.

### Run the AI Oracle tests

```powershell
Set-Location .\ai-oracle
.\.venv\Scripts\Activate.ps1
python -m pytest -q
```

## Oracle API and audit data

The existing backend contract remains `POST /prediction/` with the existing canonical 44 numeric/boolean features. It now also accepts optional `graphNodes`, `graphEdges`, `transactionSequence`, `authenticatedSenderAddress`, and explicit rule indicators. The backend supplies graph/history context from MongoDB; requests without optional context are converted to a one-transaction graph and a padded single-event sequence, not fabricated transaction history.

The response retains the existing fields (`decision`, `riskScore`, `probability`, `confidence`, `reasons`) and includes `securityStatus`, `attackType`, `securitySignals`, per-class probabilities, and inference latency. Transaction records store the status, predicted attack type, model probabilities, rule signals, and explanatory reasons. Suspicious `MONITOR` decisions are permitted but retained with their risk indicators; `HOLD` maps to the existing administrator-review workflow.

## Test coverage and limitations

The AI Oracle tests cover API health/validation, graph/sequence tensor shape, invalid-PQ hard rejection, replay nonce detection, sender spoofing detection, and malicious-risk blocking. Backend and Solidity tests remain component-specific. The synthetic classifier metrics are not real-world performance claims.

The development system screens transactions before its backend submits them; it is not an Ethereum validator or mempool firewall. Flash-loan-like detection is a heuristic over transaction context, not proof of atomic bundle execution. Replay checks need a trustworthy nonce/replay-history signal. Unknown/absent evidence is not represented as a verified real-world attack. Local Ganache data resets when the chain restarts.

## Troubleshooting

- **Oracle says fused model artifact missing:** run dataset generation and model training from `ai-oracle/` before starting the API.
- **PyTorch install is slow or fails:** use Python 3.12 64-bit and the CPU wheel command above; do not install PyTorch Geometric for this implementation.
- **`uvicorn` unavailable:** activate the correct component `.venv` and install that component’s `requirements.txt`.
- **PQC key generation fails:** verify `pq-service` is running on port 8001 and that `liboqs-python==0.16.0` is installed in that service’s virtual environment. Remove any unrelated package named `oqs` if it shadows liboqs-python.
- **Backend reports missing environment settings:** check `backend/.env` against `backend/.env.example`; deploy the contracts to the same RPC/chain ID configured there.
- **No contract bytecode / reverted deployment:** start Ganache first and redeploy; ensure deployment RPC, backend RPC, and chain ID match.
- **MongoDB connection refused:** start MongoDB or set `MONGODB_URI` to an available development database.
- **Frontend CORS/API failure:** keep `CORS_ORIGIN` aligned with the Vite origin and the frontend API base URL aligned with the backend.

## Related architecture note

The earlier comparison is in [`docs/ARCHITECTURE_ALIGNMENT.md`](docs/ARCHITECTURE_ALIGNMENT.md). Its precomputed wallet reputation snapshot remains distinct from live fused GNN+LSTM transaction inference.

## License

MIT for the original application code where specified. Third-party dependencies, QuantumShield-derived artifacts, and included research data retain their respective licenses and attribution.

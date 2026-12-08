# ============================================================
# Post-Quantum Blockchain Anomaly Detection System
# ONE-COMMAND PROJECT LAUNCHER
# ============================================================

$ProjectRoot = $PSScriptRoot

Write-Host ""
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host " Post-Quantum Blockchain Security System" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host ""


# ============================================================
# 1. CHECK / START MONGODB
# ============================================================

Write-Host "[1] Checking MongoDB..." -ForegroundColor Yellow

try {
    $mongo = Get-Service MongoDB -ErrorAction Stop

    if ($mongo.Status -ne "Running") {
        Write-Host "Starting MongoDB..." -ForegroundColor Yellow
        Start-Service MongoDB
    }

    Write-Host "MongoDB: Running" -ForegroundColor Green
}
catch {
    Write-Host "MongoDB service not found. Make sure MongoDB is running." -ForegroundColor Red
}


# ============================================================
# 2. START GANACHE
# ============================================================

Write-Host ""
Write-Host "[2] Starting Blockchain / Ganache..." -ForegroundColor Yellow

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$ProjectRoot\blockchain'; Write-Host '=== GANACHE BLOCKCHAIN ===' -ForegroundColor Cyan; npm run ganache"
)

Write-Host "Waiting for Ganache..." -ForegroundColor DarkGray

Start-Sleep -Seconds 5


# ============================================================
# 3. DEPLOY SMART CONTRACTS
# ============================================================

Write-Host ""
Write-Host "[3] Deploying Smart Contracts..." -ForegroundColor Yellow

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$ProjectRoot\blockchain'; Write-Host '=== SMART CONTRACT DEPLOYMENT ===' -ForegroundColor Cyan; npx hardhat compile; npx hardhat run scripts/deploy.ts --network localhost"
)

Start-Sleep -Seconds 3


# ============================================================
# 4. START PQ SERVICE
# ============================================================

Write-Host ""
Write-Host "[4] Starting Post-Quantum Service..." -ForegroundColor Yellow

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$ProjectRoot\pq-service'; Write-Host '=== POST-QUANTUM SERVICE ===' -ForegroundColor Cyan; .\.venv\Scripts\Activate.ps1; python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001"
)


# ============================================================
# 5. START AI ORACLE
# ============================================================

Write-Host ""
Write-Host "[5] Starting AI Oracle..." -ForegroundColor Yellow

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$ProjectRoot\ai-oracle'; Write-Host '=== AI ORACLE ===' -ForegroundColor Cyan; .\.venv\Scripts\Activate.ps1; python -m uvicorn main:app --host 127.0.0.1 --port 8000"
)


# ============================================================
# 6. START BACKEND
# ============================================================

Write-Host ""
Write-Host "[6] Starting Backend..." -ForegroundColor Yellow

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$ProjectRoot\backend'; Write-Host '=== BACKEND ===' -ForegroundColor Cyan; npm run dev"
)


# ============================================================
# 7. START FRONTEND
# ============================================================

Write-Host ""
Write-Host "[7] Starting Frontend..." -ForegroundColor Yellow

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$ProjectRoot\frontend'; Write-Host '=== FRONTEND ===' -ForegroundColor Cyan; npm run dev"
)


# ============================================================
# COMPLETE
# ============================================================

Start-Sleep -Seconds 2

Write-Host ""
Write-Host "=============================================" -ForegroundColor Green
Write-Host " ALL SERVICES STARTED" -ForegroundColor Green
Write-Host "=============================================" -ForegroundColor Green
Write-Host ""

Write-Host "Frontend     : http://localhost:5173" -ForegroundColor White
Write-Host "Backend      : http://localhost:5000" -ForegroundColor White
Write-Host "AI Oracle    : http://127.0.0.1:8000" -ForegroundColor White
Write-Host "PQ Service   : http://127.0.0.1:8001" -ForegroundColor White
Write-Host "Blockchain   : http://127.0.0.1:8545" -ForegroundColor White

Write-Host ""
Write-Host "Open: http://localhost:5173" -ForegroundColor Cyan
Write-Host ""
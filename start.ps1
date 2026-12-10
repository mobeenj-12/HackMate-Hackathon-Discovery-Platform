$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$backendDir = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"
$venvPython = Join-Path $backendDir ".venv\Scripts\python.exe"
$backendHealthUrl = "http://127.0.0.1:8001/health"
$frontendUrl = "http://localhost:5173"
$backendOutLog = Join-Path $env:TEMP "hackmate-backend-$PID.out.log"
$backendErrLog = Join-Path $env:TEMP "hackmate-backend-$PID.err.log"
$frontendOutLog = Join-Path $env:TEMP "hackmate-frontend-$PID.out.log"
$frontendErrLog = Join-Path $env:TEMP "hackmate-frontend-$PID.err.log"

$backendProcess = $null
$frontendProcess = $null
$backendStartedByScript = $false
$frontendStartedByScript = $false

function Get-ProcessTreeIds([int]$ParentId) {
    $children = @(
        Get-CimInstance -ClassName Win32_Process -Filter "ParentProcessId = $ParentId" -ErrorAction SilentlyContinue |
            ForEach-Object { $_.ProcessId }
    )
    foreach ($childId in $children) {
        Get-ProcessTreeIds $childId
        Write-Output $childId
    }
}

function Stop-ManagedProcess([System.Diagnostics.Process]$Process, [int]$Port) {
    if ($null -eq $Process) {
        return
    }
    if ($Process.HasExited) {
        $listenerIds = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
            ForEach-Object { $_.OwningProcess })
        foreach ($listenerId in $listenerIds) {
            Stop-Process -Id $listenerId -Force -ErrorAction SilentlyContinue
        }
        return
    }
    $ids = @(Get-ProcessTreeIds $Process.Id) + @($Process.Id)
    foreach ($id in $ids) {
        Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
    }
}

function Test-BackendHealth {
    try {
        $response = Invoke-RestMethod -Uri $backendHealthUrl -Method Get -TimeoutSec 2
        return $response.status -eq "healthy"
    }
    catch {
        return $false
    }
}

function Wait-ForBackend([int]$TimeoutSeconds) {
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    Write-Host "Waiting for backend health..." -ForegroundColor Yellow
    while ((Get-Date) -lt $deadline) {
        if (Test-BackendHealth) {
            return
        }
        if ($backendStartedByScript -and $backendProcess.HasExited) {
            $details = @()
            if (Test-Path $backendOutLog) { $details += Get-Content $backendOutLog -Raw }
            if (Test-Path $backendErrLog) { $details += Get-Content $backendErrLog -Raw }
            throw "FastAPI exited before becoming healthy.`n$($details -join "`n")"
        }
        Start-Sleep -Milliseconds 500
    }
    throw "Backend did not become healthy within $TimeoutSeconds seconds."
}

function Wait-ForFrontend([int]$TimeoutSeconds) {
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    Write-Host "Waiting for frontend..." -ForegroundColor Yellow
    while ((Get-Date) -lt $deadline) {
        try {
            Invoke-WebRequest -Uri $frontendUrl -UseBasicParsing -TimeoutSec 2 | Out-Null
            return
        }
        catch {
            if ($frontendProcess.HasExited) {
                $details = @()
                if (Test-Path $frontendOutLog) { $details += Get-Content $frontendOutLog -Raw }
                if (Test-Path $frontendErrLog) { $details += Get-Content $frontendErrLog -Raw }
                throw "Vite exited before becoming ready.`n$($details -join "`n")"
            }
            Start-Sleep -Milliseconds 500
        }
    }
    throw "Frontend did not become ready within $TimeoutSeconds seconds."
}

function Show-StartupFailure([string]$Label, [string]$OutputLog, [string]$ErrorLog) {
    Write-Host "`n$Label" -ForegroundColor Red
    foreach ($log in @($OutputLog, $ErrorLog)) {
        if (Test-Path $log) {
            $content = Get-Content $log -Raw
            if ($content) {
                Write-Host $content
            }
        }
    }
}

try {
    Write-Host "========================================================" -ForegroundColor Cyan
    Write-Host "             Starting HackMate Full Stack              " -ForegroundColor Cyan
    Write-Host "========================================================" -ForegroundColor Cyan

    if (-not (Test-Path $venvPython)) {
        Write-Host "Creating backend virtual environment..." -ForegroundColor Yellow
        if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
            throw "Python was not found. Install Python 3.10+ and ensure 'python' is on PATH."
        }
        & python -m venv $backendDir\.venv
        if ($LASTEXITCODE -ne 0) {
            throw "Could not create backend virtual environment."
        }
    }

    Write-Host "Installing/verifying backend dependencies..." -ForegroundColor Yellow
    & $venvPython -m pip install -r (Join-Path $backendDir "requirements.txt")
    if ($LASTEXITCODE -ne 0) {
        throw "Backend dependency installation failed."
    }

    if (-not (Test-Path (Join-Path $frontendDir "node_modules\.bin\vite.cmd"))) {
        Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
        Push-Location $frontendDir
        try {
            & npm.cmd install
            if ($LASTEXITCODE -ne 0) {
                throw "Frontend dependency installation failed."
            }
        }
        finally {
            Pop-Location
        }
    }

    if (Test-BackendHealth) {
        Write-Host "[OK] Reusing healthy backend already running on port 8001." -ForegroundColor Green
    }
    else {
        $backendListeners = @(Get-NetTCPConnection -LocalPort 8001 -State Listen -ErrorAction SilentlyContinue)
        if ($backendListeners.Count -gt 0) {
            throw "Port 8001 is already occupied by a process that did not pass the HackMate health check. Stop that process before starting HackMate."
        }

        Write-Host "[1/2] Starting FastAPI backend on http://127.0.0.1:8001..." -ForegroundColor Yellow
        $backendProcess = Start-Process -FilePath $venvPython `
            -ArgumentList @("-m", "uvicorn", "backend.app.main:app", "--host", "127.0.0.1", "--port", "8001") `
            -WorkingDirectory $root -PassThru -NoNewWindow `
            -RedirectStandardOutput $backendOutLog -RedirectStandardError $backendErrLog
        $backendStartedByScript = $true
        Wait-ForBackend 45
        Write-Host "[OK] Backend health check passed." -ForegroundColor Green
    }

    Write-Host "[2/2] Starting Vite frontend on http://localhost:5173..." -ForegroundColor Yellow
    $frontendProcess = Start-Process -FilePath $env:ComSpec `
        -ArgumentList @("/d", "/s", "/c", "npm.cmd run dev") `
        -WorkingDirectory $frontendDir -PassThru -NoNewWindow `
        -RedirectStandardOutput $frontendOutLog -RedirectStandardError $frontendErrLog
    $frontendStartedByScript = $true
    Wait-ForFrontend 45
    Write-Host "[OK] Frontend is ready." -ForegroundColor Green

    Write-Host ""
    Write-Host "========================================================" -ForegroundColor Green
    Write-Host "  HackMate is ready!" -ForegroundColor Green
    Write-Host "  Web app:   http://localhost:5173" -ForegroundColor Green
    Write-Host "  API docs:  http://127.0.0.1:8001/docs" -ForegroundColor Green
    Write-Host "  Press Ctrl+C to stop both services." -ForegroundColor Green
    Write-Host "========================================================" -ForegroundColor Green

    $backendUnavailableWarningShown = $false
    while ($true) {
        if ($frontendStartedByScript -and $frontendProcess.HasExited) {
            throw "Vite exited unexpectedly."
        }
        if ($backendStartedByScript -and $backendProcess.HasExited) {
            throw "FastAPI exited unexpectedly."
        }

        if (-not (Test-BackendHealth)) {
            if (-not $backendUnavailableWarningShown) {
                Write-Host "[WARN] Backend is temporarily unavailable. Retrying automatically..." -ForegroundColor Yellow
                $backendUnavailableWarningShown = $true
            }
        }
        elseif ($backendUnavailableWarningShown) {
            Write-Host "[OK] Backend connection recovered." -ForegroundColor Green
            $backendUnavailableWarningShown = $false
        }

        Start-Sleep -Seconds 2
    }
}
catch {
    Write-Host "`n[ERROR] $($_.Exception.Message)" -ForegroundColor Red
    if ($backendStartedByScript) {
        Show-StartupFailure "FastAPI output:" $backendOutLog $backendErrLog
    }
    if ($frontendStartedByScript) {
        Show-StartupFailure "Vite output:" $frontendOutLog $frontendErrLog
    }
    exit 1
}
finally {
    if ($frontendStartedByScript) {
        Stop-ManagedProcess $frontendProcess 5173
    }
    if ($backendStartedByScript) {
        Stop-ManagedProcess $backendProcess 8001
    }
    Remove-Item $backendOutLog, $backendErrLog, $frontendOutLog, $frontendErrLog -Force -ErrorAction SilentlyContinue
}

@echo off
setlocal EnableExtensions EnableDelayedExpansion
title SkyNetix Mission Control - Local Launcher

cd /d "%~dp0mission-control" || (
    echo [ERROR] mission-control folder not found next to this script.
    pause
    exit /b 1
)

where node >nul 2>nul || (
    echo [ERROR] Node.js is not installed or not in PATH.
    pause
    exit /b 1
)

if not exist "node_modules\" (
    echo [SkyNetix] Installing dependencies ^(first run^)...
    call npm install || (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

REM 1) Check ports 3000..3020 for an already-running SkyNetix instance first
set "EXISTING_PORT="
for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "$ports = 3000..3020; foreach ($p in $ports) { try { $r = Invoke-WebRequest -Uri ('http://127.0.0.1:' + $p) -UseBasicParsing -TimeoutSec 1 -ErrorAction Stop; if ($r.Content -match 'SkyNetix') { Write-Output $p; break } } catch {} }"`) do set "EXISTING_PORT=%%P"

if defined EXISTING_PORT (
    echo [SkyNetix] Already running on http://localhost:%EXISTING_PORT%
    start "" "http://localhost:%EXISTING_PORT%"
    exit /b 0
)

REM 2) Find the first free port in 3000..3020 (avoids conflict if 3000 is used by another app)
set "TARGET_PORT="
for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "foreach ($p in 3000..3020) { $used = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | Where-Object { $_.Port -eq $p }; if (-not $used) { Write-Output $p; break } }"`) do set "TARGET_PORT=%%P"

if not defined TARGET_PORT (
    echo [ERROR] No free port found between 3000 and 3020.
    pause
    exit /b 1
)

echo [SkyNetix] Starting local server on http://localhost:%TARGET_PORT% ...

REM 3) Launch a background watcher that opens the browser as soon as the server responds
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "for ($i=0; $i -lt 90; $i++) { try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:%TARGET_PORT%' -UseBasicParsing -TimeoutSec 1 -ErrorAction Stop; if ($r.StatusCode -ge 200) { Start-Process 'http://localhost:%TARGET_PORT%'; exit 0 } } catch {}; Start-Sleep -Milliseconds 500 }"

REM 4) Start Next.js dev server in this window (close window or Ctrl+C to stop)
call npm run dev -- -p %TARGET_PORT%

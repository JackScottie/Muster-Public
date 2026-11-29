@echo off
setlocal
cd /d "%~dp0"
set "PORT=5250"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found on PATH. Install Node.js 20+ and try again.
  pause
  exit /b 1
)

rem Reuse a server that's already running; otherwise start one.
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 http://127.0.0.1:%PORT%/health | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
  echo Starting Muster on http://127.0.0.1:%PORT% ...
  start "Muster server" /min cmd /c "node server.mjs"
  powershell -NoProfile -Command "for ($i=0; $i -lt 40; $i++) { try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 http://127.0.0.1:%PORT%/health | Out-Null; exit 0 } catch { Start-Sleep -Milliseconds 250 } }; exit 1"
)
start "" "http://127.0.0.1:%PORT%/"
endlocal

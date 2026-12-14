@echo off
setlocal
cd /d "%~dp0"
if not exist worker-single-file.js (
    echo [ERROR] worker-single-file.js not found. Keep this script in the NodeLink project directory.
    pause
    exit /b 1
)
powershell.exe -NoProfile -Command "Set-Clipboard -LiteralPath 'worker-single-file.js'"
if errorlevel 1 (
    echo [ERROR] Could not copy the Worker to the clipboard.
    pause
    exit /b 1
)
echo Worker copied. In the Cloudflare Workers editor, select all and paste, then Deploy.
echo Bind a KV namespace named SUBSCRIPTIONS only if you need online subscription URLs.
pause

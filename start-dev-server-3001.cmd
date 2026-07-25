@echo off
cd /d "%~dp0"
set PORT=3001
set DISABLE_HMR=true
set HMR_PORT=24679
"C:\Program Files\nodejs\node.exe" "%~dp0node_modules\tsx\dist\cli.mjs" server.ts >> "%~dp0dev-server-3001.out.log" 2>> "%~dp0dev-server-3001.err.log"

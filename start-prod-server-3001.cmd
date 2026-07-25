@echo off
cd /d "%~dp0"
set PORT=3001
set NODE_ENV=production
"C:\Program Files\nodejs\node.exe" "%~dp0dist\server.cjs" >> "%~dp0prod-server-3001.out.log" 2>> "%~dp0prod-server-3001.err.log"

@echo off
title NexLift - arranque
cd /d "%~dp0"
echo Arrancando NexLift...
start "NexLift backend" powershell -NoExit -Command "$host.UI.RawUI.WindowTitle='NexLift backend'; Set-Location '%~dp0backend'; .\mvnw.cmd clean spring-boot:run 2>&1 | Tee-Object -FilePath '%~dp0backend\arranque.log'"
start "NexLift frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run start"
echo Esperando a que arranquen (1 o 2 minutos)...
timeout /t 90 /nobreak >nul
start "" http://localhost:4200
exit

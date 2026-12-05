@echo off
title NexLift - apagado
echo Apagando NexLift...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8081,4200 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { taskkill /PID $_ /T /F }"
taskkill /FI "WINDOWTITLE eq NexLift backend*" /T /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq NexLift frontend*" /T /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq ng serve*" /T /F >nul 2>nul
echo Listo: backend y frontend apagados.
timeout /t 3 >nul

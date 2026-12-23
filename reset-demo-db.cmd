@echo off
setlocal EnableExtensions

if "%DB_USER%"=="" set "DB_USER=root"
if "%DB_PASSWORD%"=="" (
    set /p DB_PASSWORD=Enter MySQL password for %DB_USER%: 
)

echo [Calibo Pulse] Resetting calibo_pulse database to a clean schema...
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u %DB_USER% -p"%DB_PASSWORD%" -e "DROP DATABASE IF EXISTS calibo_pulse; CREATE DATABASE calibo_pulse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
if errorlevel 1 (
    echo [ERROR] Could not reset database. Verify your MySQL password and ensure MYSQL80 is running.
    exit /b 1
)

echo [Calibo Pulse] Done! Now run .\start-backend.cmd to auto-create all tables and re-seed cleanly.

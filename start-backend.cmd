@echo off
setlocal EnableExtensions

cd /d "%~dp0backend"
if not exist "target\calibo-pulse-backend-1.0.0.jar" (
    echo [Calibo Pulse] Building backend JAR for the first time...
    call .\mvnw.cmd package -DskipTests
    if errorlevel 1 exit /b 1
)

if "%DB_PASSWORD%"=="" (
    set /p DB_PASSWORD=Enter MySQL root password: 
)

echo [Calibo Pulse] Starting backend directly with java -jar (no Maven overhead)...
java -jar "target\calibo-pulse-backend-1.0.0.jar"

@echo off
setlocal EnableExtensions

set "SCRIPT_DIR=%~dp0"
set "MAVEN_VERSION=3.9.9"
set "WRAPPER_HOME=%USERPROFILE%\.m2\wrapper\dists\apache-maven-%MAVEN_VERSION%"
set "MVN_BIN=%WRAPPER_HOME%\apache-maven-%MAVEN_VERSION%\bin\mvn.cmd"

if not exist "%MVN_BIN%" (
    echo [Calibo Pulse] Maven %MAVEN_VERSION% not found locally. Downloading into %WRAPPER_HOME%...
    powershell -NoProfile -ExecutionPolicy Bypass -Command ^
        "$ErrorActionPreference='Stop';" ^
        "New-Item -ItemType Directory -Force -Path '%WRAPPER_HOME%' | Out-Null;" ^
        "$zip='%WRAPPER_HOME%\apache-maven-%MAVEN_VERSION%-bin.zip';" ^
        "Invoke-WebRequest -Uri 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/%MAVEN_VERSION%/apache-maven-%MAVEN_VERSION%-bin.zip' -OutFile $zip;" ^
        "Expand-Archive -Path $zip -DestinationPath '%WRAPPER_HOME%' -Force;" ^
        "Remove-Item -Path $zip -Force;"
    if errorlevel 1 (
        echo [ERROR] Failed to download Maven %MAVEN_VERSION%. Check your internet connection.
        exit /b 1
    )
)

call "%MVN_BIN%" %*
exit /b %ERRORLEVEL%

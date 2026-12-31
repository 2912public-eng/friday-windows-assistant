@echo off
rem Double-click to make the Friday installer. Needs Windows 10/11 and an internet connection.
setlocal
cd /d "%~dp0"
set "PATH=%ProgramFiles%\dotnet;%PATH%"
set "BASH=%ProgramFiles%\Git\bin\bash.exe"
set "PWSH=%ProgramFiles%\PowerShell\7\pwsh.exe"

echo [1/4] Checking build tools...
dotnet --list-sdks 2>nul | findstr /b "10." >nul || winget install -e --id Microsoft.DotNet.SDK.10
if not exist "%BASH%" winget install -e --id Git.Git
if not exist "%PWSH%" winget install -e --id Microsoft.PowerShell
dotnet --list-sdks 2>nul | findstr /b "10." >nul || goto fail
if not exist "%BASH%" goto fail
if not exist "%PWSH%" goto fail

echo [2/4] Downloading the voice models...
"%BASH%" scripts/get-models.sh small || goto fail

echo [3/4] Building the installer. This takes several minutes...
"%PWSH%" -NoProfile -ExecutionPolicy Bypass -File scripts\package.ps1 || goto fail

echo [4/4] Done. Your installer is in the dist\release folder.
start "" "%~dp0dist\release"
pause
exit /b 0

:fail
echo.
echo The build stopped. Copy the messages above and send them to get help.
pause
exit /b 1

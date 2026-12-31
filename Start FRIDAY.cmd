@echo off
rem Opens FRIDAY. If it is already open, this brings its cockpit back.
cd /d "%~dp0"
if not exist "dist\v2\FridaySpatial.exe" (echo FRIDAY is not built yet. Run setup.ps1 first. & pause & exit /b 1)
tasklist /fi "imagename eq Friday.exe" | find /i "Friday.exe" >nul && "dist\app\friday-cli.exe" quit >nul
start "" "dist\v2\FridaySpatial.exe"

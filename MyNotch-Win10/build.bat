@echo off
setlocal
cd /d "%~dp0"
echo [1/3] Installing dependencies...
call npm install
if errorlevel 1 goto :failed
echo [2/3] Building React and Electron sources...
call npm run build
if errorlevel 1 goto :failed
echo [3/3] Packaging Windows 10 x64 installer...
call npx electron-builder --win nsis --x64
if errorlevel 1 goto :failed
if not exist "dist" mkdir "dist"
set "INSTALLER="
for %%F in ("release\MyNotch-Setup-*.exe") do set "INSTALLER=%%~fF"
if not defined INSTALLER (
  echo ERROR: Installer was not found in the release folder.
  goto :failed
)
copy /Y "%INSTALLER%" "dist\MyNotch-Setup.exe" >nul
if errorlevel 1 goto :failed
echo.
echo BUILD COMPLETE: %CD%\dist\MyNotch-Setup.exe
pause
exit /b 0
:failed
echo.
echo BUILD FAILED. Review the error above.
pause
exit /b 1

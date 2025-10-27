@echo off
echo ========================================
echo   Pronunciation Assessment App
echo ========================================
echo.

echo Checking if .env file exists...
if not exist "backend\.env" (
    echo ERROR: .env file not found!
    echo Please create backend\.env file with your Azure credentials.
    echo See backend\.env.example for template.
    echo.
    pause
    exit /b 1
)

echo Starting Backend Server...
start cmd /k "cd backend && npm start"

timeout /t 3 /nobreak > nul

echo Starting Frontend Application...
start cmd /k "cd frontend && npm start"

echo.
echo ========================================
echo Both servers are starting...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo ========================================
echo.
echo Press any key to exit this window (servers will keep running)...
pause > nul


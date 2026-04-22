@echo off
REM Quick Start Script for SplitWise Pro
REM Run this script from the splitwise_app_py directory

echo.
echo ================================
echo SplitWise Pro - Quick Start
echo ================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python from https://www.python.org/
    pause
    exit /b 1
)

echo Checking Python installation... OK
echo.

REM Check if Flask is installed
python -c "import flask" >nul 2>&1
if errorlevel 1 (
    echo Installing Flask...
    pip install -r requirements.txt
    if errorlevel 1 (
        echo ERROR: Failed to install requirements
        pause
        exit /b 1
    )
    echo Installation complete!
) else (
    echo Flask is already installed
)

echo.
echo Starting SplitWise Pro...
echo Opening browser to http://localhost:5000
echo.
echo Press Ctrl+C in this window to stop the server
echo.

timeout /t 2 >nul
start http://localhost:5000

python app.py

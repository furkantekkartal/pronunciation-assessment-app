#!/bin/bash

echo "========================================"
echo "  Pronunciation Assessment App"
echo "========================================"
echo ""

# Check if .env file exists
if [ ! -f "backend/.env" ]; then
    echo "ERROR: .env file not found!"
    echo "Please create backend/.env file with your Azure credentials."
    echo "See backend/.env.example for template."
    echo ""
    exit 1
fi

echo "Starting Backend Server..."
cd backend
npm start &
BACKEND_PID=$!
cd ..

echo "Waiting 3 seconds for backend to start..."
sleep 3

echo "Starting Frontend Application..."
cd frontend
npm start &
FRONTEND_PID=$!
cd ..

echo ""
echo "========================================"
echo "Both servers are running!"
echo "Backend: http://localhost:5000 (PID: $BACKEND_PID)"
echo "Frontend: http://localhost:3000 (PID: $FRONTEND_PID)"
echo "========================================"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait for user interrupt
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT
wait


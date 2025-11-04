#!/bin/bash

echo "🛑 Parando Fidelidade Sustentável..."
echo "===================================="
echo ""

# Ler PIDs
if [ -f /tmp/backend.pid ]; then
    BACKEND_PID=$(cat /tmp/backend.pid)
    echo "🔴 Parando Backend (PID $BACKEND_PID)..."
    kill $BACKEND_PID 2>/dev/null || echo "Backend já estava parado"
    rm /tmp/backend.pid
fi

if [ -f /tmp/frontend.pid ]; then
    FRONTEND_PID=$(cat /tmp/frontend.pid)
    echo "🔴 Parando Frontend (PID $FRONTEND_PID)..."
    kill $FRONTEND_PID 2>/dev/null || echo "Frontend já estava parado"
    rm /tmp/frontend.pid
fi

# Parar PostgreSQL
echo "🔴 Parando PostgreSQL..."
docker stop fidelidade-postgres 2>/dev/null || echo "PostgreSQL já estava parado"
docker rm fidelidade-postgres 2>/dev/null || true

echo ""
echo "✅ Tudo parado!"

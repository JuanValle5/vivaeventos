#!/usr/bin/env bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo "Deteniendo microservicios y frontend de VivaEventos..."

# Matar procesos Java de los microservicios
pkill -f "vivaeventos.*SNAPSHOT.jar" || true
pkill -f "auth-service" || true
pkill -f "event-service" || true
pkill -f "order-service" || true
pkill -f "payment-service" || true
pkill -f "ticket-service" || true
pkill -f "notification-service" || true
pkill -f "gateway-service" || true

# Matar servidor Vite
pkill -f "vite" || true

# Limpiar archivos PID
rm -f "$SCRIPT_DIR/logs/"*.pid 2>/dev/null || true

echo "Todos los servicios y el frontend han sido detenidos con éxito."

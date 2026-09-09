#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

mkdir -p "$SCRIPT_DIR/logs"

echo "=========================================================="
echo "    VIVAEVENTOS - INICIANDO INFRAESTRUCTURA Y SERVICIOS   "
echo "=========================================================="

# 1. Verificar Docker
echo "1. Verificando contenedores de infraestructura..."
docker compose up -d

# 2. Iniciar Microservicios Java
JVM_OPTS="-Xms128m -Xmx384m"

services=(
  "auth-service:8081"
  "event-service:8082"
  "order-service:8083"
  "payment-service:8084"
  "ticket-service:8085"
  "notification-service:8086"
  "gateway-service:8080"
)

echo -e "\n2. Iniciando microservicios en segundo plano..."

for s in "${services[@]}"; do
  NAME="${s%%:*}"
  PORT="${s##*:}"
  JAR="$SCRIPT_DIR/$NAME/target/$NAME-1.0.0-SNAPSHOT.jar"

  if [ -f "$JAR" ]; then
    echo " -> Iniciando $NAME en puerto $PORT..."
    setsid java $JVM_OPTS -jar "$JAR" > "$SCRIPT_DIR/logs/$NAME.log" 2>&1 < /dev/null &
    echo $! > "$SCRIPT_DIR/logs/$NAME.pid"
  else
    echo " [!] No se encontró el JAR para $NAME. Compilando..."
    mvn clean package -DskipTests -pl "$NAME"
    setsid java $JVM_OPTS -jar "$JAR" > "$SCRIPT_DIR/logs/$NAME.log" 2>&1 < /dev/null &
    echo $! > "$SCRIPT_DIR/logs/$NAME.pid"
  fi

done

# 3. Esperar que el Gateway responda
echo -e "\n3. Esperando que el Gateway (:8080) esté listo..."
MAX_ATTEMPTS=45
ATTEMPT=0
until curl -s http://localhost:8080/actuator/health >/dev/null 2>&1 || [ $ATTEMPT -ge $MAX_ATTEMPTS ]; do
  ATTEMPT=$((ATTEMPT + 1))
  sleep 2
  echo -n "."
done
echo ""

if [ $ATTEMPT -ge $MAX_ATTEMPTS ]; then
  echo " [!] Advertencia: El Gateway tardó más de lo esperado en responder. Revisa logs/gateway.log"
else
  echo " ✓ API Gateway respondiendo en http://localhost:8080"
fi

# 4. Iniciar Frontend
echo -e "\n4. Iniciando servidor frontend Vite..."
setsid npm --prefix "$SCRIPT_DIR/frontend" run dev -- --host 0.0.0.0 > "$SCRIPT_DIR/logs/frontend.log" 2>&1 < /dev/null &
echo $! > "$SCRIPT_DIR/logs/frontend.pid"
sleep 2


echo -e "\n=========================================================="
echo "           SISTEMA COMPLETO EN EJECUCIÓN                  "
echo "=========================================================="
echo " 🌐 Frontend Web:       http://localhost:5173"
echo " 🚪 API Gateway:        http://localhost:8080"
echo " 🐇 RabbitMQ Panel:     http://localhost:15672 (guest/guest)"
echo " ✉️ Mailpit Correos:    http://localhost:8025"
echo " 📂 Logs:               $SCRIPT_DIR/logs/*.log"
echo "=========================================================="

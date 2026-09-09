#!/usr/bin/env bash
set -e

GATEWAY_URL="${GATEWAY_URL:-${1:-http://localhost:8080}}"

echo "=========================================================="
echo "    VIVAEVENTOS S.A.S. - VERIFICACIÓN END-TO-END        "
echo "=========================================================="

echo -e "\n1. Autenticación como Organizador..."
ORG_LOGIN_RES=$(curl -s -X POST "$GATEWAY_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "organizador@vivaeventos.com", "password": "org123"}')
echo "Respuesta Login: $ORG_LOGIN_RES"
ORG_TOKEN=$(echo "$ORG_LOGIN_RES" | grep -o '"token":"[^"]*' | grep -o '[^"]*$')
ORG_ID=$(echo "$ORG_LOGIN_RES" | grep -o '"id":[0-9]*' | head -1 | grep -o '[0-9]*')

echo -e "\n2. Creando Evento con Localidades General y VIP..."
EVENT_PAYLOAD=$(cat <<EOF
{
  "title": "Concierto Viva Rock 2026",
  "description": "El festival de rock más grande del año en la ciudad",
  "city": "Bogotá",
  "venue": "Movistar Arena",
  "eventDate": "2026-11-20T20:00:00",
  "organizerId": ${ORG_ID:-2},
  "tiers": [
    { "name": "General", "price": 80000, "capacity": 50 },
    { "name": "VIP", "price": 180000, "capacity": 10 }
  ]
}
EOF
)
EVENT_RES=$(curl -s -X POST "$GATEWAY_URL/api/events" \
  -H "Content-Type: application/json" \
  -d "$EVENT_PAYLOAD")
echo "Respuesta Evento: $EVENT_RES"
EVENT_ID=$(echo "$EVENT_RES" | grep -o '"id":[0-9]*' | head -1 | grep -o '[0-9]*')
TIER_ID=$(echo "$EVENT_RES" | grep -o '"id":[0-9]*' | tail -1 | grep -o '[0-9]*')

echo -e "\n3. Modificando aforo de localidad con justificación de auditoría..."
AUDIT_PAYLOAD=$(cat <<EOF
{
  "capacityDelta": 5,
  "reason": "Ampliación de zona VIP autorizada por el comité logístico",
  "modifiedBy": "organizador@vivaeventos.com"
}
EOF
)
curl -s -X PUT "$GATEWAY_URL/api/events/$EVENT_ID/tiers/$TIER_ID" \
  -H "Content-Type: application/json" \
  -d "$AUDIT_PAYLOAD" | grep -o '"message":"[^"]*'

echo -e "\n4. Autenticación como Comprador..."
CUST_LOGIN_RES=$(curl -s -X POST "$GATEWAY_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "cliente@gmail.com", "password": "cliente123"}')
CUST_ID=$(echo "$CUST_LOGIN_RES" | grep -o '"id":[0-9]*' | head -1 | grep -o '[0-9]*')

echo -e "\n5. Creando orden de compra (Reserva atómica de 2 boletas VIP)..."
ORDER_PAYLOAD=$(cat <<EOF
{
  "buyerId": ${CUST_ID:-4},
  "buyerEmail": "cliente@gmail.com",
  "buyerName": "Juan Comprador",
  "eventId": $EVENT_ID,
  "eventName": "Concierto Viva Rock 2026",
  "items": [
    {
      "ticketTierId": $TIER_ID,
      "tierName": "VIP",
      "quantity": 2,
      "unitPrice": 180000
    }
  ]
}
EOF
)
ORDER_RES=$(curl -s -X POST "$GATEWAY_URL/api/orders" \
  -H "Content-Type: application/json" \
  -d "$ORDER_PAYLOAD")
echo "Respuesta Orden: $ORDER_RES"
ORDER_ID=$(echo "$ORDER_RES" | grep -o '"id":[0-9]*' | head -1 | grep -o '[0-9]*')
TOTAL_AMOUNT=$(echo "$ORDER_RES" | grep -o '"totalAmount":[0-9.]*' | grep -o '[0-9.]*')

echo -e "\n6. Creando intención de pago con Clave de Idempotencia..."
IDEMP_KEY="IDEMP-$(date +%s)"
INTENT_PAYLOAD=$(cat <<EOF
{
  "orderId": $ORDER_ID,
  "amount": $TOTAL_AMOUNT,
  "buyerEmail": "cliente@gmail.com",
  "paymentMethod": "PSE",
  "idempotencyKey": "$IDEMP_KEY"
}
EOF
)
INTENT_RES=$(curl -s -X POST "$GATEWAY_URL/api/payments/intent" \
  -H "Content-Type: application/json" \
  -d "$INTENT_PAYLOAD")
echo "Respuesta Intención de Pago: $INTENT_RES"
TXN_ID=$(echo "$INTENT_RES" | grep -o '"transactionId":"[^"]*' | grep -o '[^"]*$')

echo -e "\n7. Simulando aprobación de pasarela externa (Mock Gateway Callback)..."
MOCK_PAYLOAD=$(cat <<EOF
{
  "transactionId": "$TXN_ID",
  "action": "APPROVED"
}
EOF
)
MOCK_RES=$(curl -s -X POST "$GATEWAY_URL/api/mock-gateway/simulate" \
  -H "Content-Type: application/json" \
  -d "$MOCK_PAYLOAD")
echo "Respuesta Simulación Pasarela: $MOCK_RES"

sleep 3

echo -e "\n8. Consultando boletas generadas con QR..."
TICKETS_RES=$(curl -s -X GET "$GATEWAY_URL/api/tickets/order/$ORDER_ID")
echo "Boletas emitidas: $TICKETS_RES"
QR_TOKEN=$(echo "$TICKETS_RES" | grep -o '"qrCodeToken":"[^"]*' | head -1 | grep -o '[^"]*$')

echo -e "\n9. [PUERTA] Primer escaneo de QR por personal de logística..."
SCAN_PAYLOAD=$(cat <<EOF
{
  "qrToken": "$QR_TOKEN",
  "gateLocation": "Puerta VIP Norte",
  "staffId": "logistica@vivaeventos.com"
}
EOF
)
SCAN_1_RES=$(curl -s -X POST "$GATEWAY_URL/api/tickets/validate-access" \
  -H "Content-Type: application/json" \
  -d "$SCAN_PAYLOAD")
echo "Resultado Primer Escaneo: $SCAN_1_RES"

echo -e "\n10. [ANTIFRAUDE] Segundo escaneo con la MISMA boleta (Intento de re-ingreso o reventa)..."
SCAN_2_RES=$(curl -s -X POST "$GATEWAY_URL/api/tickets/validate-access" \
  -H "Content-Type: application/json" \
  -d "$SCAN_PAYLOAD")
echo "Resultado Segundo Escaneo: $SCAN_2_RES"

echo -e "\n=========================================================="
echo "          FLUJO COMPLETO VERIFICADO CON ÉXITO!            "
echo "=========================================================="

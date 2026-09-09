# VivaEventos S.A.S. - Plataforma de Boletería y Eventos

Backend en arquitectura de microservicios construido con **Java 21**, **Spring Boot 3.3.4**, **PostgreSQL**, **RabbitMQ**, **Docker** y **Mailpit**.

---

## 🏗️ Arquitectura y Microservicios

| Microservicio | Puerto | Descripción | Base de Datos / Broker |
| :--- | :---: | :--- | :--- |
| **`gateway-service`** | `8080` | Punto de entrada unificado, enrutamiento perimetral, CORS | Netty / Spring Cloud Gateway |
| **`auth-service`** | `8081` | Registro, Login, RBAC (`ADMIN`, `ORGANIZER`, `CUSTOMER`, `LOGISTICS`) y emisión de JWT | PostgreSQL (`viva_auth_db`) |
| **`event-service`** | `8082` | Catálogo de eventos, precios, cupos, auditoría de cambios y cupones | PostgreSQL (`viva_event_db`) |
| **`order-service`** | `8083` | Reserva atómica anti-sobreventa, órdenes de compra y expiración por TTL | PostgreSQL (`viva_order_db`) / RabbitMQ |
| **`payment-service`**| `8084` | Mock Sandbox de pagos, control de idempotencia y recepción de webhooks | PostgreSQL (`viva_payment_db`) / RabbitMQ |
| **`ticket-service`** | `8085` | Emisión de boletas individuales con QR firmado (JWT) y validación en puerta | PostgreSQL (`viva_ticket_db`) / RabbitMQ |
| **`notification-service`** | `8086` | Envío asíncrono de correos con boletas y QR incrustado (tolerante a fallos) | Mailpit SMTP / RabbitMQ |

---

## 🚀 Puesta en Marcha Rápida

### 1. Levantar la Infraestructura Base
```bash
cd /home/juanjo/vivaeventos-backend
docker compose up -d
```
Esto iniciará:
* **PostgreSQL (5432):** Con las 5 bases de datos independientes inicializadas.
* **RabbitMQ (5672 y 15672):** Panel web en `http://localhost:15672` (usuario: `guest`, clave: `guest`).
* **Mailpit (1025 y 8025):** Bandeja web de correos en `http://localhost:8025`.

### 2. Compilar el Proyecto
```bash
mvn clean install -DskipTests
```

### 3. Ejecutar los Microservicios
Puedes iniciar cada microservicio individualmente con Maven:
```bash
# Terminal 1: Gateway
mvn spring-boot:run -pl gateway-service

# Terminal 2: Auth
mvn spring-boot:run -pl auth-service

# Terminal 3: Event
mvn spring-boot:run -pl event-service

# Terminal 4: Order
mvn spring-boot:run -pl order-service

# Terminal 5: Payment
mvn spring-boot:run -pl payment-service

# Terminal 6: Ticket
mvn spring-boot:run -pl ticket-service

# Terminal 7: Notification
mvn spring-boot:run -pl notification-service

# Terminal 8: Frontend (Web SPA en http://localhost:5173)
cd frontend && npm run dev
```

---


## 🧪 Flujo de Pruebas de Punta a Punta (End-to-End)

Hemos creado un script automatizado `test-flow.sh` para verificar el flujo completo de compra y validación en puerta:

```bash
chmod +x test-flow.sh
./test-flow.sh
```

El script valida:
1. **Autenticación:** Login con usuario organizador y cliente.
2. **Creación de Evento:** Creación de un concierto con cupos delimitados (General y VIP).
3. **Auditoría:** Modificación de cupo con motivo justificado y verificación en el log de auditoría.
4. **Reserva y Orden:** Compra con bloqueo temporal de aforo (anti-sobreventa).
5. **Intención de Pago & Idempotencia:** Envío de pago con `idempotencyKey` única.
6. **Simulación de Pasarela Mock:** Disparo de webhook `APPROVED`.
7. **Emisión de Boleta & QR:** Generación de boleta con JWT firmado.
8. **Validación en Puerta:**
   * Primer escaneo: **200 OK (Acceso Permitido)**.
   * Segundo escaneo con el mismo QR: **409 Conflict (Alerta de Fraude / Boleta ya utilizada)**.
9. **Notificaciones:** Recepción del correo con la boleta en Mailpit (`http://localhost:8025`).

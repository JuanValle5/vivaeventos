# VivaEventos - Frontend Web SPA

Interfaz de usuario moderna y responsiva construida con **React**, **Vite** y **Tailwind CSS v4** para consumir los microservicios de **VivaEventos S.A.S.** a través del API Gateway (`http://localhost:8080`).

---

## 🌟 Características Implementadas

1. **Catálogo de Eventos:**
   - Exploración de eventos con búsqueda en tiempo real y filtrado por ciudades.
   - Visualización de localidades (General, VIP), disponibilidad de cupos y precios.
2. **Flujo de Compra Atómica y Anti-Sobreventa:**
   - Selección de cantidad y localidad.
   - Validación interactiva de cupones de descuento.
   - Creación de orden con temporizador regresivo de 15 minutos (TTL).
   - Simulación de pasarela de pagos Sandbox con clave de idempotencia única.
   - Recepción asíncrona de boletas mediante eventos de RabbitMQ.
3. **Billetera de Boletas Digitales:**
   - Códigos QR generados en tiempo real con firma criptográfica JWT.
   - Detalle de comprador, fecha, hora y localidad.
   - Botón directo para probar escaneo en puerta.
4. **Panel de Organizador (Producción & Auditoría):**
   - Publicación de nuevos espectáculos y definición de localidades.
   - Ajuste de aforo (+/- cupos) con **justificación legal obligatoria** y trazabilidad en log de auditoría inmutable.
   - Generación de cupones promocionales con límite de usos y porcentaje de descuento.
5. **Control de Acceso en Puerta (Logística & Anti-Fraude):**
   - Escaneo o pegado de token QR con selección de puerta y operador.
   - Respuesta visual inmediata:
     - 🟢 **HTTP 200 OK**: Acceso permitido y bienvenida al asistente.
     - 🔴 **HTTP 409 Conflict**: Alerta de fraude por boleta ya utilizada o reventa.
   - Historial de lecturas de la sesión.
6. **Autenticación y Cambio Rápido de Roles (1-Click):**
   - Cliente (`cliente@gmail.com` / `cliente123`)
   - Organizador (`organizador@vivaeventos.com` / `org123`)
   - Logística (`logistica@vivaeventos.com` / `log123`)
   - Administrador (`admin@vivaeventos.com` / `admin123`)

---

## 🚀 Puesta en Marcha

### 1. Iniciar los Microservicios Backend
Asegúrate de que la infraestructura y los microservicios estén arriba:
```bash
# Desde la raíz del repositorio
docker compose up -d

# Iniciar Gateway y servicios
mvn spring-boot:run -pl gateway-service
mvn spring-boot:run -pl auth-service
mvn spring-boot:run -pl event-service
mvn spring-boot:run -pl order-service
mvn spring-boot:run -pl payment-service
mvn spring-boot:run -pl ticket-service
mvn spring-boot:run -pl notification-service
```

### 2. Iniciar el Frontend
```bash
cd frontend
npm install
npm run dev
```

La aplicación estará disponible en: **`http://localhost:5173`**
(El servidor de desarrollo de Vite redirige automáticamente las peticiones `/api/*` al Gateway en `http://localhost:8080`).

---

## 🛠️ Tecnologías Utilizadas
- **React 19**
- **Vite 8**
- **Tailwind CSS v4**
- **Lucide Icons**
- **QRCode.react**
- **Canvas-Confetti**

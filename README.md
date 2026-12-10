# Black Seat · app cliente (MVP)

Versión simplificada de la app cliente de Black Seat (`black-seat-apk`) para clientes que quieren
reservar con el mínimo de toques y de datos. Mismo valor: **reservar Detailing, Towing o Personal
Washing, pagar y ver mis reservas**. React + TypeScript + Vite + MUI, Storybook y Capacitor Android.
El design system es el mismo: ver `DESIGN.md`.

## Flujo

```
Splash → Bienvenida → Crear cuenta (nombre, correo, clave; teléfono opcional) | Entrar
Inicio · Reservas · Perfil   (barra inferior de 3 pestañas)

Inicio → toca una unidad
  1. Paquete    el más elegido (o el primero) ya seleccionado          → Continuar
  2. Cuándo     el primer día y hora disponibles ya elegidos            → Continuar
  3. Confirmar  tipo de vehículo, dónde (centro o dirección), subasta
                (solo Towing), Tarjeta / Pagar en sitio, total          → Confirmar reserva
  (Tarjeta) Pago con Stripe en una única pantalla siguiente
  Confirmación  BS-xxxx, fecha y hora → Ver mi reserva | Ir al inicio
```

| Flujo | Toques (datos recordados) |
|---|---|
| Detailing, pagar en sitio | **4**: unidad → Continuar → Continuar → Confirmar reserva |
| Personal Washing, pagar en sitio | 4 (la dirección viene recordada) |
| Towing | 4 + escribir lote y código (cambian en cada recogida, nunca se guardan) |
| Con tarjeta | +1 pantalla: datos de la tarjeta en Stripe → Pagar |

Lo recordado (este dispositivo, `localStorage` `bs-last-booking`): tipo de vehículo, «Marca y modelo»,
centro, dirección, subasta y método de pago. Se borra al cerrar sesión.

**Reservas**: una sola lista (Próximas arriba, Historial abajo). El detalle muestra estados, datos,
total y el comprobante en línea, y «Pagar» si un pago con tarjeta quedó pendiente. No hay «Cancelar»:
la API no tiene endpoint de cancelación.

**Perfil**: Tu perfil (nombre y teléfono), idioma ES/EN, apariencia clara/oscura/sistema, Ayuda por
WhatsApp, política de privacidad y cerrar sesión.

## Configuración

Copia `.env.example` a `.env.local`: `VITE_API_URL`, `VITE_API_KEY`, `VITE_STRIPE_PUBLISHABLE_KEY` y
`VITE_SUPPORT_WHATSAPP` (número con código de país, solo dígitos; vacío oculta «Ayuda»).

```
npm ci
npm run dev               # app web
npm run typecheck
npm run build
npm run storybook         # o npm run build-storybook
node scripts/booking-check.mjs   # cuerpo de POST /v1/bookings
node scripts/logic-check.mjs
```

## Bloqueo pendiente de la API: vehículo sin año, marca ni modelo

El MVP solo pide el **tipo** de vehículo. La API actual (`black-seat-api`, `VehicleInputDto`) todavía
exige `vehicle.year` (entero 1980–2100), `vehicle.make` y `vehicle.model` (no vacíos).

- El cuerpo de la reserva se arma **solo** en `toCreateBody` (`src/app/bookingModel.ts`), con un
  `TODO(api)` en el punto exacto. No se inventan datos.
- Mientras tanto, «Confirmar» ofrece un campo opcional plegado **«Agregar detalles» → Marca y modelo**
  (p. ej. «Toyota Corolla 2019»). Si se deja vacío, la API responde 400 en `vehicle.*` y la app lo dice
  claro y abre el campo. Lo escrito se recuerda para la próxima reserva.
- **Cambio necesario en la API**: hacer opcionales `year`, `make` y `model`. Con eso el campo puede quedar
  como opcional de verdad sin tocar nada más en la app.

Otras limitaciones conocidas:
- No hay endpoint de disponibilidad: los horarios son el horario comercial por unidad (domingo cerrado,
  Towing sábados solo por la mañana) con 2 h de anticipación (`src/app/availability.ts`).
- El estado de la dirección se envía fijo como `FL` (zona de servicio en el sur de Florida).
- Sin recuperación de contraseña (la API no la soporta): se resuelve por Ayuda/WhatsApp.

## Qué se eliminó respecto de `black-seat-apk`

- Acceso: onboarding, verificar código, nueva contraseña, permisos de ubicación y notificaciones,
  completar perfil, ingresar ubicación, inicio con Apple/Google.
- Explorar, búsqueda, filtros, ofertas, categorías, centros populares, guardados, ficha de servicio,
  galería, video, reseñas, cómo llegar, notificaciones, chat, llamadas.
- Reserva de 8–9 pasos: seleccionar/agregar vehículo, dirección, método de pago, agregar tarjeta,
  resumen con cupón, recibo aparte. Reemplazada por Paquete → Cuándo → Confirmar.
- Mis reservas con pestañas, seguimiento, ubicación en vivo, cancelar.
- Perfil: wallet, recargas, invitar amigos, métodos de pago, direcciones, contraseña, centro de ayuda.
- Componentes y stories sin uso (lado operador, escritorio, tablas, mapas de ruta, menús, etc.) y los
  mocks de esas pantallas. Se conservan los fundamentos y los componentes del design system en uso.

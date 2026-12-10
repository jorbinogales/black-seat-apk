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
  3. Confirmar  foto del vehículo, dónde (centro o dirección), subasta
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

Lo recordado (este dispositivo, `localStorage` `bs-last-booking`): la **última foto del vehículo** (precargada,
se puede cambiar con «Tomar otra»), centro, dirección (con su pin), subasta y método de pago. Se borra al cerrar sesión.

**Foto del vehículo** (obligatoria): `<input type="file" accept="image/*" capture="environment">`; en Android el
WebView abre la cámara por su file chooser (verificado en el teléfono: pide el permiso de cámara y abre la cámara del
sistema). Se comprime en el cliente (JPEG, lado mayor ≤ 1280 px, calidad 0.7) en `src/app/vehiclePhoto.ts`.

**Dirección** (Personal Washing y Towing; Detailing sigue con centro): al llegar a Confirmar la app pide el permiso
de ubicación; la dirección por defecto es la ubicación actual (reverse geocoding), con un mapa y un pin al centro que
se mueve (la dirección se busca al soltar), búsqueda de otra dirección y «Usar mi ubicación». Si la dirección recordada
está a menos de 150 m de la ubicación actual se conserva (tiene número de casa). Sin permiso, sin ubicación, sin red o
sin WebGL el mapa desaparece y quedan los campos calle, ciudad y ZIP con un aviso.

**Cómo llegar**: en el detalle de una reserva de Detailing, mapa del centro con la ruta desde la ubicación actual,
distancia y tiempo, y «Abrir en mi app de mapas» (`geo:` en Android; OpenStreetMap en web). En Personal Washing y
Towing, el mapa de la dirección elegida.

Servicios (gratis, sin API key, datos © OpenStreetMap contributors, atribución visible en pantalla):
mapa **MapLibre GL** con teselas vectoriales de **OpenFreeMap** (estilos `liberty` / `dark`), búsqueda y reverse
geocoding con **Photon** (`photon.komoot.io`, búsqueda con pausa de 450 ms; el reverse solo al soltar el pin) y rutas con
**OSRM** (`router.project-osrm.org`). Todo en `src/app/osm.ts`. El mapa no necesita ninguna key.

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

## Pendiente de la API (`TODO(api)`)

- **Foto del vehículo**: el cuerpo de la reserva se arma **solo** en `toCreateBody` (`src/app/bookingModel.ts`). Lleva
  `vehiclePhoto` (data URL JPEG) en lugar de `vehicle`. La API actual (`black-seat-api`, `VehicleInputDto`) todavía exige
  `vehicle.kind/year/make/model` y no tiene subida de fotos. Necesita: un endpoint de subida (multipart o URL firmada),
  `vehiclePhotoUrl` en la reserva y dejar de exigir `vehicle.*`. Hoy la foto solo funciona con la API demo.
- **Coordenadas**: `WireAddress` lleva `lat`/`lng` opcionales (`src/api/types.ts`); la API debe aceptarlos y guardarlos.
- **Demo/producción**: Photon y el OSRM público son servidores de demostración (uso razonable, sin SLA). Antes de salir
  hay que apuntar `PHOTON_URL` / `OSRM_URL` a instancias propias o a OpenRouteService (marcado con `ponytail:` en `osm.ts`).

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

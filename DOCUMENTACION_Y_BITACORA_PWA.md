# Documentación y Bitácora Técnica · PWA SIGEIU

Este documento registra la auditoría técnica de compatibilidad entre la PWA ciudadana (`PWA-SIGEIU`) y la API REST de SIGEIU (FastAPI + `IncidenciasMunicipalesDB`), así como los cambios aplicados para su integración en local y producción.

---

## 1. Configuración y variables de entorno

- **Configuración centralizada:** `src/config/app.config.ts` exporta:
  - `IS_DEMO_MODE`: `import.meta.env.VITE_DEMO_MODE !== 'false'`
  - `API_BASE_URL`: `import.meta.env.VITE_API_URL` (por defecto `http://127.0.0.1:8000/api/v1`, sin barra final)
  - `API_ORIGIN` y `resolveApiAssetUrl()` para resolver rutas relativas de archivos de evidencia devueltas por FastAPI.
- **Archivos de entorno:**
  - `.env.example`: plantilla pública con `VITE_DEMO_MODE=true` y `VITE_API_URL=http://127.0.0.1:8000/api/v1`.
  - `.env.local` (ignorado por Git vía `*.local`): configurado para pruebas locales contra FastAPI con `VITE_DEMO_MODE=false` y `VITE_API_URL=http://127.0.0.1:8000/api/v1`.

---

## 2. Contrato REST alineado (FastAPI `/api/v1`)

| Operación | Método y Ruta | Contrato enviado / esperado |
|---|---|---|
| Registro | `POST /auth/register` | `{ dni, nombres, apellidos, correo, celular, password }` |
| Inicio de sesión | `POST /auth/login` | `{ identifier, password }` → guarda `access_token` |
| Categorías | `GET /catalogos/categorias` | Mapea `id_categoria` y `nombre_categoria` al modelo interno (`id`, `nombre`) |
| Crear incidencia | `POST /incidencias` | `{ titulo, descripcion, ubicacion, referencia, id_categoria, latitud, longitud }` (espera `201 Created` e `id_incidencia`) |
| Subir evidencia | `POST /incidencias/{id_incidencia}/evidencias` | `multipart/form-data` con campo obligatorio `archivo` y opcional `descripcion` |
| Mis incidencias | `GET /incidencias/mis-reportes` | Lista normalizada de incidencias del ciudadano |
| Timeline público | `GET /incidencias/{id_incidencia}/timeline` | Estados e historial público (sin asumir comentarios internos del personal) |
| Evidencias | `GET /incidencias/{id_incidencia}/evidencias` | Lista de imágenes asociadas resueltas con `resolveApiAssetUrl()` |

---

## 3. Diagnóstico inicial y correcciones aplicadas

### 3.1 Red, sesión y manejo de errores (`src/services/api.ts`, `src/context/AuthContext.tsx`)
- **Problema detectado:** `api.ts` duplicaba la URL base, no manejaba respuestas `401 Unauthorized`, y mostraba errores `422` como `JSON.stringify` crudo. Al recargar en modo API, `currentUser` quedaba en `null` y `ProfilePage` renderizaba en blanco (`return null`).
- **Corrección:**
  - `api.ts` importa `API_BASE_URL` desde `src/config/app.config.ts`.
  - Se adjunta `Authorization: Bearer <access_token>` en rutas protegidas (evitando enviar tokens viejos a `/auth/login` y `/auth/register`).
  - Ante `401 Unauthorized` (fuera de `/auth/login`), se limpia `sigeiu_access_token` y `sigeiu_api_user_v1`, se notifica a `AuthContext` y se redirige a `/ingresar` con aviso de sesión expirada.
  - Se parsean arrays de validación `422` de FastAPI en mensajes legibles por campo.
  - `AuthContext` persiste `currentUser` en `localStorage` cuando llega en el login o extrae claims del JWT si el login solo devuelve `{ access_token, token_type }`. `ProfilePage` y `PortalLayout` muestran datos de respaldo seguros si `currentUser` es parcial o nulo.

### 3.2 Autenticación (`src/types/auth.types.ts`, `src/services/auth.service.ts`, `LoginPage.tsx`, `RegisterPage.tsx`)
- **Problema detectado:** `LoginPayload` enviaba `{ identificador, password }` en lugar de `{ identifier, password }`, y `RegisterPage` no validaba formato de teléfono.
- **Corrección:** Se actualizó `LoginPayload`, `authService.login`, `demoService.login` y `LoginPage.tsx` para usar `identifier`. Se agregó `isValidPhone` en `src/utils/validators.ts`.

### 3.3 Catálogos, incidencias y seguimiento (`categories.service.ts`, `reports.service.ts`, `evidence.service.ts`, páginas)
- **Problema detectado:**
  - `categories.service.ts` no mapeaba `id_categoria` / `nombre_categoria`.
  - `NewReportPage` omitía `titulo`, enviaba `categoria_id` / `direccion` / `evidencia_url`, y subía la foto antes de crear la incidencia.
  - `ReportDetailPage` y `reports.service.ts` delegaban el timeline a `demoService` sin consultar `/timeline` ni `/evidencias`.
  - Faltaba manejo de errores (`.catch()`) en `HomePage`, `MyReportsPage`, `MapPage` y `ReportDetailPage`.
- **Corrección:**
  - `categories.service.ts` normaliza `id_categoria` y `nombre_categoria` (y variantes de estado activo).
  - `NewReportPage` agrega campo `titulo`, usa `ubicacion` e `id_categoria`, crea primero la incidencia (`201 Created`) para obtener `id_incidencia` y luego, si hay foto adjunta, la sube a `POST /incidencias/{id_incidencia}/evidencias`. Si falla la subida de la foto, permite reintentar solo la evidencia o finalizar sin foto sin crear reportes duplicados.
  - `reports.service.ts` implementa `getMine()`, `getById()` (con respaldo en `mis-reportes` si el backend no expone detalle directo) y `getTimeline()` consultando `/incidencias/{id_incidencia}/timeline` sin depender de `demoService` en modo real ni exponer comentarios internos.
  - `evidence.service.ts` implementa `upload()` y `getByIncident()` contra `/incidencias/{id_incidencia}/evidencias`.

### 3.4 Validación de evidencias y PWA (`CameraCapture.tsx`, `validators.ts`, `vite.config.ts`)
- **Problema detectado:** `CameraCapture` permitía cualquier `image/*` hasta 10 MB usando `window.alert()`, y `vite.config.ts` no excluía `/api/` del `navigateFallback`.
- **Corrección:**
  - `validateEvidenceFile()` restringe estrictamente a formatos **JPG, PNG y WEBP** y máximo **5 MB**.
  - `CameraCapture` muestra errores inline accesibles (`role="alert"`), restringe `accept` en los `<input type="file">` e incluye campo opcional `descripcion` para la evidencia.
  - `vite.config.ts` añade `navigateFallbackDenylist: [/^\/api\//]` en `workbox` y mantiene el SW sin cachear datos privados ni mutaciones de la API.

---

## 4. Verificación local contra FastAPI

1. FastAPI ejecutándose en `http://127.0.0.1:8000` con CORS habilitado para el origen de Vite (`http://localhost:5173` / `http://127.0.0.1:5173`) y `/uploads` montado como archivos estáticos.
2. `PWA-SIGEIU/.env.local` configurado con `VITE_DEMO_MODE=false` y `VITE_API_URL=http://127.0.0.1:8000/api/v1`.
3. **Pruebas end-to-end validadas con éxito en local:**
   - Registro y login ciudadano (`201` / `200`) con JWT Bearer.
   - Carga de categorías desde `GET /api/v1/catalogos/categorias` (`200`).
   - Creación de incidencia desde `/reportar` (`201 Created`) y subida de fotografía a `/incidencias/{id}/evidencias` (`201`).
   - Visualización de imagen estática servida desde `/uploads/...` (`200 OK`).
   - Listado en `Mis incidencias` (`GET /incidencias/mis-reportes`, `200`) y vista de detalle con `/timeline` y `/evidencias` (`200`).

---

## 5. Pase final de optimización, UX móvil y limpieza

- **Reducción de peticiones repetidas (`categories.service.ts`, `reports.service.ts`, `evidence.service.ts`, `AuthContext.tsx`):**
  - `categoriesService.getAll()` incorpora caché en memoria (TTL de 5 minutos) y deduplicación de peticiones concurrentes al navegar entre Inicio, Reportar, Mapa, Mis incidencias y Detalle.
  - `reportsService.getMine()` incorpora caché en memoria por usuario (TTL de 60 segundos) y deduplicación en vuelo, con invalidación automática al crear una incidencia (`reportsService.create`), subir evidencia (`evidenceService.upload`) o cambiar/cerrar sesión (`AuthContext`), y soporte de refresco forzado (`forceRefresh`) en botones de reintento.
- **Eliminación de 404 innecesarios en detalle (`reports.service.ts`, `ReportDetailPage.tsx`):**
  - `reportsService.getById()` ya no realiza `GET /incidencias/{id}` (endpoint inexistente en el contrato activo de FastAPI que generaba `404`), sino que resuelve directamente desde `mis-reportes` (o desde `location.state.report` cuando se navega desde Inicio / Mis incidencias) junto con `/timeline` y `/evidencias`.
- **Experiencia móvil y PWA (`PortalLayout.tsx`, `index.css`, formularios):**
  - Fuentes `>= 16px` en `input`, `select` y `textarea` (en formularios, buscadores, selectores de categoría/jurisdicción y regla móvil `<= 920px`) para evitar el auto-zoom en iOS Safari.
  - En `PortalLayout` móvil: botón de cerrar sesión accesible en la barra superior (`.topbar-logout`), selector de jurisdicción activa (`.mobile-jurisdiction-bar` alimentado desde `JURISDICTIONS`) y aviso automático de estado sin conexión (`navigator.onLine` + eventos `online`/`offline`).
- **Manejo de errores en pantalla y resiliencia:**
  - En `ReportDetailPage.tsx`, si falla `/timeline` o `/evidencias`, se muestra un aviso visible con botón de reintento (`Promise.allSettled`) en lugar de ocultar el fallo como estado vacío.
  - En `MapPage.tsx`, el estado de error incorpora botón de reintento (`forceRefresh: true`).
- **Configuración para producción en Vercel (`vercel.json`):**
  - Se creó `vercel.json` en la raíz de `PWA-SIGEIU` con rewrite SPA (`"source": "/(.*)", "destination": "/index.html"`) y cabecera `Cache-Control: public, max-age=0, must-revalidate` para `/sw.js`.
- **Limpieza de código y estilos sin uso:**
  - Eliminación del componente no utilizado `src/components/common/Field.tsx`, del re-export redundante en `src/services/api.ts`, y de reglas CSS heredadas sin uso en `src/index.css` (`.brand-mark`, `.app-topbar`, `.portal-shell`, `.portal-header*`, `.portal-nav*`, `.mobile-bottom-*`, bloques `:root` y `prefers-reduced-motion` duplicados).

---

## 6. Despliegue en Vercel (Listo al 100%)

1. Importar el repositorio `PWA-SIGEIU` en **Vercel** (Framework Preset: `Vite`, Build Command: `npm run build`, Output Directory: `dist`).
2. Configurar variables de entorno en Vercel:
   - `VITE_DEMO_MODE=false`
   - `VITE_API_URL=https://<tu-api-render>.onrender.com/api/v1`
3. Desplegar (Vercel aplicará automáticamente `vercel.json` para el enrutamiento SPA y Service Worker).
4. Copiar el dominio final de Vercel (`https://<tu-app>.vercel.app`) en `CORS_ORIGINS` del servicio de Render.

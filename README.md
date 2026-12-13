# SIGEIU · Portal Ciudadano Responsive / PWA

Aplicación ciudadana para reportar incidencias urbanas a la Municipalidad Metropolitana de Lima. El proyecto está construido con React, Vite, TypeScript, Tailwind CSS, React-Leaflet y OpenStreetMap.

La interfaz se basa en el primer prototipo `sigeiu_movil_mml.zip`: conserva la identidad azul marino y dorado, las jurisdicciones de Lima, el acceso rápido a las 12 categorías, los avisos municipales, el mapa de incidencias y la navegación ciudadana de cinco secciones. Se adapta a dos experiencias de uso dentro de un mismo proyecto:

- **Móvil:** encabezado compacto, formularios en una columna y navegación inferior con acceso central a Reportar.
- **PC:** barra lateral fija, encabezado de escritorio, tarjetas y tablas amplias, mapa y listado en paralelo.
- **Bienvenida pública:** selector de jurisdicción, acceso por DNI y exploración del mapa sin iniciar sesión.

No existen dos aplicaciones separadas: ambas vistas comparten las mismas rutas, componentes, servicios y datos.

## Requisitos

- Node.js 20.19+ o 22.12+.
- npm.
- No se necesita FastAPI para el modo demostración.

## Instalación

```bash
npm install
```

En Windows PowerShell, si la política de ejecución bloquea `npm.ps1`, utiliza:

```powershell
npm.cmd install
```

Crea `.env` a partir de `.env.example` si necesitas configurar el proyecto. El modo predeterminado es demostración:

```env
VITE_DEMO_MODE=true
VITE_API_URL=http://localhost:8000/api/v1
```

Inicia el servidor:

```powershell
npm.cmd run dev
```

Abre `http://localhost:5173`.

## Compilar y probar la PWA

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd run preview
```

La instalación PWA y el service worker se prueban con `build` y `preview`, no abriendo `index.html` directamente.

## Rutas incluidas

| Ruta | Vista | Descripción |
|---|---|---|
| `/` y `/bienvenida` | Bienvenida pública | Selector de jurisdicción, ingreso ciudadano y acceso al mapa público. |
| `/mapa-publico` | Mapa público | Consulta de incidencias de demostración sin iniciar sesión. |
| `/ingresar` | Acceso ciudadano | Login por DNI o correo electrónico. |
| `/registro` | Registro ciudadano | DNI de 8 dígitos, nombres, apellidos, correo, celular y contraseña de mínimo 8 caracteres. |
| `/inicio` | Panel ciudadano | Resumen, acceso rápido a las 12 categorías, últimas atenciones y avisos municipales. |
| `/mapa` | Mapa de incidencias | Mapa Leaflet, marcadores, filtros por estado y listado georreferenciado. |
| `/reportar` | Nuevo reporte | Categoría, descripción, referencia, dirección, evidencia y coordenadas ajustables. |
| `/mis-reportes` | Mis incidencias | Historial; tabla en PC y tarjetas en móvil, con búsqueda y filtros. |
| `/mis-reportes/:id` | Detalle y seguimiento | Evidencia, datos de ubicación y Timeline de estados públicos. No se muestran comentarios internos. |
| `/perfil` | Mi perfil | Datos de cuenta y cierre de sesión. |

## Estructura principal

```text
src/
├── components/
│   ├── common/
│   ├── map/
│   └── report/
├── context/
│   ├── AuthContext.tsx
│   └── JurisdictionContext.tsx
├── layouts/
│   └── PortalLayout.tsx
├── pages/
│   ├── auth/
│   ├── dashboard/
│   └── reports/
├── services/
│   ├── api.ts
│   ├── auth.service.ts
│   ├── categories.service.ts
│   ├── demo.service.ts
│   ├── evidence.service.ts
│   └── reports.service.ts
└── index.css
```

## Modelo del prototipo original

Se conservaron los elementos estructurales identificados en `sigeiu_movil_mml.zip`:

- Logotipo horizontal completo de la Municipalidad de Lima (escudo + denominación) como marca principal en bienvenida, acceso, registro, menú lateral y encabezado móvil.
- Selector de jurisdicción: Lima Cercado y zonas 1 a 5.
- 12 categorías urbanas con tiempos SLA referenciales del prototipo.
- Accesos de navegación: Inicio, Mapa, Reportar, Mis casos y Perfil.
- Panel de bienvenida, actividad reciente y avisos municipales.
- Mapa georreferenciado y resumen de cada incidencia.

Los comunicados y reportes precargados son contenido de demostración; no representan información municipal en tiempo real.

## Modo demostración

El frontend inicia por defecto en modo demostración (`VITE_DEMO_MODE=true`). No realiza peticiones a FastAPI: utiliza categorías locales, cuentas de prueba y reportes guardados en el navegador (localStorage e IndexedDB). Las fotografías se comprimen antes de guardarse en IndexedDB.

Cuenta de prueba:

- DNI: `12345678`
- Correo: `demo@sigeiu.pe`
- Contraseña: `demo1234`

También puedes registrar otro usuario desde la pantalla de registro. Para regresar al backend, cambia `VITE_DEMO_MODE=false`, configura `VITE_API_URL` y reinicia Vite. Los datos del modo demo no se sincronizan con el backend.

El mapa público actualmente utiliza el conjunto local de reportes de demostración. El contrato FastAPI proporcionado no incluye un endpoint público para listar incidencias del mapa; por ello, cuando se desactive el modo demo, esa vista quedará sin datos hasta acordar e implementar dicho endpoint.

## Endpoints previstos para la conexión FastAPI

| Método | Endpoint | Uso |
|---|---|---|
| POST | `/auth/register` | Crear cuenta |
| POST | `/auth/login` | Obtener JWT |
| GET | `/catalogos/categorias` | Obtener categorías |
| POST | `/evidencias/upload` | Subir evidencia antes del reporte |
| POST | `/incidencias` | Crear incidencia con URL de evidencia |
| GET | `/incidencias/mis-reportes` | Historial del ciudadano |
| GET | `/incidencias/{id}/timeline` | Historial público de estados |

El contrato original no define el esquema exacto de los JSON de entrada y salida. Los mapeos están centralizados en `src/services/` y deberán contrastarse con los esquemas Pydantic del backend.

## Seguridad y PWA

- El prototipo utiliza localStorage para el token cuando se conecta a la API. Para producción se recomienda cookie `HttpOnly; Secure; SameSite` emitida por FastAPI y protección CSRF.
- El Service Worker cachea assets estáticos y mosaicos públicos del mapa; no guarda datos personales ni respuestas privadas de la API.
- Cámara y geolocalización requieren HTTPS, excepto en `localhost`.
- El campo de dirección se ingresa manualmente: los endpoints actuales no ofrecen geocodificación inversa.

### Identidad institucional

El portal utiliza el escudo de la Municipalidad de Lima proporcionado para este proyecto.
El archivo optimizado se encuentra en `public/images/escudo-municipalidad-lima.png` y se reutiliza en
los encabezados, la bienvenida, autenticación y los iconos de instalación PWA.
Si se reemplaza el escudo, conserva un PNG con transparencia y actualiza también los iconos
`public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` y `public/favicon.ico`.


## Identidad visual institucional

El logotipo horizontal completo enviado para la Municipalidad de Lima se encuentra en `public/images/logo-municipalidad-lima-horizontal.png`. Se usa como una sola imagen (escudo y denominación) en bienvenida, acceso, registro, mapa público, menú lateral de escritorio y encabezado móvil. El escudo cuadrado se conserva únicamente para iconos de instalación y elementos gráficos decorativos donde el formato horizontal no sería legible.

# SIGEIU · Portal Ciudadano (PWA)

Aplicación web progresiva (PWA) responsiva para el reporte ciudadano y seguimiento de incidencias urbanas en la Municipalidad Metropolitana de Lima. Construida con **React, Vite, TypeScript, Tailwind CSS y React-Leaflet**, conectada a **API-SIGEIU** (`FastAPI` + `SQL Server`).

## Características principales

- **Diseño adaptativo (Móvil + Escritorio):** una sola aplicación con navegación inferior y encabezados compactos en móvil, y barra lateral fija con tablas y mapas amplios en escritorio.
- **Autenticación ciudadana:** registro con validación de datos y acceso mediante DNI o correo electrónico con token JWT (`Bearer`).
- **Reporte georreferenciado con evidencia:** selección de categoría municipal, descripción, dirección/referencia, ubicación GPS o ajuste manual en mapa, y captura/carga de evidencia fotográfica (`JPG`, `PNG`, `WEBP` hasta 5 MB).
- **Seguimiento en tiempo real:** consulta de incidencias propias, línea de tiempo pública de estados y visualización de evidencias cargadas.
- **Soporte PWA:** manifest instalable, Service Worker con caché de recursos estáticos/mapa, detección de estado sin conexión (`offline`) y modo demostración opcional.

## Requisitos

- **Node.js** 20.19+ o 22.12+
- **npm**
- **API-SIGEIU** corriendo en local (`http://localhost:8000`) o desplegada en Render (para operación conectada).

## Instalación y ejecución local

1. Instalar dependencias:
   ```powershell
   npm install
   # En PowerShell, si la política de ejecución bloquea npm.ps1:
   npm.cmd install
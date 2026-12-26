# Mi Vehículo — Notas y Control

Aplicación web móvil autocontenida en español (`index.html`) para llevar el control de **mantenimientos**, **cambios de aceite (+1,300 km)** y **cambio de piezas** de tu vehículo, con persistencia local (`localStorage`), funcionamiento offline y cero dependencias externas obligatorias.

## Características principales

- **Tema oscuro móvil:** Fondo `#0f100f`, barras `#171817`, tarjetas `#1a1b1a`, acento `#00b884` y alertas `#f3b84c` / `#e05252`.
- **Mantenimientos:** `Cambio de aceite`, `Mantenimiento general`, `Revisión de frenos`, `Otro`.
- **Cambio de Piezas:** `Llantas`, `Arrastre`, `Motor`, `Toldo`, `Plástico`, `Otros`.
- **Cálculo automático de aceite (+1,300 km) y semáforo:**
  - Banner superior con próximo cambio (`último km + 1,300`) formateado en `es-PE`.
  - Campo rápido de **km actual** con barra de progreso y semáforo:
    - **Verde:** faltan más de 200 km.
    - **Ámbar:** faltan 200 km o menos.
    - **Rojo:** se superó el límite recomendado.
  - Insignia ámbar dentro de cada tarjeta de cambio de aceite.
- **Resumen de piezas:** Totales gastados en `S/` por categoría, cantidad de cambios y último registro de cada una (toca una categoría para filtrar el historial).
- **Buscador y filtro:** Búsqueda por texto (notas, tipo, fecha o km) y filtro por categoría.
- **Compartir resumen:** Envía por **WhatsApp**, copia al portapapeles o usa el menú nativo del celular (`navigator.share`).
- **Persistencia local:** Guarda registros en `localStorage` bajo la clave `bitacora_vehiculo_v1`, precargando la fecha local actual.

---

## Cómo desplegar en GitHub Pages (`main` / `/(root)`)

1. Sube `index.html` a la rama `main` de tu repositorio en GitHub.
2. En el repositorio, ve a **Settings → Pages**.
3. En **Build and deployment → Source**, elige **Deploy from a branch**.
4. Selecciona la rama **`main`** y la carpeta **`/ (root)`**, luego haz clic en **Save**.
5. En ~1 minuto la app estará disponible en:
   `https://<tu-usuario>.github.io/<tu-repositorio>/`

---

## Cómo usar el respaldo JSON

En la tarjeta **Respaldo de datos**:
- **Exportar respaldo:** Descarga un archivo `respaldo-vehiculo-AAAA-MM-DD.json` con metadatos (`app`, `version`, `exportedAt`, `intervalKm`, `currentKm`, `records`) y actualiza la fecha del último respaldo.
- **Importar respaldo:** Selecciona un archivo `.json` y elige entre:
  - **Combinar sin duplicar:** Conserva tus datos actuales y agrega registros nuevos según su `id`.
  - **Reemplazar datos actuales:** Sustituye todo el historial por el contenido del archivo.

---

## Inicio de sesión con Google (Firebase)

Guarda los registros en la cuenta de cada persona, para verlos desde cualquier dispositivo. Está **desactivado** hasta completar `FIREBASE_CONFIG` en `index.html`.

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com/).
2. En **Authentication → Sign-in method**, activa **Google**.
3. En **Authentication → Settings → Authorized domains**, agrega `jhefryantrax-arch.github.io`.
4. En **Firestore**, crea la base de datos en **modo de producción** y pega el contenido de `firestore.rules` en la pestaña **Rules**.
5. En la configuración del proyecto, registra una **app web** y copia su `firebaseConfig` en `FIREBASE_CONFIG`.

Los valores de `firebaseConfig` son públicos por diseño; los datos se protegen con `firestore.rules`. Nunca subas al repositorio una clave de cuenta de servicio (*service account*).

Google no permite iniciar sesión dentro de un WebView: el APK de Capacitor necesitaría un plugin nativo de autenticación.

---

## Sincronización opcional con Google Drive (API v3 + GIS)

Por defecto está **desactivada** para mantener el modo offline sin peticiones externas. Si deseas activarla:

1. Entra a [Google Cloud Console](https://console.cloud.google.com/) y crea un proyecto.
2. Habilita **Google Drive API**.
3. Configura la **Pantalla de consentimiento de OAuth** (incluyendo el scope `https://www.googleapis.com/auth/drive.file`).
4. Crea una credencial **ID de cliente OAuth → Aplicación web** y agrega como **Orígenes de JavaScript autorizados** la URL donde publicas la app (por ejemplo `https://jhefryantrax-arch.github.io`).
5. En la app, activa el interruptor **Sincronización con Google Drive (opcional)**, pega tu `CLIENT_ID`, pulsa **Guardar** y luego **Conectar** para subir o restaurar `respaldo-vehiculo.json`.

*(También puedes fijar `DEFAULT_GDRIVE_CLIENT_ID` directamente en el `<script>` de `index.html`.)*

---

## Cómo empaquetar en APK con Capacitor

Si quieres generar una app Android (`.apk`):

```bash
# 1. Crear carpeta de proyecto y copiar index.html en www/
mkdir mi-vehiculo-app && cd mi-vehiculo-app
mkdir www
cp /ruta/a/index.html www/index.html

# 2. Inicializar npm y Capacitor
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Mi Vehículo" "com.mivehiculo.control" --web-dir=www

# 3. Agregar plataforma Android y sincronizar
npx cap add android
npx cap sync android

# 4. Abrir en Android Studio para compilar el APK
npx cap open android
```

En Android Studio, usa **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

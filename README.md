# ◈ TuSuperCard · Smart Digital Business Cards & Instant QR Hub ◈

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Pure Vanilla JS](https://img.shields.io/badge/Stack-Vanilla%20HTML%20%7C%20CSS%20%7C%20JS-blue)](https://developer.mozilla.org/es/docs/Web/JavaScript)
[![Zero Backend Share](https://img.shields.io/badge/Share-Stateless%20%23hub%20URL-0ea5e9)](#-2-enlaces-vivos-sin-servidor-hub-y-pase-qr-maestro)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-10b981)](manifest.webmanifest)

> *"Tu tarjeta de presentación digital interactiva de próxima generación: compartí proyectos, perfiles, Wi-Fi automático, alias bancarios, contacto nativo `.vcf` y códigos QR con físicas 3D, sin servidores ni suscripciones."*

![TuSuperCard Preview](assets/og-preview.jpg)

**TuSuperCard** transforma la clásica lista plana de enlaces en una **baraja física interactiva en 3D** con protocolos inteligentes, exportación ejecutiva en alta definición y enlaces compartibles comprimidos directamente en la URL (`#hub=...`).

---

## 🌟 Innovaciones Principales

### 🎴 1. Físicas 3D Reales y Ergonomía Móvil
- **Apertura Física 3D**: Animación de reparto y giro realista desde el dorso metálico hacia el frente con reflejo holográfico reactivo al cursor.
- **Orden Determinista + Modo Azar**: Clic en la baraja abre siempre tu tarjeta insignia (`01`), mientras el botón **🎲 Al Azar** descubre tarjetas sin repeticiones consecutivas.
- **Barra de Progreso & Modo Zoom QR (`🔆 Ampliar QR`)**: Indicador de posición interactivo (`01 / 06`) y placa QR ampliada de máximo contraste para escaneo a distancia o en salas con poca luz.
- **Carrusel Táctil & Swipe**: En pantallas móviles el abanico se adapta automáticamente a un carrusel horizontal con `scroll-snap` y gestos `swipe`.

### 🔗 2. Enlaces Vivos sin Servidor (`#hub=...`) y Pase QR Maestro
- **Compartir sin Git ni Backend**: Personalizá tu perfil y tarjetas desde el navegador y generá en 1 clic un **Enlace Vivo (`#hub=...`)** comprimido con `Deflate + Base64URL` que viaja 100% en el fragmento de la URL (privacidad total, cero bases de datos).
- **Modo Visitante Aislado**: Quien abre tu enlace `#hub=...` explora tu SuperCard sin sobrescribir sus propios datos locales, con opción de guardar tu contacto o usar tu estructura como plantilla.
- **Pase QR Maestro**: Modal dedicado en la portada para mostrar el QR de todo tu Hub o descargarlo en PNG.

### 🧠 3. Motor de Protocolos Inteligentes & Contacto Nativo (`vCard .vcf`)
- **Guardar Contacto (`.vcf` vCard 3.0)**: Botón directo en portada que sintetiza nombre, rol, biografía, teléfono/WhatsApp, correo y enlaces web en una tarjeta `.vcf` compatible nativamente con la agenda de iOS y Android.
- **Tarjetas `WIFI:` Automáticas**: Conecta teléfonos al Wi-Fi al escanear el QR y ofrece botón directo **🔑 Copiar Clave Wi-Fi** en pantalla (sin abrir pestañas rotas).
- **Tarjetas `ALIAS:` / `CBU` / `CVU`**: Soporte nativo para billeteras virtuales y bancos con copia instantánea en 1 toque.
- **Asistente Integrado en el Editor**: Generadores visuales para **Web**, **WhatsApp con mensaje**, **Alias/CBU**, **Wi-Fi QR** y **Email**, además de reordenamiento en vivo (`↑` / `↓`).

### 🔍 4. Búsqueda Transversal Instantánea (`/`, `Ctrl+K`) y Audio Háptico
- **Spotlight Transversal**: Presioná <kbd>/</kbd> o <kbd>Ctrl</kbd>+<kbd>K</kbd> desde cualquier vista para filtrar instantáneamente entre **Perfil Público** y **Contacto Directo** a la vez.
- **Atajos Numéricos**: Presioná <kbd>1</kbd>–<kbd>9</kbd> para abrir directamente esa tarjeta, <kbd>←</kbd>/<kbd>→</kbd> para navegar, <kbd>Espacio</kbd> para girar en 3D y <kbd>Z</kbd> para ampliar el QR.
- **Audio Háptico Web Audio API**: Micro-sonidos sintetizados 100% offline sin archivos `.mp3` externos.

---

## 🚀 Cómo Publicar o Compartir tu TuSuperCard

### Vía Instantánea (30 segundos, sin cuenta de GitHub)
1. Abrí la aplicación y pulsá **Panel de Control** → editá tus tarjetas y tu **Perfil Profesional**.
2. Abrí **QR Maestro · Compartir Hub** (o la pestaña **Compartir & Publicar**) y pulsá **Copiar Enlace Vivo del Hub**.
3. Pegá ese enlace en tu bio de Instagram, LinkedIn o WhatsApp.

### Vía Dominio Propio en GitHub Pages (Gratis)
1. Hacé un **Fork** o cloná este repositorio:
   ```bash
   git clone https://github.com/maximoGs/TuSuperCardWeb.git
   ```
2. Personalizá tus datos en el **Panel de Control** → pestaña **Compartir & Publicar** → **Descargar `cards-data.js`**.
3. Reemplazá `js/cards-data.js` en tu repositorio y subí los cambios:
   ```bash
   git add .
   git commit -m "feat: personalizar perfil y tarjetas profesionales"
   git push origin main
   ```
4. Activá **Settings → Pages → Branch: `main` (`/ root`)**.

---

## 📁 Arquitectura del Proyecto

```text
TuSuperCardWeb/
├── .nojekyll                 # Bypass directo de assets para GitHub Pages
├── _headers                  # Cabeceras de seguridad CSP, HSTS y anti-sniffing
├── manifest.webmanifest      # Manifiesto PWA instalable en iOS y Android
├── index.html                # Estructura semántica, Pase Maestro, Editor y modales
├── package.json              # Metadatos y servidor local rápido
├── assets/
│   ├── favicon.svg           # Ícono vectorial de tarjeta inteligente con chip y QR
│   └── og-preview.jpg        # Imagen Open Graph para vista previa en redes
├── css/
│   ├── style.css             # Sistema de diseño ejecutivo, responsive y safe-areas
│   └── animations.css        # Keyframes y auras cromáticas
└── js/
    ├── qrcode.min.js         # Generador QR vectorial offline
    ├── cards-data.js         # Datos base, SmartProtocolEngine, vCard y HubShareCodec
    ├── sigils.js             # Biblioteca de íconos vectoriales SVG
    ├── celestial-canvas.js   # Red de partículas reactiva con soporte reduced-motion
    ├── audio.js              # Sintetizador háptico nativo (Web Audio API)
    ├── deck-engine.js        # Motor 3D, carrusel móvil, zoom QR y exportador PNG HD
    └── app.js                # Controlador principal, asistente de protocolos y estado
```

---

## 📜 Licencia

Distribuido bajo la **Licencia MIT**. Creado por [Máximo](https://github.com/maximoGs).

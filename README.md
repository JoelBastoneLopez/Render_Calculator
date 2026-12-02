# PineRender — Render Time Calculator (Web App + Extensión Chrome)

Calculadora de tiempos de render 3D/VFX inspirada en la estética **Braun Pine × Apple Frost Glass**, compilada desde un único código base como **Web App instalable (PWA)** y **Extensión de Google Chrome (Manifest V3: Popup + Side Panel)**.

👉 **[Probar en vivo (Web App / PWA)](https://joelbastonelopez.github.io/Render_Calculator/)**

![PineRender — Calculadora de Render](docs/preview.png)

## Funcionalidades

- **Cálculo en tiempo real** con display LCD tabular, hora exacta de finalización (ETA) y margen de seguridad (`Exacto`, `+10%`, `+15%`).
- **Cola de Renders Acumulada**: guardá múltiples planos/escenas, reordenalos, activalos o pausarlos, visualizá la línea de tiempo proporcional, la hora de fin encadenada y exportá/copiá un resumen listo para WhatsApp o Slack.
- **Modo Deadline (Inverso)**: ingresá tu fecha y hora límite para saber si llegás a la entrega, cuál es el tiempo máximo permitido por frame y cuántas máquinas necesitarías.
- **Conversor Duración ↔ Frames (FPS)** y rango de frames (`1001–1240`).
- **Simulador What-If**: probá al instante cuánto cambia el tiempo al escalar resolución (`720p` a `8K`) o multiplicar samples (`0.25×` a `4×`).
- **Consumo Eléctrico**: estimá kWh y costo total de luz según los Watts de tu equipo y tarifa local (`USD`, `ARS`, `EUR`, `MXN`, `CLP`).
- **Comparador Local vs. Render Farm**: compará tiempo ahorrado y costo estimado frente a nodos en la nube (incluye presets como SheepIt o tarifas por nodo/hora).
- **Estimador de Peso en Disco**: calculá GB aproximados para `PNG 8/16-bit`, `EXR 16-bit DWAA/ZIP`, `EXR 32-bit Multi-pass (AOVs)` y `MP4`, con alerta de umbral libre.
- **Timer en Vivo + Notificación Chrome**: cuenta regresiva sincronizada; en Chrome muestra el tiempo restante en el badge del ícono y dispara una notificación nativa al finalizar (incluso con el popup cerrado).
- **Layout Adaptativo**: modo bolsillo compacto en el Popup de Chrome / móvil y modo Studio de 2 columnas en Desktop Web App o Chrome Side Panel.

---

## Cómo usarla en 1 click (Web App / PWA)

1. Abrí **[https://joelbastonelopez.github.io/Render_Calculator/](https://joelbastonelopez.github.io/Render_Calculator/)** desde tu compu o celular.
2. Si querés usarla como app de escritorio o móvil offline, tocá **Instalar app** en la barra de direcciones de Chrome/Edge (o en Safari iOS: **Compartir → Agregar a inicio**).

> **Nota de deploy (solo la primera vez):** en el repositorio de GitHub, activá **Settings → Pages → Source: GitHub Actions**. Cada `git push` a `main` corre los tests y publica automáticamente con `.github/workflows/deploy.yml`.

---

## Desarrollo, Tests y Compilación local

Requisitos: **Node.js 20+** y **npm**.

```bash
# 1. Instalar dependencias
npm install

# 2. Correr en modo desarrollo (Web App)
npm run dev

# 3. Ejecutar tests unitarios
npm test

# 4. Generar iconos, validar TypeScript y compilar Web App + Extensión Chrome
npm run build
```

Al ejecutar `npm run build`, se generan dos carpetas listas para usar:
- `dist-web/` → **Web App (PWA)**
- `dist-extension/` → **Extensión de Chrome (Manifest V3)**

*(El script clásico en Python/Tkinter `RenderCalculadoraKyle.py` se mantiene intacto en la raíz como referencia original.)*

---

## Cómo instalar la Extensión en Google Chrome

1. Ejecutá `npm run build` (o `npm run build:ext`).
2. Abrí Google Chrome y entrá a `chrome://extensions`.
3. Activá **Modo de desarrollador** (esquina superior derecha), tocá **Cargar descomprimida** y seleccioná la carpeta `dist-extension/` dentro de este repositorio.

# Dicho y hecho: logo (medallón)

Un círculo partido en dos mitades separadas por una ranura: el dicho (azul) y el hecho (dorado).

## Colores

| Uso | Hex |
|---|---|
| Fondo (crema) | `#F7F3EC` |
| Mitad izquierda, «dicho» (azul marino) | `#1F3A5F` |
| Mitad derecha, «hecho» (dorado) | `#D4A243` |

Sugerencia: `theme_color` `#1F3A5F`, `background_color` `#F7F3EC`.

## Archivos

| Archivo | Para qué |
|---|---|
| `logo.svg` | Logo maestro, cuadrado con esquinas redondeadas |
| `logo-square.svg` | Igual, pero a sangre (sin esquinas redondeadas) |
| `logo-maskable.svg` | Versión «maskable» para Android: medallón reducido al 80 % dentro de la zona segura |
| `favicon.svg` | Solo el medallón, sin fondo (pestaña del navegador) |
| `favicon.ico` | Favicon clásico (16, 32 y 48 px) |
| `png/icon-192.png`, `png/icon-512.png` | Iconos PWA (`purpose: any`) |
| `png/icon-maskable-192.png`, `png/icon-maskable-512.png` | Iconos PWA (`purpose: maskable`) |
| `png/apple-touch-icon.png` | 180×180 para iOS (iOS redondea las esquinas solo) |
| `png/favicon-16.png`, `png/favicon-32.png` | Favicons PNG |
| `og-image.png` | Tarjeta de 1200×630 que aparece al compartir el enlace (WhatsApp, redes, etc.) |

## Instrucciones para Claude Code

Copia esta carpeta en `icons/` en la raíz del proyecto y:

1. En el `<head>` de `index.html`:

```html
<link rel="icon" href="icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="icons/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="icons/png/apple-touch-icon.png">
<meta name="theme-color" content="#1F3A5F">
```

2. En `manifest.webmanifest`:

```json
"icons": [
  { "src": "icons/png/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
  { "src": "icons/png/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
  { "src": "icons/png/icon-maskable-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable" },
  { "src": "icons/png/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
],
"theme_color": "#1F3A5F",
"background_color": "#F7F3EC"
```

3. Si el service worker precachea recursos, añade también estos iconos.

El nombre «Dicho y hecho» se escribe en texto HTML, no va dentro del logo. En las propuestas se usó la fuente Fraunces (Google Fonts), en negrita y en azul `#1F3A5F`, con «y hecho» en dorado oscuro `#A87B1E` para que tenga suficiente contraste sobre fondo claro.

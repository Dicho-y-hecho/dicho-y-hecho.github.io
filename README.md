# Dicho y hecho

Juego de refranes para personas mayores con Alzheimer u otros deterioros cognitivos leves o moderados. Se ve el principio de un refrán muy conocido y se elige cómo termina entre dos o tres opciones.

No se puede perder: no hay tiempo, ni puntos, ni mensajes de fallo. Si se elige mal, la opción se apaga, la buena se ilumina y el refrán cuenta como hecho igualmente. Los refranes que costaron vuelven a salir una vez al final de la partida, sin avisar.

- HTML, CSS y JavaScript sin frameworks ni compilación.
- PWA instalable y que funciona sin conexión.
- Sin cuentas, anuncios ni analíticas. Los ajustes y las últimas partidas se guardan en el propio dispositivo (`localStorage`).

## Archivos

```
index.html            Estructura de las cuatro pantallas (inicio, juego, cierre, ajustes)
styles.css            Aspecto
app.js                Lógica del juego
data/refranes.json    Los refranes
fonts/                Fraunces y Atkinson Hyperlegible (licencia SIL OFL, incluida)
icons/                Logos e iconos (ver icons/README.md)
manifest.webmanifest  Datos de la app instalable
sw.js                 Service worker: guarda todo para usarlo sin conexión
```

## Probarlo en el ordenador

El service worker necesita un servidor (no funciona abriendo el archivo con doble clic):

```sh
python3 -m http.server 8000
```

y abra `http://localhost:8000`.

## Publicarlo en GitHub Pages

En el repositorio de GitHub: **Settings → Pages → Build and deployment**, origen «Deploy from a branch», rama `main` y carpeta `/ (root)`. Todas las rutas son relativas, así que funciona también dentro de una subcarpeta (`usuario.github.io/dicho-y-hecho/`).

## Cómo añadir refranes

Los refranes están en `data/refranes.json`, que es una lista. Para añadir uno, copie un bloque y cámbielo:

```json
{
  "id": "madruga",
  "inicio": "A quien madruga",
  "final": "Dios le ayuda",
  "coma": true,
  "significado": "El esfuerzo y la diligencia tienen su recompensa.",
  "distractores": ["poco aprieta", "se lo lleva la corriente"]
}
```

| Campo | Qué es |
|---|---|
| `id` | Nombre corto, único, sin espacios ni tildes. Sirve para no repetir refranes en partidas seguidas. |
| `inicio` | Lo que se muestra como pregunta, empezando con mayúscula y **sin** puntos suspensivos (se añaden solos). |
| `final` | El final correcto, en minúscula salvo nombres propios (`Dios`, `San Pedro`…) y **sin** punto final. |
| `coma` | Opcional. Póngalo a `true` si al juntar las dos partes va una coma: «A quien madruga**,** Dios le ayuda». Si no se pone, se unen con un espacio: «Más vale tarde que nunca». |
| `significado` | Una frase breve y clara. Se muestra si está activado en Ajustes. |
| `distractores` | Al menos **dos** finales falsos. Con 2 opciones se usa uno al azar; con 3, dos. |

Reglas para los distractores:

- Que suenen bien pero que se vea enseguida que no son el bueno: finales de otros refranes de la lista o frases parecidas de longitud similar.
- **Nunca** un final válido o una variante conocida del mismo refrán. Por ejemplo, para «Al que no quiere caldo…» con el final «taza y media», no vale «tres tazas».
- Nada triste, desagradable ni que pueda sonar a reproche.

Elija refranes muy populares, que una persona nacida entre 1930 y 1960 conozca sin dudar, y use su forma más extendida. Evite los regionales, los raros y los que hablen de muerte, enfermedad o desgracias.

Tras editar el archivo, compruebe que sigue siendo JSON válido (sin comas de más al final de la lista). Puede comprobarlo con:

```sh
node -e "const r=require('./data/refranes.json'); console.log(r.length + ' refranes')"
```

### Actualizar la app ya instalada

La app guarda una copia de todo para funcionar sin conexión y la renueva en segundo plano cada vez que se abre con internet; los cambios se ven la vez siguiente que se abre. Para forzar que todos los dispositivos descarguen la versión nueva, cambie `VERSION` al principio de `sw.js` (por ejemplo, de `'v1'` a `'v2'`). Si añade archivos nuevos (otra fuente, otra imagen), añádalos también a la lista `RECURSOS` de `sw.js`.

## Ajustes disponibles

- Número de opciones: dos (por defecto) o tres.
- Tamaño de letra: normal (22 px), grande (26 px) o muy grande (30 px).
- Leer en voz alta: solo aparece si el dispositivo tiene una voz en español. Lee el principio del refrán y, al resolverlo, el refrán completo.
- Mostrar el significado: sí (por defecto) o no.
- Sonido suave al completar: desactivado por defecto.

## Créditos

- Fuentes: [Fraunces](https://github.com/undercasetype/Fraunces) y [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) (Braille Institute), ambas con licencia SIL Open Font License 1.1 (ver `fonts/`).

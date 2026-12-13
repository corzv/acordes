# Acordes

Sitio estático (Astro) con letras, acordes, requintos y adornos para guitarra.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm install` | Instala dependencias (Node 22.23.4 o más nuevo) |
| `npm run dev` | Servidor local en http://localhost:4321 |
| `npm run check` | Valida las canciones (`npm run check -- <id>` para ver una con detalle) |
| `npm run build` | Valida y genera el sitio en `dist/` |
| `npm run preview` | Sirve `dist/` para revisarlo antes de publicar |

## Estructura

- `src/songs/<id>.js`: una canción por archivo; el formato está en `src/songs/FORMATO.md`.
- `src/pages/index.astro`: biblioteca con búsqueda por canción, artista, letra y acorde.
- `src/pages/songs/[id].astro`: página de cada canción (`/songs/<id>/`).
- `src/lib/sheet.js`: lector del formato; `src/lib/catalog.js`: resumen y validación.
- `src/scripts/player.js` y `src/scripts/hub.js`: lo que corre en el navegador.
- `public/audio/`: audios de las canciones que lo tienen.

## Publicar

`npm run build` deja todo en `dist/`, que se sube tal cual a cualquier hosting estático (Vercel, Netlify, Cloudflare Pages, GitHub Pages).
Si se publica en un subdirectorio, define `base` en `astro.config.mjs`.

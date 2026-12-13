<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/acordes-logo-oscuro.png">
    <img src="brand/acordes-logo.png" alt="Acordes" width="380">
  </picture>
</p>

<p align="center">
  Letras, acordes, requintos y adornos para guitarra, con escalas en los 12 tonos.<br>
  Hecho para tocar corridos, sierreño y regional mexicano, y lo que se ofrezca.
</p>

<p align="center">
  <a href="#qué-hay-adentro">Qué hay adentro</a>&nbsp;&nbsp;&nbsp;
  <a href="#cómo-se-escribe-una-canción">Formato de canciones</a>&nbsp;&nbsp;&nbsp;
  <a href="#correrlo-en-local">Correrlo en local</a>&nbsp;&nbsp;&nbsp;
  <a href="#publicarlo">Publicarlo</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/cancion-oscuro.png">
    <img src="docs/img/cancion.png" alt="Página de canción: letra con acordes sincronizada, diagramas y requinto" width="900">
  </picture>
</p>

**Acordes** es un sitio estático hecho con [Astro](https://astro.build). Cada canción vive en un archivo de texto con su letra, sus acordes encima de la sílaba donde caen y sus tablaturas. Al compilar, cada archivo se vuelve una página. No hay base de datos ni servidor: el resultado es una carpeta de HTML que se publica en cualquier hosting.

Hoy trae **49 canciones de 28 artistas**, convertidas y unificadas a partir de transcripciones en PDF. Cuando una canción venía en varias partes (solo acordes, con adornos, el requinto aparte, con capo y sin capo), quedó en una sola versión completa.

---

## Qué hay adentro

### Biblioteca

Un solo buscador para encontrar por **canción, artista, letra o acorde**. Si la palabra está en la letra, se muestra el verso donde aparece; si escribes un acorde (`G#m`), salen las canciones que lo usan. Se filtra por tono y por contenido (con requinto, con adornos o con audio), y se puede ver agrupado por artista. Las colaboraciones (`ft.`, `y Los Plebes del Rancho`) cuentan para cada artista.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/biblioteca-oscuro.png">
    <img src="docs/img/biblioteca.png" alt="Biblioteca con búsqueda por letra" width="820">
  </picture>
</p>

### Canción

| Qué | Cómo funciona |
|---|---|
| **Letra y acordes** | Cada acorde va sobre su sílaba. El renglón se parte solo entre palabras completas y los acordes nunca se enciman. |
| **Transponer** | `Tono −/+` sube o baja medio tono la canción entera, acordes y diagramas incluidos. |
| **Diagramas** | Cada acorde trae varias posiciones (al aire, cejilla en 6ª y en 5ª); tocar el diagrama cambia de una a otra. Al pasar el mouse (o tocar, en el celular) sobre un acorde de la letra, aparece su diagrama. |
| **Requintos** | Las tablaturas van en un panel aparte o dentro de la letra, donde se tocan. Cada una tiene **Practicar** para repetirla en bucle. |
| **Adornos** | Los adornos numerados se citan en la letra (`A1`, `A2`…). Tocar el marcador lleva a su tab: en escritorio, en el panel; en el celular, en una hoja que sube desde abajo. |
| **Línea de tiempo** | Secciones, avance por renglón, velocidad de 0.25× a 2× y bucle por sección. |
| **Audio** | Las canciones con grabación se sincronizan palabra por palabra, con metrónomo sobre los pulsos medidos y volumen independiente para la canción y el metrónomo. |

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/adornos-oscuro.png">
    <img src="docs/img/adornos.png" alt="Adornos citados en la letra y su tablatura" width="820">
  </picture>
</p>

### Escalas

Una página por tono, de `/scales/c/` a `/scales/b/`, y cada tono tiene su canción de referencia (C = *Te Regalo*, D = *Adiós Amor*, G = *Amor Eterno*…).

| Sección | Qué muestra |
|---|---|
| **Tipos de escala** | Mayor, menor natural, menor armónica, pentatónica mayor y menor, blues, mixolidia y dórica, con la ortografía correcta (Bb mayor es `Bb C D Eb F G A`, no `A#`). |
| **Diapasón** | Todas las notas del traste 0 al 15, con la tónica en rojo y la *blue note* en azul. Se pueden ver como `C D E`, `Do Re Mi` o grados. |
| **Acordes de la escala** | Grados en números romanos (`I ii iii IV V vi vii°`), triadas o séptimas, su función (tónica, subdominante, dominante) y su diagrama. |
| **Diatónica para requinto** | Cada nota con su tercera (o sexta) de la misma escala, subiendo por el mástil, en 1ª y 2ª, 2ª y 3ª o 1ª y 3ª cuerda. Es la base de los requintos de corridos; se ve en el mástil y como tab. |
| **Patrones** | Las 5 cajas de las pentatónicas y los 7 patrones de 3 notas por cuerda de las escalas de 7 notas. |
| **Afinación** | Estándar, ½ tono abajo, 1 tono abajo, Drop D y ½ tono arriba. Los trastes se recalculan para que siga sonando en el tono elegido, y cada acorde dice qué forma tocar. |

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/diatonica-oscuro.png">
    <img src="docs/img/diatonica.png" alt="Diatónica en terceras y patrones de la escala" width="820">
  </picture>
</p>

### En el celular

Todo está pensado también para el teléfono: el reproductor va en dos filas, los acordes quedan fijos arriba, la tab va dentro de la letra y la página sigue sola a la canción mientras suena.

<p align="center">
  <img src="docs/img/movil-biblioteca.png" alt="Biblioteca en el celular" width="250">
  &nbsp;
  <img src="docs/img/movil-cancion.png" alt="Canción en el celular" width="250">
  &nbsp;
  <img src="docs/img/movil-escalas.png" alt="Escalas en el celular" width="250">
</p>

---

## Cómo se escribe una canción

Cada canción es un archivo `src/songs/<id>.js`. El `sheet` se escribe como en una hoja de acordes de toda la vida: el renglón de acordes encima del de letra, en la misma columna.

```js
export default {
  id: "el-karma",
  title: "El Karma",
  artist: "Ariel Camacho y Los Plebes del Rancho",
  key: "D", capo: 0, tuning: "estándar",
  bpm: null, meter: null,
  version: "",
  sources: ["El Karma.pdf", "El Karma - ADORNOS.pdf"],
  notes: "",
  sheet: String.raw`
[Intro] D Bm A D

[Requinto]
e|--0--0-----0--0--|
B|--0--0-----0--0--|
G|--------2--------|
D|-----------------|
A|-----------------|
E|-----------------|
> 7 veces

[Estrofa 1]
D
Nací en el agua caliente,{Adorno 1}
                                          A
después vine a Culiacán,

[Adorno 1]
e|-----------------------|
B|-----------------------|
G|-----------------------|
D|-----0-----0-----0-----|
A|--------------4-----5--|
E|--5-----7--------------|
`
};
```

| Renglón | Significa |
|---|---|
| `[Nombre]` | Empieza una sección: Intro, Estrofa 1, Coro, Requinto, Adorno 3… |
| `[Nombre] C G Am` | Sección con progresión, sin letra. |
| Acordes sobre letra | Cada acorde cae en la sílaba de su columna. |
| 6 renglones `e\| B\| G\| D\| A\| E\|` | Un sistema de tablatura. |
| `> texto` | Nota para quien toca: "7 veces", "con capo en 5". |
| `{Adorno 3}` en la letra | Ahí se toca la sección `[Adorno 3]`. |
| `// texto` | Comentario; no se muestra. |

La guía completa, con las reglas para unificar versiones, está en [`src/songs/FORMATO.md`](src/songs/FORMATO.md).

### Agregar una canción

1. Crea `src/songs/<id>.js`; el id va en minúsculas, sin acentos y con guiones.
2. Valida con `npm run check -- <id>`: muestra las secciones que leyó y avisa de tabs incompletas, marcadores sin su adorno o renglones raros.
3. Si tiene grabación, pon el audio en `public/audio/` y agrega `audio: "audio/<archivo>.mp3"`.

La canción aparece sola en la biblioteca, en la búsqueda y en la página de su tono.

---

## Cómo está armado

```
src/
├── songs/          una canción por archivo + FORMATO.md
├── pages/
│   ├── index.astro             biblioteca            /
│   ├── songs/[id].astro        página de canción     /songs/<id>/
│   └── scales/                 escalas               /scales/  y  /scales/<tono>/
├── lib/
│   ├── sheet.js       lector del formato: acordes, tabs, marcadores, transposición
│   ├── catalog.js     resumen y validación de cada canción
│   ├── chords.js      posiciones y diagramas de acordes en SVG
│   ├── theory.js      escalas, acordes diatónicos, dobles cuerdas y patrones
│   └── fretboard.js   dibujo del diapasón en SVG
├── scripts/        lo que corre en el navegador: reproductor, biblioteca, escalas, tooltips
└── styles/         estilos de cada página, en claro y oscuro
public/audio/       grabaciones
scripts/check.mjs   validador de canciones
```

Todo es JavaScript sin frameworks del lado del navegador. Los diagramas, el diapasón y las tablaturas se dibujan con SVG y texto, sin imágenes.

---

## Correrlo en local

Node 22.23.4 o más nuevo.

```bash
npm install
npm run dev        # http://localhost:4321
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo. Con `-- --host` se abre también desde el celular en la misma red. |
| `npm run check` | Valida todas las canciones; `npm run check -- el-karma` muestra una con detalle. |
| `npm run build` | Valida y genera el sitio en `dist/`. Si una canción tiene errores, no compila. |
| `npm run preview` | Sirve `dist/` para revisarlo antes de publicar. |

## Publicarlo

`npm run build` deja todo en `dist/`, que se sube tal cual a Vercel, Netlify, Cloudflare Pages o GitHub Pages. Si se publica en un subdirectorio (por ejemplo `usuario.github.io/acordes`), define `base` en [`astro.config.mjs`](astro.config.mjs); todas las rutas internas lo respetan.

---

## Créditos

Las letras y las transcripciones pertenecen a sus autores y se incluyen como material de estudio para tocar guitarra. El código del sitio es de [Manuel Cortez](https://github.com/corzv).

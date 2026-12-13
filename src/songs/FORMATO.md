# Formato de canciones

Cada canción es un archivo `src/songs/<id>.js`, donde `<id>` es el título en minúsculas, sin acentos y con guiones (`el-karma`, `ya-lo-supere-plebes`).

```js
export default {
  id: "el-karma",
  title: "El Karma",
  artist: "Ariel Camacho y Los Plebes del Rancho",
  key: "D",            // tono tal como viene en la transcripción
  capo: 0,             // traste de la cejilla (0 = sin capo)
  tuning: "estándar",
  bpm: null,           // null si no se sabe
  meter: null,         // 3 = 3/4, 4 = 4/4, null si no se sabe
  version: "",         // ej. "Versión Plebes" cuando hay arreglos distintos de la misma canción
  sources: ["El Karma.pdf", "El Karma - ADORNOS.pdf"],
  notes: "",           // aclaraciones para quien toca (una o dos frases)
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

Al compilar, cada archivo se vuelve una página en `/songs/<id>/` y aparece en la biblioteca.
Para validar: `npm run check` (todas) o `npm run check -- el-karma` (una, con detalle).
Si la canción tiene audio, el archivo va en `public/audio/` y en la canción se pone `audio: "audio/<archivo>.mp3"`.

## Reglas del `sheet`

| Renglón | Significado |
|---|---|
| `[Nombre]` | Empieza una sección: Intro, Estrofa 1, Coro, Requinto, Puente, Final, Adorno 3… Toda sección lleva nombre. Los nombres se pueden repetir (varios `[Coro]`). |
| `[Nombre] C G Am` | Sección con progresión de acordes sin letra (intro, instrumental). |
| Renglón de acordes encima de uno de letra | Se colocan sobre la sílaba de la misma columna. **Sin renglón vacío entre los dos.** |
| Renglón de acordes solo | Acordes sin letra. Puede llevar `|`, `x2` o `(x2)`. |
| Renglón de letra solo | Letra sin acordes. |
| 6 renglones `e|… B|… G|… D|… A|… E|…` seguidos | Un sistema de tablatura. Varios sistemas, separados por un renglón vacío. |
| `> texto` | Nota para quien toca ("7 veces", "con capo en 5", "estos son tresillos"). |
| `{Adorno 3}` dentro de la letra | Ahí se toca la sección `[Adorno 3]`. Una sección citada así se muestra solo en el panel de requintos y no en el recorrido de la letra. |
| `// texto` | Comentario; no se muestra. |
| Renglón vacío | Espacio dentro de la sección. |

## Unificar versiones

- Una canción con varios PDFs (solo acordes, con adornos, requinto aparte) queda en **un solo archivo**, con toda la letra, los acordes, los requintos y los adornos. Todas las fuentes van en `sources`.
- La letra va completa y en el orden en que se canta. Si el PDF dice "(se repite el coro)", el coro se escribe otra vez.
- Si dos PDFs son arreglos distintos (otro tono u otra afinación), se hacen dos archivos, con `version` distinto.
- Un requinto con capo y otro sin capo van en secciones distintas: `[Requinto (capo 5)]` y `[Requinto (sin capo)]`.
- Lo que no es canción no se copia: números de página, "KEY/CLAVE", la tabla de conversión inglés-español y los diagramas de acordes del final.

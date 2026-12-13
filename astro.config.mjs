// @ts-check
import { defineConfig } from "astro/config";

// Para publicar en un subdirectorio (p. ej. GitHub Pages en usuario.github.io/acordes)
// define `base: "/acordes"`; las rutas internas ya respetan BASE_URL.
export default defineConfig({
  // site: "https://tu-dominio.com",
  trailingSlash: "ignore",
});

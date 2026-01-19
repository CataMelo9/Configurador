# Configurador Digital Hach (Web)

Este proyecto convierte el JSX del configurador en una **página web** (React + Vite + Tailwind) lista para publicar gratis.

## Opción A — Verlo en tu computador (gratis)
1. Instala **Node.js LTS** (gratis).
2. Abre una consola en esta carpeta y ejecuta:
   ```bash
   npm install
   npm run dev
   ```
3. Abre el enlace que te muestre la consola (normalmente `http://localhost:5173`).

## Opción B — Publicarlo gratis como “App” (GitHub Pages)
1. Crea un repositorio en GitHub (por ejemplo `hach-configurador`).
2. Sube el contenido de esta carpeta al repositorio (rama `main`).
3. En GitHub ve a **Settings → Pages** y en **Build and deployment** elige **GitHub Actions**.
4. Haz un `push` (o espera el siguiente) y GitHub publicará el sitio automáticamente.

> El workflow ya está incluido en `.github/workflows/deploy.yml`.

## Notas
- Está en **TypeScript** (`.tsx`) para evitar el error de `? modifier` que sale cuando intentas correrlo como `.js`.
- El `base: './'` en `vite.config.ts` está configurado para que funcione bien en GitHub Pages.

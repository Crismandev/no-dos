# Nodos — Base de Conocimiento con Wikilinks y Mapas Mentales 3D

> Proyecto de **Pixelia Web** · Desarrollo de Productos Web Interactivos y Software a Medida ([pixeliaweb.netlify.app](https://pixeliaweb.netlify.app/#inicio))

**Problema:** Equipos técnicos, consultoras y profesionales que gestionan documentación extensa pierden el contexto entre archivos sueltos y necesitan visualizar conexiones entre procesos e ideas sin depender de plataformas pesadas ni costos mensuales de servidor.

**Solución:** Plataforma web moderna de documentación enlazada con `[[wikilinks]]` bidireccionales, árbol jerárquico de nodos, paleta de comandos (`Ctrl+K`), plantillas, importación/exportación en JSON o Markdown y un mapa mental 3D interactivo en WebGL con cinco distribuciones (orgánico, concéntrico, jerárquico, hélice y pirámide) y carga diferida de Three.js.

**Tecnologías:** TypeScript, Astro 7, React 19, Three.js / WebGL (`3d-force-graph`), Zustand 5 + Immer, GitHub Actions CI.

**Resultado / Valor:** Aplicación web de alto rendimiento 100 % estática en edge (cero costos de servidor), validada con CI automático y lista para adaptarse como wiki interactiva o producto SaaS a medida.

**Despliegue:**
- **Demo en vivo:** por definir
- **Despliegue en un comando:** `npm run build && npx netlify deploy --prod --dir=dist` (o `npx vercel --prod`)

**¿Quieres adaptar esta plataforma o desarrollar una herramienta web a medida?** Contáctame en [pixeliaweb.netlify.app](https://pixeliaweb.netlify.app) · [crisman.dev@gmail.com](mailto:crisman.dev@gmail.com)

---

## Uso local

```bash
npm install
npm run dev        # http://localhost:4321
npm run typecheck  # Validación TypeScript + Astro
npm run build      # Build estático en dist/
```

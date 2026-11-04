# Nodos

Notas enlazadas con `[[wikilinks]]` y un mapa mental 3D. El documento vive en `localStorage` de este navegador: no hay cuenta ni servidor.

## Stack

- [Astro 7](https://astro.build/) y [React 19](https://react.dev/) (isla `client:only`)
- [Zustand 5](https://github.com/pmndrs/zustand) e [Immer](https://immerjs.github.io/immer/)
- [Three.js](https://threejs.org/) y [3d-force-graph](https://github.com/vasturiano/3d-force-graph), cargados solo al abrir el mapa
- TypeScript

## Requisitos

- Node.js 22.12 o superior
- npm 9 o superior

## Uso

```bash
git clone https://github.com/Crismandev/no-dos.git
cd no-dos
npm install
npm run dev
```

Abre `http://localhost:4321`.

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build estático en `dist/` |
| `npm run preview` | Sirve el build |
| `npm run typecheck` | `astro sync` y `tsc --noEmit` |

## Qué incluye

- Árbol de nodos, editor y paleta de comandos (`Ctrl K`)
- Enlaces `[[Título]]` bidireccionales y plantillas
- Exportar e importar JSON o Markdown
- Mapa 3D con cinco distribuciones: orgánico, concéntrico, jerárquico, hélice y pirámide
- Tema claro / oscuro

El grafo (Three.js) no entra en el bundle inicial. Tras el primer pintado se descarga en segundo plano, así que abrir el mapa no bloquea el editor.

## Estructura

```text
src/
├── components/   editor, árbol, mapa 3D, diálogos
├── islands/      App
├── pages/        index
├── store/        documento (persistido) e interfaz
├── styles/
└── utils/
```

## Licencia

MIT. Ver [LICENSE](LICENSE).

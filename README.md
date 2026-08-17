# 🧠 Nodos — Documentación Enlazada & Mapa Mental 3D Interactivo

¡Hola! 👋 Si estás aquí es porque probablemente te cansaste de las aplicaciones de notas tradicionales que acumulan listas infinitas de texto plano donde las ideas terminan sepultadas. 

**Nodos** nace para resolver exactamente eso: es una herramienta web moderna para **pensar visualmente**, conectar conocimiento mediante enlaces bidireccionales `[[Wikilinks]]` y explorar tus proyectos a través de un **Mapa Mental 3D en WebGL** fluido, rápido y sin distracciones.

---

## 🚀 ¿Por qué crear (y usar) Nodos?

Cuando estás diseñando la arquitectura de un sistema complejo, estructurando un producto desde cero o aplicando metodologías como **Zettelkasten** para tu aprendizaje personal, la jerarquía en árbol lineal se queda corta. Las ideas reales no son lineales: forman una red de conceptos interconectados.

### ¿Qué hace a Nodos especial?
1. **Contexto Espacial 3D**: En lugar de navegar a ciegas entre carpetas, ves tu grafo de conocimiento entero flotando en el espacio tridimensional.
2. **Cero fricción de cambio**: Puedes alternar entre el árbol de edición Markdown y el mapa 3D en la misma pestaña con **Lazy Loading** (las librerías 3D se descargan solo cuando entras al gráfico, manteniendo la app principal en solo ~49 KB).
3. **Persistencia Automática**: Nada de perder cambios al recargar la página. Estado sincronizado en tiempo real con `localStorage`.
4. **Algoritmos Físicos Anticolisión**: Un motor de físicas D3 en 3D calibrado para que los enlaces `[[Wikilinks]]` no deformen la jerarquía ni generen colapsos de nodos.

---

## 🛠️ Stack Tecnológico

Elegí una combinación de tecnologías muy enfocada en la velocidad, el rendimiento de renderizado en hardware y una gran experiencia de desarrollo:

- **[Astro 4](https://astro.build/)**: Framework base ultrarrápido para la arquitectura de componentes y enrutado estático.
- **[React 18](https://react.dev/)**: Utilizado en *Islands* interactivos para el árbol de notas, el editor enriquecido y la vista 3D.
- **[Zustand](https://github.com/pmndrs/zustand) + [Immer](https://immerjs.ng/)**: Gestión de estado global inmutable, ligero y sin boilerplate, respaldado por un motor de persistencia local.
- **[Three.js](https://threejs.org/) + [3d-force-graph](https://github.com/vasturiano/3d-force-graph) + [d3-force-3d](https://github.com/vasturiano/d3-force-3d)**: Renderizado gráfico acelerado por GPU en WebGL con efectos de iluminación (*Bloom Pass* refinado), partículas en vivo y distribución de fuerzas elásticas.
- **[TypeScript](https://www.typescriptlang.org/)**: Tipado estricto en todo el proyecto para prevenir errores en tiempo de desarrollo.
- **[Vite](https://vitejs.dev/) & [esbuild](https://esbuild.github.io/)**: Bundling hiperrápido y reemplazo de módulos en caliente (HMR).

---

## 🎯 Casos de Uso Reales

### 💻 1. Arquitectura de Software & Decisiones Técnicas (ADRs)
Mapea microservicios, bases de datos, APIs y pipelines de CI/CD. Puedes enlazar cada servicio con su **ADR (Architecture Decision Record)** correspondiente mediante wikilinks como `[[ADR-002: Base de datos relacional]]`.

### 🚀 2. Lanzamiento de Startup & Estrategia de Producto
Centraliza la propuesta de valor, buyer personas, OKRs del trimestre y el roadmap del MVP en una sola vista tridimensional interactiva.

### 🧠 3. Cerebro Digital / Zettelkasten (PKM)
Ideal para estudiantes, desarrolladores e investigadores que quieren interconectar notas atómicas, libros, modelos mentales y patrones de diseño.

---

## 📥 Guía de Instalación y Ejecución

Sigue estos simples pasos para correr **Nodos** en tu máquina local.

### Prerrequisitos
- **Node.js**: v18.0.0 o superior (recomendado v20+).
- **npm** (v9+) o **pnpm** / **yarn**.

---

### 1. Clonar el repositorio
```bash
git clone https://github.com/Crismandev/no-dos.git
cd no-dos
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Iniciar el servidor de desarrollo
```bash
npm run dev
```

Abre tu navegador en:
👉 `http://localhost:4321`

---

## ⚙️ Comandos Disponibles en `package.json`

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Empaqueta el script de mapa 3D y levanta el servidor de desarrollo de Astro (`astro dev`). |
| `npm run build` | Genera el bundle optimizado de producción en la carpeta `dist/`. |
| `npm run preview` | Sirve la versión de producción construida localmente para validación. |
| `npm run map` | Ejecuta el microservicio independiente en Node.js para servidor de mapas (opcional). |

---

## 🧩 Modos de Distribución 3D

En la barra superior de la vista 3D puedes cambiar el motor de físicas en tiempo real:

1. **🌐 3D Orgánico**: Fuerza de muelles elásticos D3 con distancia diferenciada (los wikilinks no rompen la jerarquía del árbol). Ideal para proyectos con muchas relaciones cruzadas.
2. **🎯 3D Concéntrico**: Organiza los nodos en capas esféricas por nivel de profundidad (`d3.forceRadial`).
3. **🌳 3D Jerárquico**: Alinea las capas en cascada vertical (`d3.forceY`).

---

## 📁 Estructura del Proyecto

```text
no-dos/
├── public/                 # Archivos estáticos y bundle empaquetado del mapa 3D
├── src/
│   ├── components/         # Componentes React
│   │   ├── editor/         # Editor de texto enriquecido
│   │   ├── layout/         # MenuBar y navegación
│   │   ├── map/            # Vista 3D WebGL (Map3DView.tsx)
│   │   ├── sidebar/        # Árbol de nodos interactivo
│   │   └── ui/             # Modales y componentes de interfaz
│   ├── islands/            # Componentes React principales (App.tsx)
│   ├── pages/              # Páginas de Astro (/ y /mapa/)
│   ├── store/              # Estado global con Zustand (nodeStore.ts)
│   ├── types/              # Definiciones de TypeScript
│   └── utils/              # Generador de plantillas, wikilinks, paletas de colores y seed
├── services/               # Microservicio auxiliar de mapas (map-service)
├── package.json
├── tsconfig.json
└── astro.config.mjs
```

---

## 🤝 Contribuciones y Feedback

Si tienes ideas para mejorar las fuerzas de física en 3D, agregar nuevos exportadores o incorporar más herramientas al editor, ¡las PRs son más que bienvenidas!

---

**Creado con ☕, pasión por el código limpio y mucho 3D.**

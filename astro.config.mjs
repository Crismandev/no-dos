import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://nodos.app',
  integrations: [react()],
  vite: {
    build: {
      target: 'es2022',
      cssCodeSplit: true,
      // Three.js va en un chunk aparte (graph3d) y no bloquea la primera carga.
      chunkSizeWarningLimit: 1600,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('node_modules/three') ||
              id.includes('node_modules/3d-force-graph') ||
              id.includes('node_modules/d3-force') ||
              id.includes('node_modules/d3-octree') ||
              id.includes('node_modules/d3-binarytree') ||
              id.includes('node_modules/d3-quadtree')
            ) {
              return 'graph3d';
            }
          },
        },
      },
    },
  },
});

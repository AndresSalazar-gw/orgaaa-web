import { defineConfig } from 'vitest/config';
import path from 'node:path';

// Pruebas: corren en jsdom (un navegador simulado). StyleX se reemplaza por un doble (tests/stylex-mock.ts)
// porque sus estilos se compilan en el build y no existen en tiempo de ejecución.
export default defineConfig({
  resolve: {
    alias: {
      '@stylexjs/stylex': path.resolve(__dirname, 'tests/stylex-mock.ts'),
      '@': path.resolve(__dirname, 'src'),
    },
  },
  // .test.ts = pruebas del servidor (capa de datos); declaran "@vitest-environment node" arriba.
  test: { environment: 'jsdom', include: ['tests/**/*.test.tsx', 'tests/**/*.test.ts'] },
});

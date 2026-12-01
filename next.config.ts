import type { NextConfig } from 'next';

// Configuración de Next.js. StyleX se compila con Babel (babel.config.cjs) + PostCSS (postcss.config.cjs).
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Cada subagente puede compilar en su propia carpeta (NEXT_DIST_DIR=.build-x) sin chocar con otros.
  distDir: process.env.NEXT_DIST_DIR || '.next',
};

export default nextConfig;

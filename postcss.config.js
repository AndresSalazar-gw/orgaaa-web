// PostCSS junta todos los estilos de StyleX en un solo archivo CSS (la directiva @stylex de app/globals.css).
module.exports = {
  plugins: {
    '@stylexjs/postcss-plugin': {
      include: ['app/**/*.{ts,tsx}', 'src/**/*.{ts,tsx}'],
      useCSSLayers: true,
    },
    autoprefixer: {},
  },
};
